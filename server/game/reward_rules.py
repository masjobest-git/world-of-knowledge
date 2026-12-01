import json
from pathlib import Path

from .activity_rules import MARKET_ACTIVITIES


with (Path(__file__).parent / "data" / "reward_policy.json").open(encoding="utf-8") as source:
    REWARD_POLICY = json.load(source)


ACTIVITY_CATALOGS = {"market": MARKET_ACTIVITIES}


def reward_summary(completions):
    valid = {
        (area, quest_id)
        for area, quest_id in completions
        if quest_id in ACTIVITY_CATALOGS.get(area, {})
    }
    count = len(valid)
    return {
        "completedCount": count,
        "stars": count * REWARD_POLICY["starsPerActivity"],
        "coins": count * REWARD_POLICY["coinsPerActivity"],
        "level": 1 + count // REWARD_POLICY["activitiesPerLevel"],
        "achievementIds": [
            milestone["id"]
            for milestone in REWARD_POLICY["milestones"]
            if count >= milestone["required"]
        ],
    }
