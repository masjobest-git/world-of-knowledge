from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [("game", "0007_guardianlink_learningday"), migrations.swappable_dependency(settings.AUTH_USER_MODEL)]

    operations = [
        migrations.CreateModel(
            name="FamilyInvitation",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("code_digest", models.CharField(blank=True, editable=False, max_length=64, null=True, unique=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("expires_at", models.DateTimeField(db_index=True)),
                ("child", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="family_invitations", to=settings.AUTH_USER_MODEL)),
                ("guardian", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name="family_requests", to=settings.AUTH_USER_MODEL)),
            ],
            options={"constraints": [
                models.CheckConstraint(condition=(models.Q(guardian__isnull=True, code_digest__isnull=False) | models.Q(guardian__isnull=False, code_digest__isnull=True)), name="family_invitation_state"),
                models.CheckConstraint(condition=~models.Q(guardian=models.F("child")), name="family_invitation_distinct"),
                models.UniqueConstraint(fields=("child",), condition=models.Q(guardian__isnull=True), name="unique_open_family_code"),
                models.UniqueConstraint(fields=("guardian", "child"), condition=models.Q(guardian__isnull=False), name="unique_pending_family_pair"),
            ]},
        ),
    ]
