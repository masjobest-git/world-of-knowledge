import os

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Create the production administrator."

    def handle(self, *args, **options):
        username = os.environ.get("CREATE_ADMIN_USERNAME")
        password = os.environ.get("CREATE_ADMIN_PASSWORD")

        if not username or not password:
            raise CommandError("Admin credentials are missing.")

        User = get_user_model()
        user = User.objects.filter(username=username).first()

        if user:
            if user.is_staff and user.is_superuser:
                self.stdout.write("Administrator already exists. No changes made.")
                return

            raise CommandError(
                "The selected username belongs to a non-administrator account."
            )

        User.objects.create_superuser(
            username=username,
            email="",
            password=password,
        )

        self.stdout.write(
            self.style.SUCCESS("Production administrator created successfully.")
        )
