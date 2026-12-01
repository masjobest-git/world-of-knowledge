from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET

from .models import ActivityCompletion
from .reward_rules import ACTIVITY_CATALOGS, reward_summary


@require_GET
@never_cache
def player_rewards(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)

    completions = ActivityCompletion.objects.filter(
        user=request.user, area__in=ACTIVITY_CATALOGS
    ).values_list("area", "quest_id")
    return JsonResponse(reward_summary(completions))
