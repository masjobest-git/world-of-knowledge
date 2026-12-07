from unittest import TestCase

from .activity_rules import MARKET_ACTIVITIES
from .reward_rules import reward_summary


class RewardRulesTests(TestCase):
    def test_all_market_progress_states(self):
        ids = list(MARKET_ACTIVITIES)
        for count in range(61):
            summary = reward_summary(("market", quest_id) for quest_id in ids[:count])
            self.assertEqual(summary["completedCount"], count)
            self.assertEqual(summary["stars"], count)
            self.assertEqual(summary["coins"], count * 5)
            self.assertEqual(summary["level"], 1 + count // 10)
            self.assertEqual(len(summary["achievementIds"]), sum(count >= n for n in (1, 10, 30, 60)))

    def test_duplicate_and_unknown_activities_do_not_earn_rewards(self):
        result = reward_summary([
            ("market", "counting-1"), ("market", "counting-1"),
            ("market", "unknown"), ("unknown", "counting-1"),
        ])
        self.assertEqual(result["stars"], 1)
        self.assertEqual(result["coins"], 5)
        self.assertEqual(result["achievementIds"], ["first-step"])
