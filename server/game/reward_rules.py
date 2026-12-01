import json
from pathlib import Path

from .activity_rules import MARKET_ACTIVITIES
from .building_rules import BUILDING_IDS


with (Path(__file__).parent / "data" / "reward_policy.json").open(encoding="utf-8") as source:
    REWARD_POLICY = json.load(source)


ACTIVITY_CATALOGS = {"market": MARKET_ACTIVITIES}


def reward_summary(completions, upgrades=()):
    valid = {
        (area, quest_id)
        for area, quest_id in completions
        if quest_id in ACTIVITY_CATALOGS.get(area, {})
    }
    count = len(valid)
    area_counts = {area: sum(key == area for key, _ in valid) for area in BUILDING_IDS}
    levels = dict.fromkeys(BUILDING_IDS, 0)
    spent = 0
    for building, level, cost in upgrades:
        levels[building] = max(levels[building], level)
        spent += cost
    return {
        "completedCount": count,
        "stars": count * REWARD_POLICY["starsPerActivity"],
        "coins": count * REWARD_POLICY["coinsPerActivity"] - spent,
        "coinsSpent": spent,
        "buildingLevels": levels,
        "areaCounts": area_counts,
        "level": 1 + count // REWARD_POLICY["activitiesPerLevel"],
        "achievementIds": [
            milestone["id"]
            for milestone in REWARD_POLICY["milestones"]
            if count >= milestone["required"]
        ],
    }
