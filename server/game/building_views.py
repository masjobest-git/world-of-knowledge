from django.contrib.auth import get_user_model
from django.core.exceptions import RequestDataTooBig
from django.db import transaction
from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_POST

from .api_security import decode_json
from .building_rules import BUILDING_IDS, UPGRADE_RULES, upgrade_status
from .models import BuildingUpgrade
from .reward_views import user_reward_summary


@require_POST
@never_cache
def upgrade_building(request, building):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)
    if building not in BUILDING_IDS:
        return JsonResponse({"error": "Building not found."}, status=404)
    if request.content_type != "application/json":
        return JsonResponse({"error": "JSON required."}, status=415)
    try:
        body = request.body
        if len(body) > 1024:
            return JsonResponse({"error": "Request too large."}, status=413)
        data = decode_json(body)
    except RequestDataTooBig:
        return JsonResponse({"error": "Request too large."}, status=413)
    except (ValueError, RecursionError):
        return JsonResponse({"error": "Invalid JSON data."}, status=400)
    if not isinstance(data, dict) or set(data) != {"targetLevel"}:
        return JsonResponse({"error": "Only targetLevel is accepted."}, status=400)
    level = data["targetLevel"]
    if type(level) is not int or level not in UPGRADE_RULES:
        return JsonResponse({"error": "Invalid target level."}, status=400)
    with transaction.atomic():
        user = get_user_model().objects.select_for_update().filter(pk=request.user.pk, is_active=True).first()
        if user is None:
            return JsonResponse({"error": "Authentication required."}, status=401)
        summary = user_reward_summary(user)
        status = upgrade_status(summary, building, level)
        if status == "already_upgraded":
            return JsonResponse(summary)
        if status != "ready":
            return JsonResponse({"error": "Upgrade requirements not met."}, status=409)
        BuildingUpgrade.objects.create(
            user=user, building=building, level=level, cost=UPGRADE_RULES[level]["cost"]
        )
        return JsonResponse(user_reward_summary(user))
