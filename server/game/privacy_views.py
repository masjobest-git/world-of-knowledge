from django.contrib.auth import get_user_model
from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_POST

from .auth_limits import bucket_key, limit_request, network_identity
from .models import (
    ActivityCompletion,
    AvatarSelection,
    BuildingUpgrade,
    DailyChallenge,
    FamilyInvitation,
    GuardianLink,
    LearningDay,
    MissionAttempt,
    PlayerAnswer,
    PlayerProfile,
    PlayerReward,
    TopicLearningDay,
)
from .validators import MAX_PASSWORD_LENGTH
from .views import read_auth_json


@never_cache
@require_POST
@csrf_protect
def export_player_data(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)

    user = request.user
    if user.is_staff or user.is_superuser:
        return JsonResponse({"error": "Player account required."}, status=403)

    limited = limit_request(bucket_key("privacy-export-network", network_identity(request)), 60)
    if limited is not None:
        return limited
    limited = limit_request(bucket_key("privacy-export-account", str(user.pk)), 8)
    if limited is not None:
        return limited

    data, error = read_auth_json(request, {"password"})
    if error is not None:
        return error
    password = data.get("password")
    if not isinstance(password, str) or not password or len(password) > MAX_PASSWORD_LENGTH:
        return JsonResponse({"error": "Invalid password."}, status=400)
    with transaction.atomic():
        user = get_user_model().objects.select_for_update().filter(pk=user.pk, is_active=True).first()
        if user is None:
            return JsonResponse({"error": "Authentication required."}, status=401)
        if user.is_staff or user.is_superuser:
            return JsonResponse({"error": "Player account required."}, status=403)
        if not user.check_password(password):
            return JsonResponse({"error": "Invalid password."}, status=403)

        result = {
            "schemaVersion": 1,
            "exportedAt": timezone.now(),
            "account": {
                "id": user.pk,
                "username": user.username,
                "firstName": user.first_name,
                "lastName": user.last_name,
                "email": user.email,
                "dateJoined": user.date_joined,
                "lastLogin": user.last_login,
            },
            "profile": PlayerProfile.objects.filter(user=user).values("avatar", "created_at", "account_role").first(),
            "avatarSelection": AvatarSelection.objects.filter(user=user).values("avatar", "companion").first(),
            "activityCompletions": list(ActivityCompletion.objects.filter(user=user).order_by("id").values("area", "quest_id", "completed_at")),
            "dailyChallenges": list(DailyChallenge.objects.filter(user=user).order_by("day").values("day", "market", "library", "garden", "bonus_coins", "claimed_at")),
            "learningDays": list(LearningDay.objects.filter(user=user).order_by("day", "area").values("day", "area", "correct", "incorrect")),
            "topicLearningDays": list(TopicLearningDay.objects.filter(user=user).order_by("day", "area", "topic").values("day", "area", "topic", "correct", "incorrect")),
            "guardianLinks": {
                "asGuardian": list(GuardianLink.objects.filter(guardian=user).order_by("child_id").values("child_id", "created_at")),
                "asChild": list(GuardianLink.objects.filter(child=user).order_by("guardian_id").values("guardian_id", "created_at")),
            },
            "familyRequests": {
                "asGuardian": list(FamilyInvitation.objects.filter(guardian=user).order_by("pk").values("child_id", "created_at", "expires_at")),
                "asChild": list(FamilyInvitation.objects.filter(child=user).order_by("pk").values("guardian_id", "created_at", "expires_at")),
            },
            "buildingUpgrades": list(BuildingUpgrade.objects.filter(user=user).order_by("id").values("building", "level", "cost", "created_at")),
            "rewards": list(PlayerReward.objects.filter(user=user).order_by("id").values("reward_id", "reward__name", "earned_at")),
            "missionAttempts": list(MissionAttempt.objects.filter(user=user).order_by("id").values("id", "mission_id", "score", "passed", "started_at", "completed_at")),
            "playerAnswers": list(PlayerAnswer.objects.filter(attempt__user=user).order_by("id").values("attempt_id", "question_id", "answer_id", "points_awarded", "answered_at")),
        }
        response = JsonResponse(result, json_dumps_params={"ensure_ascii": False, "indent": 2})
        response["Content-Disposition"] = 'attachment; filename="world-of-knowledge-player-data.json"'
        return response
