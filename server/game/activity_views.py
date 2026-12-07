import re

from django.contrib.auth import get_user_model
from django.core.exceptions import RequestDataTooBig
from django.db import transaction
from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET, require_POST

from .api_security import decode_json
from .activity_rules import (
    ACTIVITY_CATALOGS,
    LIBRARY_ENTRIES,
    activity_topic,
    can_attempt,
    is_correct_answer,
    ordered_completed_ids,
)
from .models import ActivityCompletion
from .daily_challenges import record_daily_success
from .parent_reports import record_learning_answer


def completed_activity_ids(user, area):
    ids = ActivityCompletion.objects.filter(user=user, area=area).values_list(
        "quest_id", flat=True
    )
    return ordered_completed_ids(ids, ACTIVITY_CATALOGS[area])


@require_GET
@never_cache
def activity_progress(request, area="market"):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)
    if area not in ACTIVITY_CATALOGS:
        return JsonResponse({"error": "Area not found."}, status=404)
    return JsonResponse({"completedIds": completed_activity_ids(request.user, area)})


@require_POST
@never_cache
def complete_activity(request, quest_id, area="market"):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)

    activities = ACTIVITY_CATALOGS.get(area, {})
    activity = activities.get(quest_id)
    if activity is None:
        return JsonResponse({"error": "Activity not found."}, status=404)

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

    if not isinstance(data, dict) or set(data) != {"answer"}:
        return JsonResponse({"error": "Only an answer is accepted."}, status=400)

    answer = data["answer"]
    if activity["type"] == "spelling":
        if type(answer) is not str or len(answer) > 20 or re.fullmatch(r"[A-Z]+(?: [A-Z]+)*", answer) is None:
            return JsonResponse({"error": "Invalid answer."}, status=400)
    else:
        if type(answer) is not int or not 0 <= answer <= 100000:
            return JsonResponse({"error": "Invalid answer."}, status=400)
        if activity["type"] == "choice" and answer not in range(3):
            return JsonResponse({"error": "Invalid answer."}, status=400)

    with transaction.atomic():
        user = get_user_model().objects.select_for_update().filter(pk=request.user.pk, is_active=True).first()
        if user is None:
            return JsonResponse({"error": "Authentication required."}, status=401)
        completed_ids = completed_activity_ids(user, area)
        if not can_attempt(quest_id, completed_ids, activities):
            return JsonResponse({"error": "Activity is locked."}, status=409)

        correct = is_correct_answer(activity, answer)
        record_learning_answer(user, area, activity_topic(area, quest_id), correct)
        created = False
        if correct:
            _, created = ActivityCompletion.objects.get_or_create(
                user=user, area=area, quest_id=quest_id
            )
            if created:
                completed_ids.append(quest_id)
            record_daily_success(user, area)

        return JsonResponse({
            "correct": correct,
            "newlyCompleted": created,
            "completedIds": completed_ids,
        })


@require_GET
def library_activities(request):
    return JsonResponse({"activities": [
        {
            **{key: entry[key] for key in ("id", "topic", "position", "prompt")},
            **({"type": "spelling", "tiles": entry["activity"]["tiles"],
                "picture": entry["activity"]["picture"],
                "translation": entry["activity"]["translation"]}
               if entry["activity"]["type"] == "spelling" else {"options": entry["options"]}),
        }
        for entry in LIBRARY_ENTRIES
    ]})
