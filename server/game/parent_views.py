from django.contrib.auth import get_user_model
from django.db import transaction
from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET

from .models import GuardianLink
from .account_roles import account_role
from .parent_reports import parent_enabled, parent_report, player_account


def access_error(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)
    if not parent_enabled() or not player_account(request.user):
        return JsonResponse({"error": "Parent access unavailable."}, status=403)
    if request.GET:
        return JsonResponse({"error": "Unexpected query parameters."}, status=400)
    return None


@never_cache
@require_GET
def parent_children(request):
    error = access_error(request)
    if error is not None:
        return error
    with transaction.atomic():
        user = get_user_model().objects.select_for_update().filter(pk=request.user.pk).first()
        if not player_account(user) or account_role(user) != "guardian":
            return JsonResponse({"error": "Parent access unavailable."}, status=403)
        links = GuardianLink.objects.filter(guardian=user, child__is_active=True, child__is_staff=False, child__is_superuser=False)
        children = [{"id": row.child_id, "username": row.child.username} for row in links.select_related("child").order_by("child_id") if account_role(row.child) == "player"]
        return JsonResponse({"children": children})


@never_cache
@require_GET
def parent_progress(request, child_id):
    error = access_error(request)
    if error is not None:
        return error
    if not 0 < child_id <= 9223372036854775807 or child_id == request.user.pk:
        return JsonResponse({"error": "Child not found."}, status=404)
    with transaction.atomic():
        users = {u.pk: u for u in get_user_model().objects.select_for_update().filter(pk__in=[request.user.pk, child_id]).order_by("pk")}
        guardian = users.get(request.user.pk)
        child = users.get(child_id)
        if not player_account(guardian) or account_role(guardian) != "guardian":
            return JsonResponse({"error": "Parent access unavailable."}, status=403)
        if not player_account(child) or account_role(child) != "player" or not GuardianLink.objects.filter(guardian=guardian, child=child).exists():
            return JsonResponse({"error": "Child not found."}, status=404)
        return JsonResponse(parent_report(child))
