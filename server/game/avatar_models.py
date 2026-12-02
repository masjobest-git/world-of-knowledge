from django.conf import settings
from django.db import models


class AvatarSelection(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="avatar_selection")
    avatar = models.CharField(max_length=4, choices=[("girl", "Girl"), ("boy", "Boy")], default="girl")
    companion = models.CharField(max_length=4, choices=[("lynx", "Lynx"), ("cat", "Black Cat")], default="lynx")

    class Meta:
        constraints = [
            models.CheckConstraint(condition=models.Q(avatar__in=["girl", "boy"]), name="valid_avatar_selection"),
            models.CheckConstraint(condition=models.Q(companion__in=["lynx", "cat"]), name="valid_companion_selection"),
        ]
