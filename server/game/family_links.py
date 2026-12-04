from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone

from .models import FamilyInvitation, GuardianLink
from .account_roles import account_role
from .parent_reports import parent_enabled, player_account


def lock_accounts(*ids):
    return {user.pk: user for user in get_user_model().objects.select_for_update().filter(pk__in=ids).order_by("pk")}


def valid_pair(guardian, child):
    return (player_account(guardian) and player_account(child) and guardian.pk != child.pk
            and account_role(guardian) == "guardian" and account_role(child) == "player"
            and not GuardianLink.objects.filter(child=guardian).exists()
            and not GuardianLink.objects.filter(guardian=child).exists())


@transaction.atomic
def approve_family_request(invitation_id):
    if not parent_enabled():
        return False
    pair = FamilyInvitation.objects.filter(pk=invitation_id, guardian__isnull=False).values_list("guardian_id", "child_id").first()
    if pair is None:
        return False
    users = lock_accounts(*pair)
    invitation = FamilyInvitation.objects.select_for_update().filter(pk=invitation_id, guardian_id=pair[0], child_id=pair[1], expires_at__gt=timezone.now()).first()
    if invitation is None or not valid_pair(users.get(pair[0]), users.get(pair[1])):
        return False
    GuardianLink.objects.get_or_create(guardian_id=pair[0], child_id=pair[1])
    invitation.delete()
    return True
