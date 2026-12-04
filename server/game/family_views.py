from datetime import timedelta
from hashlib import sha256
from secrets import token_urlsafe

from django.db import transaction
from django.db.models import Q
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_GET, require_POST

from .account_roles import account_role
from .auth_limits import bucket_key, limit_request, network_identity
from .family_links import lock_accounts, valid_pair
from .models import FamilyInvitation, GuardianLink
from .parent_reports import parent_enabled, player_account
from .validators import MAX_PASSWORD_LENGTH
from .views import read_auth_json


def error(message, status):
    return JsonResponse({"error": message}, status=status)


def access(request, enabled=True):
    if not request.user.is_authenticated:
        return error("Authentication required.", 401)
    if not player_account(request.user) or (enabled and not parent_enabled()):
        return error("Family access unavailable.", 403)
    if request.GET:
        return error("Unexpected query parameters.", 400)
    return None


def mutation_data(request, fields, enabled=True):
    denied = access(request, enabled)
    if denied is not None:
        return None, denied
    limited = limit_request(bucket_key("family-network", network_identity(request)), 120)
    if limited is None:
        limited = limit_request(bucket_key("family-account", str(request.user.pk)), 20)
    if limited is not None:
        return None, limited
    data, invalid = read_auth_json(request, fields | {"password"})
    if invalid is not None:
        return None, invalid
    password = data.get("password")
    if not isinstance(password, str) or not password or len(password) > MAX_PASSWORD_LENGTH:
        return None, error("Invalid password.", 400)
    return data, None


def verified(user, password):
    return player_account(user) and user.check_password(password)


def owned(user_id):
    return Q(guardian_id=user_id) | Q(child_id=user_id)


def relationship(row, user_id):
    as_guardian = row.guardian_id == user_id
    other = row.child if as_guardian else row.guardian
    return {"id": row.pk, "role": "guardian" if as_guardian else "child", "username": other.username}


@never_cache
@require_GET
def family_overview(request):
    denied = access(request, enabled=False)
    if denied is not None:
        return denied
    uid = request.user.pk
    with transaction.atomic():
        if not player_account(lock_accounts(uid).get(uid)):
            return error("Family access unavailable.", 403)
        links = GuardianLink.objects.filter(owned(uid)).select_related("guardian", "child").order_by("pk")
        pending = FamilyInvitation.objects.filter(owned(uid), guardian__isnull=False, expires_at__gt=timezone.now()).select_related("guardian", "child").order_by("pk")
        open_code = FamilyInvitation.objects.filter(child_id=uid, guardian__isnull=True, expires_at__gt=timezone.now()).first()
        return JsonResponse({"enabled": parent_enabled(), "openCode": {"id": open_code.pk, "expiresAt": open_code.expires_at.isoformat()} if open_code else None, "links": [relationship(row, uid) for row in links],
                             "pending": [{**relationship(row, uid), "expiresAt": row.expires_at.isoformat()} for row in pending]})


@never_cache
@require_POST
@csrf_protect
def family_create_code(request):
    data, invalid = mutation_data(request, set())
    if invalid is not None:
        return invalid
    with transaction.atomic():
        child = lock_accounts(request.user.pk).get(request.user.pk)
        if not verified(child, data["password"]):
            return error("Invalid password or account.", 403)
        if account_role(child) != "player" or GuardianLink.objects.filter(guardian=child).exists():
            return error("Guardian accounts cannot issue child codes.", 409)
        FamilyInvitation.objects.filter(child=child, guardian__isnull=True).delete()
        code = token_urlsafe(18)
        expiry = timezone.now() + timedelta(minutes=15)
        FamilyInvitation.objects.create(child=child, code_digest=sha256(code.encode()).hexdigest(), expires_at=expiry)
        return JsonResponse({"code": code, "expiresAt": expiry.isoformat()}, status=201)


@never_cache
@require_POST
@csrf_protect
def family_redeem_code(request):
    data, invalid = mutation_data(request, {"code"})
    if invalid is not None:
        return invalid
    code = data.get("code")
    if not isinstance(code, str) or len(code) != 24 or not code.isascii() or not all(c.isalnum() or c in "-_" for c in code):
        return error("Invalid or expired code.", 400)
    digest = sha256(code.encode()).hexdigest()
    child_id = FamilyInvitation.objects.filter(code_digest=digest, guardian__isnull=True, expires_at__gt=timezone.now()).values_list("child_id", flat=True).first()
    uid = request.user.pk
    with transaction.atomic():
        users = lock_accounts(uid, child_id)
        guardian = users.get(uid)
        if not verified(guardian, data["password"]) or account_role(guardian) != "guardian":
            return error("Invalid password or account.", 403)
        child = users.get(child_id)
        invitation = FamilyInvitation.objects.select_for_update().filter(code_digest=digest, child_id=child_id, guardian__isnull=True, expires_at__gt=timezone.now()).first()
        if invitation is None or not valid_pair(guardian, child):
            return error("Invalid or expired code.", 400)
        if GuardianLink.objects.filter(guardian=guardian, child=child).exists():
            return error("Relationship already exists.", 409)
        FamilyInvitation.objects.filter(guardian=guardian, child=child, expires_at__lte=timezone.now()).delete()
        if FamilyInvitation.objects.filter(guardian=guardian, child=child).exists():
            return error("Request already pending.", 409)
        pending = FamilyInvitation.objects.filter(guardian__isnull=False, expires_at__gt=timezone.now())
        if pending.filter(guardian=guardian).count() >= 10 or pending.filter(child=child).count() >= 5:
            return error("Too many pending requests.", 409)
        invitation.guardian = guardian
        invitation.code_digest = None
        invitation.expires_at = timezone.now() + timedelta(days=7)
        invitation.save(update_fields=["guardian", "code_digest", "expires_at"])
        return JsonResponse({"status": "pending_review"}, status=201)


def remove_relationship(request, model, row_id):
    data, invalid = mutation_data(request, set(), enabled=False)
    if invalid is not None:
        return invalid
    uid = request.user.pk
    if not 0 < row_id <= 9223372036854775807:
        return error("Relationship not found.", 404)
    pair = model.objects.filter(owned(uid), pk=row_id).values_list("guardian_id", "child_id").first()
    with transaction.atomic():
        users = lock_accounts(uid, *(pair or ()))
        if not verified(users.get(uid), data["password"]):
            return error("Invalid password or account.", 403)
        removed, _ = model.objects.filter(owned(uid), pk=row_id).delete() if pair else (0, {})
        if not removed:
            return error("Relationship not found.", 404)
        if model is GuardianLink:
            FamilyInvitation.objects.filter(guardian_id=pair[0], child_id=pair[1]).delete()
        return JsonResponse({"removed": True})


@never_cache
@require_POST
@csrf_protect
def family_cancel_request(request, row_id):
    return remove_relationship(request, FamilyInvitation, row_id)


@never_cache
@require_POST
@csrf_protect
def family_revoke_link(request, row_id):
    return remove_relationship(request, GuardianLink, row_id)
