from datetime import date

from django.contrib.auth import get_user_model
from django.core.exceptions import RequestDataTooBig
from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_GET, require_POST

from .api_security import decode_json
from .daily_challenges import AREAS, DAILY_BONUS, challenge_day, daily_status
from .models import DailyChallenge
from .reward_views import user_reward_summary


def locked_player(request):
    if not request.user.is_authenticated:
        return None, JsonResponse({"error": "Authentication required."}, status=401)
    user = get_user_model().objects.select_for_update().filter(pk=request.user.pk, is_active=True).first()
    if user is None:
        return None, JsonResponse({"error": "Authentication required."}, status=401)
    if user.is_staff or user.is_superuser:
        return None, JsonResponse({"error": "Player account required."}, status=403)
    return user, None


@require_GET
@never_cache
def daily_challenges(request):
    with transaction.atomic():
        user, error = locked_player(request)
        if error is not None:
            return error
        return JsonResponse(daily_status(user))


@require_POST
@never_cache
@csrf_protect
def claim_daily_bonus(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)
    if request.content_type != "application/json":
        return JsonResponse({"error": "JSON required."}, status=415)
    try:
        body = request.body
        if len(body) > 1024:
            return JsonResponse({"error": "Request too large."}, status=413)
        data = decode_json(body)
        if not isinstance(data, dict) or set(data) != {"date"} or type(data["date"]) is not str:
            raise ValueError
        day = date.fromisoformat(data["date"])
        if day.isoformat() != data["date"]:
            raise ValueError
    except RequestDataTooBig:
        return JsonResponse({"error": "Request too large."}, status=413)
    except (ValueError, RecursionError):
        return JsonResponse({"error": "Invalid challenge date."}, status=400)
    with transaction.atomic():
        user, error = locked_player(request)
        if error is not None:
            return error
        today = challenge_day()
        if day > today:
            return JsonResponse({"error": "Invalid challenge date."}, status=400)
        record = DailyChallenge.objects.filter(user=user, day=day).first()
        if record is None or not all(getattr(record, area) for area in AREAS):
            return JsonResponse({"error": "Daily challenges are incomplete."}, status=409)
        awarded = 0
        if record.claimed_at is None:
            record.bonus_coins = DAILY_BONUS
            record.claimed_at = timezone.now()
            record.save(update_fields=["bonus_coins", "claimed_at"])
            awarded = record.bonus_coins
        return JsonResponse({"awardedCoins": awarded, "daily": daily_status(user, today), "rewards": user_reward_summary(user)})
