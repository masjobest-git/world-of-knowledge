from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("game", "0010_topic_learning_day"),
    ]

    operations = [
        migrations.CreateModel(
            name="ActivityAnswerAttempt",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("area", models.SlugField(max_length=40)),
                ("quest_id", models.SlugField(max_length=80)),
                ("topic", models.SlugField(max_length=40)),
                ("prompt", models.TextField()),
                ("submitted_answer", models.CharField(max_length=200)),
                ("correct_answer", models.CharField(max_length=200)),
                ("is_correct", models.BooleanField(default=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="activity_answer_attempts", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "ordering": ["-created_at"],
                "indexes": [
                    models.Index(fields=["user", "area", "quest_id", "created_at"], name="activity_attempt_lookup"),
                ],
            },
        ),
    ]
