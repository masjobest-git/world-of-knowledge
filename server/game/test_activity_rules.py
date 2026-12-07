from unittest import TestCase

from .activity_rules import (
    ACTIVITY_CATALOGS,
    ACTIVITY_TOPICS,
    MARKET_ACTIVITIES,
    activity_topic,
    can_attempt,
    expected_result,
    is_correct_answer,
    ordered_completed_ids,
)


class ActivityRulesTests(TestCase):
    def test_all_sixty_expected_results(self):
        expected = {
            "counting": list(range(1, 11)),
            "addition": [2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
            "subtraction": [1, 2, 2, 3, 3, 4, 4, 5, 5, 6],
            "multiplication": [4, 6, 6, 9, 8, 8, 12, 12, 16, 20],
            "division": [2, 3, 2, 4, 3, 5, 4, 3, 5, 5],
            "money": [100, 200, 300, 500, 700, 200, 600, 400, 200, 800],
        }
        self.assertEqual(len(MARKET_ACTIVITIES), 60)
        for topic, results in expected.items():
            for index, result in enumerate(results, 1):
                activity = MARKET_ACTIVITIES[f"{topic}-{index}"]
                self.assertEqual(expected_result(activity), result)
                self.assertTrue(is_correct_answer(activity, result))
                self.assertFalse(is_correct_answer(activity, result + 1))

    def test_invalid_types_are_rejected(self):
        activity = MARKET_ACTIVITIES["counting-1"]
        for answer in (True, False, 1.0, "1", None, [], {}, -1):
            self.assertFalse(is_correct_answer(activity, answer))

    def test_all_progress_states_preserve_order_and_replay(self):
        ids = list(MARKET_ACTIVITIES)
        for count in range(61):
            completed = ids[:count]
            for index, quest_id in enumerate(ids):
                self.assertEqual(can_attempt(quest_id, completed), index <= count)
            self.assertFalse(can_attempt("unknown", completed))

    def test_progress_is_ordered_and_filters_unknown_ids(self):
        self.assertEqual(
            ordered_completed_ids(["counting-2", "unknown", "counting-1", "counting-2"]),
            ["counting-1", "counting-2"],
        )

    def test_every_activity_has_a_server_defined_topic(self):
        for area, activities in ACTIVITY_CATALOGS.items():
            self.assertEqual(set(ACTIVITY_TOPICS[area]), set(activities))
            for quest_id in activities:
                self.assertEqual(
                    activity_topic(area, quest_id), ACTIVITY_TOPICS[area][quest_id]
                )
        self.assertEqual(activity_topic("market", "money-1"), "money")
        self.assertIsNone(activity_topic("market", "unknown-1"))
        self.assertIsNone(activity_topic("unknown", "counting-1"))
