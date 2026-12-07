from datetime import timedelta
from zoneinfo import ZoneInfo

from django.conf import settings
from django.utils import timezone

from .models import DailyChallenge


AREAS = ("market", "library", "garden")
DAILY_BONUS = 15


def challenge_day():
    return timezone.localdate(timezone=ZoneInfo(settings.TIME_ZONE))


def record_daily_success(user, area):
    if area not in AREAS or user.is_staff or user.is_superuser:
        return
    record, _ = DailyChallenge.objects.get_or_create(user=user, day=challenge_day())
    if not getattr(record, area):
        setattr(record, area, True)
        record.save(update_fields=[area])


def daily_status(user, day=None):
    day = day or challenge_day()
    records = DailyChallenge.objects.filter(user=user, day__lte=day)
    current = records.filter(day=day).first()
    areas = {area: bool(current and getattr(current, area)) for area in AREAS}
    completed = records.filter(market=True, library=True, garden=True)
    days = set(completed.values_list("day", flat=True))
    cursor = day if day in days else day - timedelta(days=1)
    streak = 0
    while cursor in days:
        streak += 1
        cursor -= timedelta(days=1)
    return {
        "date": day.isoformat(),
        "areas": areas,
        "completedCount": sum(areas.values()),
        "bonusCoins": DAILY_BONUS,
        "claimed": bool(current and current.claimed_at),
        "streak": streak,
        "pendingDates": [value.isoformat() for value in completed.filter(claimed_at__isnull=True).order_by("day").values_list("day", flat=True)],
    }
