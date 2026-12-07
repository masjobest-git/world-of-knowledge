from unittest import TestCase

from .activity_rules import MARKET_ACTIVITIES
from .building_rules import upgrade_status
from .reward_rules import reward_summary


class BuildingRulesTests(TestCase):
    def test_thresholds_and_remaining_balance(self):
        ids = list(MARKET_ACTIVITIES)
        for count in range(61):
            completions = [("market", quest_id) for quest_id in ids[:count]]
            upgrades = []
            for level, threshold, cost in [(1, 10, 25), (2, 30, 50), (3, 60, 100)]:
                summary = reward_summary(completions, upgrades)
                self.assertEqual(upgrade_status(summary, "market", level), "ready" if count >= threshold else "locked")
                if count >= threshold:
                    upgrades.append(("market", level, cost))
            summary = reward_summary(completions, upgrades)
            self.assertEqual(summary["coins"], count * 5 - sum(item[2] for item in upgrades))
            self.assertEqual(summary["stars"], count)
            self.assertEqual(upgrade_status(summary, "library", 1), "locked")
            self.assertEqual(upgrade_status(summary, "garden", 1), "locked")

    def test_skip_retry_balance_and_invalid(self):
        summary = reward_summary(("market", quest_id) for quest_id in MARKET_ACTIVITIES)
        self.assertEqual(upgrade_status(summary, "market", 2), "locked")
        summary["coins"] = 24
        self.assertEqual(upgrade_status(summary, "market", 1), "insufficient_coins")
        summary["buildingLevels"]["market"] = 1
        self.assertEqual(upgrade_status(summary, "market", 1), "already_upgraded")
        self.assertEqual(upgrade_status(summary, "market", True), "invalid")
        self.assertEqual(upgrade_status(summary, "unknown", 1), "invalid")
