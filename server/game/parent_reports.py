from datetime import timedelta
from zoneinfo import ZoneInfo

from django.conf import settings
from django.db.models import F
from django.utils import timezone

from .activity_rules import ACTIVITY_CATALOGS
from .daily_challenges import challenge_day, daily_status
from .models import ActivityCompletion, DailyChallenge, GuardianLink, LearningDay
from .reward_views import user_reward_summary


def parent_enabled():
    return getattr(settings, "PARENT_DASHBOARD_ENABLED", False)


def player_account(user):
    return user is not None and user.is_active and not user.is_staff and not user.is_superuser


def record_learning_answer(user, area, correct):
    if not parent_enabled() or not player_account(user) or area not in ACTIVITY_CATALOGS:
        return
    if not GuardianLink.objects.filter(child=user, guardian__is_active=True, guardian__is_staff=False, guardian__is_superuser=False).exists():
        return
    record, _ = LearningDay.objects.get_or_create(user=user, day=challenge_day(), area=area)
    field = "correct" if correct else "incorrect"
    LearningDay.objects.filter(pk=record.pk).update(**{field: F(field) + 1})


def answer_summary(correct, incorrect):
    total = correct + incorrect
    return {"correct": correct, "incorrect": incorrect, "total": total,
            "accuracy": round(correct * 100 / total, 1) if total else None}


def parent_report(user):
    day = challenge_day()
    tz = ZoneInfo(settings.TIME_ZONE)
    days = [day - timedelta(days=i) for i in range(6, -1, -1)]
    week = {d: {"date": d.isoformat(), "newCompletions": 0, "correct": 0, "incorrect": 0, "dailyChallengeAreas": 0} for d in days}
    learning_dates = set()
    completed = {area: set() for area in ACTIVITY_CATALOGS}
    for area, quest, stamp in ActivityCompletion.objects.filter(user=user).values_list("area", "quest_id", "completed_at"):
        if quest not in ACTIVITY_CATALOGS.get(area, {}):
            continue
        completed[area].add(quest)
        date = timezone.localdate(stamp, timezone=tz)
        if date <= day:
            learning_dates.add(date)
        if date in week:
            week[date]["newCompletions"] += 1
    answers = {area: [0, 0] for area in ACTIVITY_CATALOGS}
    first_recorded = None
    for date, area, correct, incorrect in LearningDay.objects.filter(user=user, day__lte=day).values_list("day", "area", "correct", "incorrect"):
        if area not in answers or correct + incorrect == 0:
            continue
        first_recorded = date if first_recorded is None else min(date, first_recorded)
        learning_dates.add(date)
        answers[area][0] += correct
        answers[area][1] += incorrect
        if date in week:
            week[date]["correct"] += correct
            week[date]["incorrect"] += incorrect
    completed_days = 0
    for date, market, library, garden in DailyChallenge.objects.filter(user=user, day__lte=day).values_list("day", "market", "library", "garden"):
        count = sum((market, library, garden))
        if count:
            learning_dates.add(date)
        if count == 3:
            completed_days += 1
        if date in week:
            week[date]["dailyChallengeAreas"] = count
    areas = {}
    for area, catalog in ACTIVITY_CATALOGS.items():
        ids = list(catalog)
        workshops = [ids[i:i + 10] for i in range(0, len(ids), 10)]
        areas[area] = {"completed": len(completed[area]), "total": len(ids),
                       "workshopsCompleted": sum(set(group) <= completed[area] for group in workshops),
                       "workshopsTotal": len(workshops), "answers": answer_summary(*answers[area])}
    rewards = user_reward_summary(user)
    return {
        "child": {"id": user.pk, "username": user.username},
        "date": day.isoformat(),
        "areas": areas,
        "completed": sum(a["completed"] for a in areas.values()),
        "total": sum(a["total"] for a in areas.values()),
        "workshopsCompleted": sum(a["workshopsCompleted"] for a in areas.values()),
        "workshopsTotal": sum(a["workshopsTotal"] for a in areas.values()),
        "learningDays": len(learning_dates),
        "answers": {**answer_summary(sum(v[0] for v in answers.values()), sum(v[1] for v in answers.values())),
                    "firstRecordedDay": first_recorded.isoformat() if first_recorded else None,
                    "scope": "validated_server_submissions_only"},
        "week": list(week.values()),
        "dailyChallenges": {"completedDays": completed_days, "streak": daily_status(user, day)["streak"]},
        "rewards": {"coins": rewards["coins"], "coinsSpent": rewards["coinsSpent"],
                    "coinsEarned": rewards["coins"] + rewards["coinsSpent"],
                    "dailyBonusCoins": rewards.get("dailyBonusCoins", 0), "stars": rewards["stars"]},
    }
