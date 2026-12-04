from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from game.models import GuardianLink
from game.account_roles import account_role
from game.parent_reports import player_account


class Command(BaseCommand):
    help = "Grant or revoke a reviewed guardian relationship between existing accounts."

    def add_arguments(self, parser):
        parser.add_argument("guardian")
        parser.add_argument("child")
        action = parser.add_mutually_exclusive_group(required=True)
        action.add_argument("--verified", action="store_true")
        action.add_argument("--revoke", action="store_true")

    @transaction.atomic
    def handle(self, *args, **options):
        users = {user.username: user for user in get_user_model().objects.select_for_update().filter(username__in=[options["guardian"], options["child"]]).order_by("pk")}
        guardian = users.get(options["guardian"])
        child = users.get(options["child"])
        if guardian is None or child is None or guardian.pk == child.pk:
            raise CommandError("Two distinct existing accounts are required.")
        links = GuardianLink.objects.filter(guardian=guardian, child=child)
        if options["revoke"]:
            removed, _ = links.delete()
            self.stdout.write(self.style.SUCCESS("Guardian access revoked." if removed else "No existing guardian access."))
            return
        if not player_account(guardian) or not player_account(child):
            raise CommandError("Both accounts must be active non-staff accounts.")
        if account_role(guardian) != "guardian" or account_role(child) != "player":
            raise CommandError("Guardian and player roles are required.")
        if GuardianLink.objects.filter(child=guardian).exists() or GuardianLink.objects.filter(guardian=child).exists():
            raise CommandError("A linked child cannot be a guardian, and a guardian cannot be a linked child.")
        _, created = GuardianLink.objects.get_or_create(guardian=guardian, child=child)
        self.stdout.write(self.style.SUCCESS("Guardian access granted." if created else "Guardian access already exists."))
