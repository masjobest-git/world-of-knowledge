from django.db import migrations, models
from django.utils import timezone


def assign_existing_roles(apps, schema_editor):
    Profile = apps.get_model("game", "PlayerProfile")
    Link = apps.get_model("game", "GuardianLink")
    Invitation = apps.get_model("game", "FamilyInvitation")
    alias = schema_editor.connection.alias
    links = Link.objects.using(alias)
    pending = Invitation.objects.using(alias).filter(guardian__isnull=False, expires_at__gt=timezone.now())
    guardians = set(links.values_list("guardian_id", flat=True)) | set(pending.values_list("guardian_id", flat=True))
    children = set(links.values_list("child_id", flat=True)) | set(pending.values_list("child_id", flat=True))
    if guardians & children:
        raise RuntimeError("Conflicting existing family roles require administrator review before migration.")
    for user_id in sorted(guardians):
        profile, _ = Profile.objects.using(alias).get_or_create(user_id=user_id)
        profile.account_role = "guardian"
        profile.save(using=alias, update_fields=["account_role"])


class Migration(migrations.Migration):
    dependencies = [("game", "0008_familyinvitation")]
    operations = [
        migrations.AddField(model_name="playerprofile", name="account_role", field=models.CharField(choices=[("player", "Player"), ("guardian", "Guardian")], default="player", editable=False, max_length=8)),
        migrations.RunPython(assign_existing_roles, migrations.RunPython.noop),
    ]
