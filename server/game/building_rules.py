import json
from pathlib import Path


with (Path(__file__).parent / "data" / "building_policy.json").open(encoding="utf-8") as source:
    BUILDING_POLICY = json.load(source)

BUILDING_IDS = tuple(BUILDING_POLICY["buildings"])
UPGRADE_RULES = {rule["level"]: rule for rule in BUILDING_POLICY["levels"]}


def upgrade_status(summary, building, level):
    if building not in BUILDING_IDS or type(level) is not int or level not in UPGRADE_RULES:
        return "invalid"
    current = summary["buildingLevels"][building]
    if level <= current:
        return "already_upgraded"
    if level != current + 1:
        return "locked"
    rule = UPGRADE_RULES[level]
    if summary["areaCounts"][building] < rule["required"]:
        return "locked"
    if summary["coins"] < rule["cost"]:
        return "insufficient_coins"
    return "ready"
