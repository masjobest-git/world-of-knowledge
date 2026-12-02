from collections import Counter
from unittest import TestCase

from .activity_rules import LIBRARY_ACTIVITIES, expected_result, is_correct_answer


class SpellingRulesTests(TestCase):
    def test_all_ten_words_have_exact_letters_and_validation(self):
        words = ["APPLE", "BALL", "CAT", "DOG", "EGG", "FISH", "GIRL", "HOUSE", "ICE CREAM", "JUICE"]
        for position, word in enumerate(words, 1):
            activity = LIBRARY_ACTIVITIES[f"alphabet-{position}"]
            self.assertEqual(activity["type"], "spelling")
            self.assertEqual(expected_result(activity), word)
            self.assertEqual(Counter(activity["tiles"]), Counter(word.replace(" ", "")))
            self.assertTrue(is_correct_answer(activity, word))
            for wrong in (True, None, 0, 1, 2, "WRONG", word.lower(), word + " ", list(word)):
                self.assertFalse(is_correct_answer(activity, wrong))

    def test_remaining_library_topics_still_validate_choice_indices(self):
        self.assertEqual(len(LIBRARY_ACTIVITIES), 60)
        for quest_id, activity in LIBRARY_ACTIVITIES.items():
            if not quest_id.startswith("alphabet-"):
                self.assertEqual(activity["type"], "choice")
                self.assertTrue(is_correct_answer(activity, expected_result(activity)))
                self.assertFalse(is_correct_answer(activity, str(expected_result(activity))))
