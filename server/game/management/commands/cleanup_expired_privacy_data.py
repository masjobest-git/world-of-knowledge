from django.conf import settings
from django.contrib.sessions.models import Session
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from game.models import AuthRateBucket, FamilyInvitation


class Command(BaseCommand):
    help = "Preview or remove expired database sessions, authentication counters and family requests."

    def add_arguments(self, parser):
        parser.add_argument("--apply", action="store_true", help="Delete expired records instead of previewing counts.")

    def handle(self, *args, **options):
        if settings.SESSION_ENGINE != "django.contrib.sessions.backends.db":
            raise CommandError("Expected database-backed sessions.")
        if set(settings.DATABASES) != {"default"}:
            raise CommandError("Expected one default database; review database routing before cleanup.")
        cutoff = timezone.now()
        sessions = Session.objects.using("default").filter(expire_date__lte=cutoff)
        counters = AuthRateBucket.objects.using("default").filter(expires_at__lte=cutoff)
        invitations = FamilyInvitation.objects.using("default").filter(expires_at__lte=cutoff)
        if not options["apply"]:
            self.stdout.write(f"Preview: expired sessions={sessions.count()}, expired counters={counters.count()}, expired family invitations={invitations.count()}")
            self.stdout.write("No records deleted. Use --apply to remove expired records.")
            return
        with transaction.atomic(using="default"):
            _, session_counts = sessions.delete()
            _, counter_counts = counters.delete()
            _, invitation_counts = invitations.delete()
        self.stdout.write(
            f"Deleted: expired sessions={session_counts.get(Session._meta.label, 0)}, "
            f"expired counters={counter_counts.get(AuthRateBucket._meta.label, 0)}, "
            f"expired family invitations={invitation_counts.get(FamilyInvitation._meta.label, 0)}"
        )
