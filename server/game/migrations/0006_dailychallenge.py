from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [("game", "0005_authratebucket"), migrations.swappable_dependency(settings.AUTH_USER_MODEL)]

    operations = [
        migrations.CreateModel(
            name="DailyChallenge",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("day", models.DateField()),
                ("market", models.BooleanField(default=False)),
                ("library", models.BooleanField(default=False)),
                ("garden", models.BooleanField(default=False)),
                ("bonus_coins", models.PositiveIntegerField(default=0)),
                ("claimed_at", models.DateTimeField(blank=True, null=True)),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="daily_challenges", to=settings.AUTH_USER_MODEL)),
            ],
            options={"constraints": [
                models.UniqueConstraint(fields=("user", "day"), name="unique_user_daily_challenge"),
                models.CheckConstraint(
                    condition=(models.Q(bonus_coins=0, claimed_at__isnull=True) | models.Q(
                        bonus_coins__gt=0, claimed_at__isnull=False, market=True, library=True, garden=True
                    )),
                    name="valid_daily_challenge_bonus",
                ),
            ]},
        ),
    ]
