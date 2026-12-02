from collections import Counter
from unittest import TestCase

from .activity_rules import ACTIVITY_CATALOGS, GARDEN_ACTIVITIES, GARDEN_ENTRIES, MARKET_ACTIVITIES, LIBRARY_ACTIVITIES, can_attempt, expected_result, is_correct_answer, ordered_completed_ids
from .reward_rules import reward_summary
from .building_rules import upgrade_status


class GardenRulesTests(TestCase):
    def test_sixty_ordered_unique_activities(self):
        self.assertEqual(len(GARDEN_ENTRIES), 60)
        self.assertEqual(len(GARDEN_ACTIVITIES), 60)
        self.assertEqual(Counter(entry['topic'] for entry in GARDEN_ENTRIES), dict.fromkeys(('plants', 'animals', 'water', 'weather', 'seasons', 'ecology'), 10))
        self.assertEqual([entry['position'] for entry in GARDEN_ENTRIES], list(range(1, 11)) * 6)
        self.assertEqual(len(set().union(*(set(catalog) for catalog in ACTIVITY_CATALOGS.values()))), 180)

    def test_choices_and_invalid_answers(self):
        for entry in GARDEN_ENTRIES:
            activity = entry['activity']
            self.assertEqual(len(set(entry['options'])), 3)
            self.assertIn(expected_result(activity), range(3))
            for index in range(3):
                self.assertEqual(is_correct_answer(activity, index), index == expected_result(activity))
            for invalid in (True, False, None, '0', -1, 3, [], {}):
                self.assertFalse(is_correct_answer(activity, invalid))

    def test_all_progress_states_preserve_order_and_replay(self):
        ids = list(GARDEN_ACTIVITIES)
        for count in range(61):
            done = ids[:count]
            self.assertEqual(ordered_completed_ids(done[::-1] + ['unknown'], GARDEN_ACTIVITIES), done)
            for index, quest_id in enumerate(ids):
                self.assertEqual(can_attempt(quest_id, done, GARDEN_ACTIVITIES), index <= count)
            self.assertFalse(can_attempt('counting-1', done, GARDEN_ACTIVITIES))

    def test_rewards_and_garden_upgrade_thresholds(self):
        previous = [('market', next(iter(MARKET_ACTIVITIES))), ('library', next(iter(LIBRARY_ACTIVITIES)))]
        for count, threshold in ((9, 'locked'), (10, 'ready')):
            entries = previous + [('garden', key) for key in list(GARDEN_ACTIVITIES)[:count]]
            summary = reward_summary(entries + entries, ())
            self.assertEqual(summary['areaCounts'], {'market': 1, 'library': 1, 'garden': count})
            self.assertEqual(summary['stars'], count + 2)
            self.assertEqual(summary['coins'], (count + 2) * 5)
            self.assertEqual(upgrade_status(summary, 'garden', 1), threshold)
        summary = reward_summary(previous + [('garden', key) for key in list(GARDEN_ACTIVITIES)[:11]] + [('garden', GARDEN_ENTRIES[10]['id'])], [('garden', 1, 25)])
        self.assertEqual(summary['areaCounts'], {'market': 1, 'library': 1, 'garden': 11})
        self.assertEqual(summary['stars'], 13)
        self.assertEqual(summary['coins'], 40)
        self.assertEqual(upgrade_status(summary, 'garden', 2), 'locked')


    def test_animals_and_water_unlock_in_order(self):
        ids = list(GARDEN_ACTIVITIES)
        self.assertEqual(ids, [entry['id'] for entry in GARDEN_ENTRIES[:60]])
        self.assertFalse(can_attempt(ids[10], ids[:9], GARDEN_ACTIVITIES))
        self.assertTrue(can_attempt(ids[10], ids[:10], GARDEN_ACTIVITIES))
        self.assertFalse(can_attempt(ids[11], ids[:10], GARDEN_ACTIVITIES))
        self.assertFalse(can_attempt(ids[20], ids[:19], GARDEN_ACTIVITIES))
        self.assertTrue(can_attempt(ids[20], ids[:20], GARDEN_ACTIVITIES))
        self.assertFalse(can_attempt(ids[21], ids[:20], GARDEN_ACTIVITIES))
        self.assertFalse(can_attempt(ids[30], ids[:29], GARDEN_ACTIVITIES))
        self.assertTrue(can_attempt(ids[30], ids[:30], GARDEN_ACTIVITIES))
        self.assertFalse(can_attempt(ids[40], ids[:39], GARDEN_ACTIVITIES))
        self.assertTrue(can_attempt(ids[40], ids[:40], GARDEN_ACTIVITIES))
        self.assertFalse(can_attempt(ids[50], ids[:49], GARDEN_ACTIVITIES))
        self.assertTrue(can_attempt(ids[50], ids[:50], GARDEN_ACTIVITIES))
        self.assertFalse(can_attempt(ids[51], ids[:50], GARDEN_ACTIVITIES))

    def test_animal_rewards_preserve_existing_rewards_and_spending(self):
        entries = [('garden', key) for key in list(GARDEN_ACTIVITIES)[:20]]
        summary = reward_summary(entries + entries, [('garden', 1, 25)])
        self.assertEqual(summary['areaCounts']['garden'], 20)
        self.assertEqual(summary['stars'], 20)
        self.assertEqual(summary['coins'], 75)

    def test_water_rewards_and_second_upgrade(self):
        entries = [('garden', key) for key in list(GARDEN_ACTIVITIES)[:30]]
        summary = reward_summary(entries + entries, [('garden', 1, 25)])
        self.assertEqual(summary['areaCounts']['garden'], 30)
        self.assertEqual(summary['stars'], 30)
        self.assertEqual(summary['coins'], 125)
        self.assertEqual(upgrade_status(summary, 'garden', 2), 'ready')
