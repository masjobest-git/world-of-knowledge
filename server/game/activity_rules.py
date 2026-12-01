import json
from pathlib import Path


with (Path(__file__).parent / "data" / "market_activities.json").open(encoding="utf-8") as source:
    MARKET_ACTIVITIES = {entry["id"]: entry["activity"] for entry in json.load(source)}


def expected_result(activity):
    kind = activity["type"]
    if kind == "add-items":
        return activity["initialCount"] + activity["requiredCount"]
    if kind == "remove-items":
        return activity["initialCount"] - activity["requiredCount"]
    if kind == "multiply":
        return activity["groups"] * activity["itemsPerGroup"]
    if kind == "divide":
        return activity["totalItems"] // activity["groups"]
    if kind == "payment":
        return activity["price"]
    if kind == "change":
        return activity["paid"] - activity["price"]
    raise ValueError("Unsupported activity type.")


def is_correct_answer(activity, answer):
    return type(answer) is int and answer >= 0 and answer == expected_result(activity)


def ordered_completed_ids(completed_ids):
    completed = set(completed_ids)
    return [quest_id for quest_id in MARKET_ACTIVITIES if quest_id in completed]


def can_attempt(quest_id, completed_ids):
    if quest_id not in MARKET_ACTIVITIES:
        return False
    completed = set(completed_ids)
    if quest_id in completed:
        return True
    next_id = next((key for key in MARKET_ACTIVITIES if key not in completed), None)
    return quest_id == next_id
