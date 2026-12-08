from datetime import timedelta
from zoneinfo import ZoneInfo

from django.conf import settings
from django.db.models import F
from django.utils import timezone

from .activity_rules import ACTIVITY_CATALOGS, ACTIVITY_TOPICS, TOPIC_LABELS
from .daily_challenges import challenge_day, daily_status
from .models import (
    ActivityAnswerAttempt, ActivityCompletion, DailyChallenge,
    LearningDay, TopicLearningDay,
)
from .reward_views import user_reward_summary


def parent_enabled():
    return getattr(settings, "PARENT_DASHBOARD_ENABLED", False)


def player_account(user):
    return user is not None and user.is_active and not user.is_staff and not user.is_superuser


def record_learning_answer(user, area, topic, correct):
    if not player_account(user) or area not in ACTIVITY_CATALOGS:
        return
    if topic not in ACTIVITY_TOPICS.get(area, {}).values():
        return
    day = challenge_day()
    field = "correct" if correct else "incorrect"
    record, _ = LearningDay.objects.get_or_create(user=user, day=day, area=area)
    LearningDay.objects.filter(pk=record.pk).update(**{field: F(field) + 1})
    topic_record, _ = TopicLearningDay.objects.get_or_create(
        user=user, day=day, area=area, topic=topic
    )
    TopicLearningDay.objects.filter(pk=topic_record.pk).update(**{field: F(field) + 1})


def answer_summary(correct, incorrect):
    total = correct + incorrect
    return {"correct": correct, "incorrect": incorrect, "total": total,
            "accuracy": round(correct * 100 / total, 1) if total else None}


def learning_support_report(user):
    records = list(
        ActivityAnswerAttempt.objects.filter(user=user).order_by("created_at")
    )
    grouped = {}
    topic_errors = {}

    for record in records:
        key = (record.area, record.quest_id)
        grouped.setdefault(key, []).append(record)
        if not record.is_correct:
            topic_key = (record.area, record.topic)
            topic_errors[topic_key] = topic_errors.get(topic_key, 0) + 1

    items = []
    for (area, quest_id), attempts in grouped.items():
        incorrect = [attempt for attempt in attempts if not attempt.is_correct]
        if not incorrect:
            continue

        latest_wrong = incorrect[-1]
        topic_count = topic_errors.get((area, latest_wrong.topic), 0)
        if len(incorrect) < 3 and topic_count < 5:
            continue

        later_correct = next(
            (attempt for attempt in reversed(attempts)
             if attempt.is_correct and attempt.created_at > latest_wrong.created_at),
            None,
        )
        items.append({
            "area": area,
            "topic": latest_wrong.topic,
            "questId": quest_id,
            "prompt": latest_wrong.prompt,
            "incorrectCount": len(incorrect),
            "topicIncorrectCount": topic_count,
            "correctAnswer": latest_wrong.correct_answer,
            "lastIncorrectAt": latest_wrong.created_at.isoformat(),
            "recovered": later_correct is not None,
            "recoveredAt": later_correct.created_at.isoformat() if later_correct else None,
            "recentAttempts": [
                {
                    "answer": attempt.submitted_answer,
                    "isCorrect": attempt.is_correct,
                    "createdAt": attempt.created_at.isoformat(),
                }
                for attempt in attempts[-5:]
            ],
        })

    items.sort(key=lambda item: item["lastIncorrectAt"], reverse=True)
    return {
        "sameQuestionThreshold": 3,
        "sameTopicThreshold": 5,
        "items": items[:30],
    }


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
    topic_totals = {
        area: {topic: [0, 0] for topic in topics.values()}
        for area, topics in ACTIVITY_TOPICS.items()
    }
    for area, topic, correct, incorrect in TopicLearningDay.objects.filter(
        user=user, day__lte=day
    ).values_list("area", "topic", "correct", "incorrect"):
        if area not in topic_totals or topic not in topic_totals[area]:
            continue
        topic_totals[area][topic][0] += correct
        topic_totals[area][topic][1] += incorrect

    topics = {
        area: [
            {
                "id": topic,
                "label": TOPIC_LABELS[area][topic],
                "answers": answer_summary(*counts),
            }
            for topic, counts in topic_totals[area].items()
        ]
        for area in ACTIVITY_CATALOGS
    }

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
        "topics": topics,
        "learningSupport": learning_support_report(user),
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
