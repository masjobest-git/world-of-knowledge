from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Sum
from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET

from .models import ActivityCompletion, BuildingUpgrade, DailyChallenge
from .reward_rules import ACTIVITY_CATALOGS, reward_summary


def user_reward_summary(user):
    completions = ActivityCompletion.objects.filter(
        user=user, area__in=ACTIVITY_CATALOGS
    ).values_list("area", "quest_id")
    upgrades = BuildingUpgrade.objects.filter(user=user).values_list("building", "level", "cost")
    summary = reward_summary(completions, upgrades)
    bonus = DailyChallenge.objects.filter(user=user).aggregate(total=Sum("bonus_coins"))["total"] or 0
    if bonus:
        summary["dailyBonusCoins"] = bonus
        summary["coins"] += bonus
    return summary


@require_GET
@never_cache
def player_rewards(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)
    with transaction.atomic():
        user = get_user_model().objects.select_for_update().filter(pk=request.user.pk, is_active=True).first()
        if user is None:
            return JsonResponse({"error": "Authentication required."}, status=401)
        return JsonResponse(user_reward_summary(user))
