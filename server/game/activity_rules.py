import json
from pathlib import Path


with (Path(__file__).parent / "data" / "market_activities.json").open(encoding="utf-8") as source:
    MARKET_ACTIVITIES = {entry["id"]: entry["activity"] for entry in json.load(source)}


with (Path(__file__).parent / "data" / "library_activities.json").open(encoding="utf-8") as source:
    LIBRARY_ENTRIES = json.load(source)

LIBRARY_ACTIVITIES = {entry["id"]: entry["activity"] for entry in LIBRARY_ENTRIES}
with (Path(__file__).parent / "data" / "garden_activities.json").open(encoding="utf-8") as source:
    GARDEN_ENTRIES = json.load(source)

GARDEN_ACTIVE_TOPICS = {"plants", "animals", "water", "weather", "seasons", "ecology"}
GARDEN_ACTIVITIES = {
    entry["id"]: entry["activity"]
    for entry in GARDEN_ENTRIES
    if entry["topic"] in GARDEN_ACTIVE_TOPICS
}
ACTIVITY_CATALOGS = {
    "market": MARKET_ACTIVITIES,
    "library": LIBRARY_ACTIVITIES,
    "garden": GARDEN_ACTIVITIES,
}


def expected_result(activity):
    kind = activity["type"]
    if kind == "spelling":
        return activity["word"]
    if kind == "choice":
        return activity["correctIndex"]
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
    if activity["type"] == "spelling":
        return type(answer) is str and answer == expected_result(activity)
    return type(answer) is int and answer >= 0 and answer == expected_result(activity)


def ordered_completed_ids(completed_ids, activities=MARKET_ACTIVITIES):
    completed = set(completed_ids)
    return [quest_id for quest_id in activities if quest_id in completed]


def can_attempt(quest_id, completed_ids, activities=MARKET_ACTIVITIES):
    if quest_id not in activities:
        return False
    completed = set(completed_ids)
    if quest_id in completed:
        return True
    next_id = next((key for key in activities if key not in completed), None)
    return quest_id == next_id
