from collections import Counter
from unittest import TestCase

from .activity_rules import (
    LIBRARY_ACTIVITIES,
    LIBRARY_ENTRIES,
    MARKET_ACTIVITIES,
    can_attempt,
    expected_result,
    is_correct_answer,
    ordered_completed_ids,
)
from .reward_rules import reward_summary


class LibraryRulesTests(TestCase):
    def test_catalog_has_six_topics_with_ten_ordered_questions_each(self):
        self.assertEqual(len(LIBRARY_ACTIVITIES), 60)
        counts = Counter(entry["topic"] for entry in LIBRARY_ENTRIES)
        self.assertEqual(len(counts), 6)
        self.assertTrue(all(count == 10 for count in counts.values()))
        for topic in counts:
            entries = [entry for entry in LIBRARY_ENTRIES if entry["topic"] == topic]
            self.assertEqual([entry["position"] for entry in entries], list(range(1, 11)))
            self.assertEqual([entry["id"] for entry in entries], [f"{topic}-{n}" for n in range(1, 11)])

    def test_every_question_has_three_distinct_choices_and_one_correct_index(self):
        for entry in LIBRARY_ENTRIES:
            with self.subTest(quest=entry["id"]):
                if entry["activity"]["type"] == "spelling":
                    continue
                options = entry["options"]
                self.assertEqual(len(set(options)), 3)
                self.assertEqual(len(options), 3)
                activity = entry["activity"]
                self.assertIn(expected_result(activity), range(3))
                self.assertEqual(sum(is_correct_answer(activity, index) for index in range(3)), 1)
                for invalid in (True, False, None, "0", -1, 3):
                    self.assertFalse(is_correct_answer(activity, invalid))

    def test_every_library_progress_state_preserves_unlock_order(self):
        ids = list(LIBRARY_ACTIVITIES)
        for count in range(61):
            completed = ids[:count]
            self.assertEqual(ordered_completed_ids(completed[::-1] + ["unknown"], LIBRARY_ACTIVITIES), completed)
            for index, quest_id in enumerate(ids):
                self.assertEqual(can_attempt(quest_id, completed, LIBRARY_ACTIVITIES), index <= count)
            self.assertFalse(can_attempt("counting-1", completed, LIBRARY_ACTIVITIES))

    def test_rewards_count_each_area_and_preserve_existing_spending(self):
        completions = [("market", key) for key in list(MARKET_ACTIVITIES)[:11]]
        completions += [("library", key) for key in list(LIBRARY_ACTIVITIES)[:10]]
        result = reward_summary(completions + completions + [("library", "unknown")], [("market", 1, 25)])
        self.assertEqual(result["areaCounts"], {"market": 11, "library": 10, "garden": 0})
        self.assertEqual(result["stars"], 21)
        self.assertEqual(result["coins"], 80)
        self.assertEqual(result["coinsSpent"], 25)
        self.assertEqual(result["buildingLevels"]["market"], 1)
