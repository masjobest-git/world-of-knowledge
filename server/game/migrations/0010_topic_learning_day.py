from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("game", "0009_playerprofile_account_role"),
    ]

    operations = [
        migrations.CreateModel(
            name="TopicLearningDay",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("day", models.DateField()),
                ("area", models.SlugField(max_length=40)),
                ("topic", models.SlugField(max_length=40)),
                ("correct", models.PositiveIntegerField(default=0)),
                ("incorrect", models.PositiveIntegerField(default=0)),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="topic_learning_days", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "constraints": [
                    models.UniqueConstraint(fields=("user", "day", "area", "topic"), name="unique_user_topic_learning_day"),
                    models.CheckConstraint(condition=models.Q(area__in=["market", "library", "garden"]), name="valid_topic_learning_area"),
                ],
            },
        ),
    ]
