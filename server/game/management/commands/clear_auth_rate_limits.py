from django.core.management.base import BaseCommand
from django.utils import timezone

from game.models import AuthRateBucket


class Command(BaseCommand):
    help = "Delete expired authentication rate limit counters."

    def handle(self, *args, **options):
        deleted, _ = AuthRateBucket.objects.filter(expires_at__lte=timezone.now()).delete()
        self.stdout.write(f"Expired counters deleted: {deleted}")
