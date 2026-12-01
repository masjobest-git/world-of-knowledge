import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("game", "0002_activitycompletion"),
    ]

    operations = [
        migrations.CreateModel(
            name="BuildingUpgrade",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("building", models.SlugField(max_length=40)),
                ("level", models.PositiveSmallIntegerField()),
                ("cost", models.PositiveIntegerField()),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="building_upgrades", to=settings.AUTH_USER_MODEL)),
            ],
            options={"constraints": [
                models.UniqueConstraint(fields=("user", "building", "level"), name="unique_user_building_upgrade"),
                models.CheckConstraint(condition=models.Q(building__in=["market", "library", "garden"]), name="valid_upgrade_building"),
                models.CheckConstraint(condition=models.Q(level__gte=1, level__lte=3), name="valid_upgrade_level"),
                models.CheckConstraint(condition=models.Q(cost__gt=0), name="positive_upgrade_cost"),
            ]},
        ),
    ]
