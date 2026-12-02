import json

from django.contrib.auth import get_user_model
from django.test import Client, TestCase
from django.urls import reverse

from .activity_rules import GARDEN_ACTIVITIES, expected_result
from .models import ActivityCompletion


class GardenAPITests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(username='garden-player')
        self.other = get_user_model().objects.create_user(username='garden-other')
        self.client.force_login(self.user)
        self.first = next(iter(GARDEN_ACTIVITIES))
        self.correct = expected_result(GARDEN_ACTIVITIES[self.first])
        self.progress = reverse('garden_progress')

    def submit(self, quest=None, payload=None, client=None):
        return (client or self.client).post(reverse('complete_garden_quest', args=[quest or self.first]), json.dumps({'answer': self.correct} if payload is None else payload), content_type='application/json')

    def test_guest_and_csrf_protection(self):
        self.assertEqual(Client().get(self.progress).status_code, 401)
        self.assertEqual(self.submit(client=Client()).status_code, 401)
        csrf_client = Client(enforce_csrf_checks=True)
        csrf_client.force_login(self.user)
        self.assertEqual(self.submit(client=csrf_client).status_code, 403)
        self.assertFalse(ActivityCompletion.objects.exists())

    def test_wrong_correct_and_replay(self):
        self.assertFalse(self.submit(payload={'answer': (self.correct + 1) % 3}).json()['correct'])
        self.assertTrue(self.submit().json()['newlyCompleted'])
        self.assertFalse(self.submit().json()['newlyCompleted'])
        self.assertEqual(self.client.get(self.progress).json(), {'completedIds': [self.first]})
        self.assertEqual(ActivityCompletion.objects.count(), 1)
        self.assertEqual(self.client.get(reverse('player_rewards')).json()['coins'], 5)

    def test_locked_unknown_and_invalid_payloads(self):
        self.assertEqual(self.submit('garden-plants-2').status_code, 409)
        self.assertEqual(self.submit('counting-1').status_code, 404)
        for payload in ({'answer': True}, {'answer': '1'}, {'answer': 3}, {'answer': self.correct, 'coins': 999}, {'answer': self.correct, 'user_id': self.other.pk}):
            self.assertEqual(self.submit(payload=payload).status_code, 400)
        self.assertFalse(ActivityCompletion.objects.exists())

    def test_user_and_area_isolation(self):
        ActivityCompletion.objects.create(user=self.user, area='market', quest_id='counting-1')
        self.submit()
        self.assertEqual(self.client.get(reverse('market_progress')).json(), {'completedIds': ['counting-1']})
        self.client.force_login(self.other)
        self.assertEqual(self.client.get(self.progress).json(), {'completedIds': []})
        self.assertEqual(self.client.get(reverse('player_rewards')).json()['coins'], 0)

    def test_active_garden_activities_and_first_city_upgrade(self):
        for quest, activity in list(GARDEN_ACTIVITIES.items())[:10]:
            response = self.submit(quest, {'answer': expected_result(activity)})
            self.assertEqual(response.status_code, 200)
            self.assertTrue(response.json()['newlyCompleted'])
        summary = self.client.get(reverse('player_rewards')).json()
        self.assertEqual(summary['areaCounts'], {'market': 0, 'library': 0, 'garden': 10})
        self.assertEqual(summary['coins'], 50)
        self.assertEqual(self.submit('garden-animals-2').status_code, 409)
        self.assertEqual(self.submit('garden-water-1').status_code, 409)
        for level, balance in ((1, 25),):
            response = self.client.post(reverse('upgrade_building', args=['garden']), json.dumps({'targetLevel': level}), content_type='application/json')
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json()['coins'], balance)
        self.assertEqual(self.client.post(reverse('upgrade_building', args=['garden']), json.dumps({'targetLevel': 2}), content_type='application/json').status_code, 409)
        self.assertEqual(self.client.get(self.progress).json()['completedIds'], list(GARDEN_ACTIVITIES)[:10])


    def test_registered_animal_progress_unlock_rewards_and_replay(self):
        entries = list(GARDEN_ACTIVITIES.items())
        animal_id, animal = entries[10]
        animal_answer = expected_result(animal)
        self.assertEqual(self.submit(animal_id, {'answer': animal_answer}).status_code, 409)
        for quest, activity in entries[:10]:
            self.assertTrue(self.submit(quest, {'answer': expected_result(activity)}).json()['newlyCompleted'])
        self.assertEqual(self.client.get(reverse('player_rewards')).json()['coins'], 50)
        upgrade = self.client.post(reverse('upgrade_building', args=['garden']), json.dumps({'targetLevel': 1}), content_type='application/json')
        self.assertEqual(upgrade.status_code, 200)
        self.assertEqual(self.submit(entries[11][0], {'answer': expected_result(entries[11][1])}).status_code, 409)
        wrong = self.submit(animal_id, {'answer': (animal_answer + 1) % 3}).json()
        self.assertFalse(wrong['correct'])
        self.assertFalse(wrong['newlyCompleted'])
        for index, (quest, activity) in enumerate(entries[10:20], start=11):
            response = self.submit(quest, {'answer': expected_result(activity)})
            self.assertEqual(response.status_code, 200)
            self.assertTrue(response.json()['newlyCompleted'])
            self.assertEqual(response.json()['completedIds'], [key for key, _ in entries[:index]])
            replay = self.submit(quest, {'answer': expected_result(activity)}).json()
            self.assertTrue(replay['correct'])
            self.assertFalse(replay['newlyCompleted'])
        summary = self.client.get(reverse('player_rewards')).json()
        self.assertEqual(summary['areaCounts']['garden'], 20)
        self.assertEqual(summary['stars'], 20)
        self.assertEqual(summary['coins'], 75)
        self.assertEqual(ActivityCompletion.objects.filter(user=self.user, area='garden').count(), 20)
        self.assertEqual(self.client.get(self.progress).json()['completedIds'], list(GARDEN_ACTIVITIES)[:20])
        self.assertEqual(self.submit('garden-water-2').status_code, 409)
        self.assertEqual(self.submit('garden-weather-2').status_code, 409)
        self.assertEqual(self.submit('garden-seasons-2').status_code, 409)
        self.client.force_login(self.other)
        self.assertEqual(self.client.get(self.progress).json(), {'completedIds': []})
        self.assertEqual(self.submit(animal_id, {'answer': animal_answer}).status_code, 409)
        self.assertEqual(self.client.get(reverse('player_rewards')).json()['coins'], 0)

    def test_water_all_missions_and_second_upgrade(self):
        entries = list(GARDEN_ACTIVITIES.items())
        water_id, water = entries[20]
        self.assertEqual(self.submit(water_id, {'answer': expected_result(water)}).status_code, 409)
        for quest, activity in entries[:20]:
            self.assertTrue(self.submit(quest, {'answer': expected_result(activity)}).json()['newlyCompleted'])
        upgrade = self.client.post(reverse('upgrade_building', args=['garden']), json.dumps({'targetLevel': 1}), content_type='application/json')
        self.assertEqual(upgrade.status_code, 200)
        self.assertEqual(self.submit(entries[21][0], {'answer': expected_result(entries[21][1])}).status_code, 409)
        for index, (quest, activity) in enumerate(entries[20:30], start=21):
            answer = expected_result(activity)
            self.assertFalse(self.submit(quest, {'answer': (answer + 1) % 3}).json()['correct'])
            result = self.submit(quest, {'answer': answer}).json()
            self.assertTrue(result['newlyCompleted'])
            self.assertEqual(result['completedIds'], [key for key, _ in entries[:index]])
            self.assertFalse(self.submit(quest, {'answer': answer}).json()['newlyCompleted'])
        summary = self.client.get(reverse('player_rewards')).json()
        self.assertEqual(summary['areaCounts']['garden'], 30)
        self.assertEqual(summary['stars'], 30)
        self.assertEqual(summary['coins'], 125)
        self.assertEqual(self.submit('garden-weather-2').status_code, 409)
        self.assertEqual(self.submit('garden-seasons-2').status_code, 409)
        upgrade = self.client.post(reverse('upgrade_building', args=['garden']), json.dumps({'targetLevel': 2}), content_type='application/json')
        self.assertEqual(upgrade.status_code, 200)
        self.assertEqual(upgrade.json()['coins'], 75)

    def test_weather_missions_unlock_and_replay(self):
        entries = list(GARDEN_ACTIVITIES.items())
        first, activity = entries[30]
        self.assertEqual(self.submit(first, {'answer': expected_result(activity)}).status_code, 409)
        for quest, activity in entries[:30]:
            self.assertTrue(self.submit(quest, {'answer': expected_result(activity)}).json()['newlyCompleted'])
        for index, (quest, activity) in enumerate(entries[30:40], start=31):
            answer = expected_result(activity)
            self.assertFalse(self.submit(quest, {'answer': (answer + 1) % 3}).json()['correct'])
            result = self.submit(quest, {'answer': answer}).json()
            self.assertTrue(result['newlyCompleted'])
            self.assertEqual(result['completedIds'], [key for key, _ in entries[:index]])
            self.assertFalse(self.submit(quest, {'answer': answer}).json()['newlyCompleted'])
        summary = self.client.get(reverse('player_rewards')).json()
        self.assertEqual(summary['areaCounts']['garden'], 40)
        self.assertEqual(summary['stars'], 40)
        self.assertEqual(summary['coins'], 200)
        self.assertEqual(self.submit('garden-seasons-2').status_code, 409)

    def test_seasons_missions_unlock_and_replay(self):
        entries = list(GARDEN_ACTIVITIES.items())
        first, activity = entries[40]
        self.assertEqual(self.submit(first, {'answer': expected_result(activity)}).status_code, 409)
        for quest, activity in entries[:40]:
            self.assertTrue(self.submit(quest, {'answer': expected_result(activity)}).json()['newlyCompleted'])
        for index, (quest, activity) in enumerate(entries[40:50], start=41):
            answer = expected_result(activity)
            self.assertFalse(self.submit(quest, {'answer': (answer + 1) % 3}).json()['correct'])
            result = self.submit(quest, {'answer': answer}).json()
            self.assertTrue(result['newlyCompleted'])
            self.assertEqual(result['completedIds'], [key for key, _ in entries[:index]])
            self.assertFalse(self.submit(quest, {'answer': answer}).json()['newlyCompleted'])
        summary = self.client.get(reverse('player_rewards')).json()
        self.assertEqual(summary['areaCounts']['garden'], 50)
        self.assertEqual(summary['stars'], 50)
        self.assertEqual(summary['coins'], 250)
        self.assertEqual(self.submit('garden-ecology-2').status_code, 409)

    def test_ecology_missions_unlock_and_replay(self):
        entries = list(GARDEN_ACTIVITIES.items())
        first, activity = entries[50]
        self.assertEqual(self.submit(first, {'answer': expected_result(activity)}).status_code, 409)
        for quest, activity in entries[:50]:
            self.assertTrue(self.submit(quest, {'answer': expected_result(activity)}).json()['newlyCompleted'])
        for index, (quest, activity) in enumerate(entries[50:60], start=51):
            answer = expected_result(activity)
            self.assertFalse(self.submit(quest, {'answer': (answer + 1) % 3}).json()['correct'])
            result = self.submit(quest, {'answer': answer}).json()
            self.assertTrue(result['newlyCompleted'])
            self.assertEqual(result['completedIds'], [key for key, _ in entries[:index]])
            self.assertFalse(self.submit(quest, {'answer': answer}).json()['newlyCompleted'])
        summary = self.client.get(reverse('player_rewards')).json()
        self.assertEqual(summary['areaCounts']['garden'], 60)
        self.assertEqual(summary['stars'], 60)
        self.assertEqual(summary['coins'], 300)
