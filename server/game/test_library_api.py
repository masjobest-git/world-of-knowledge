import json

from django.contrib.auth import get_user_model
from django.test import Client, TestCase
from django.urls import reverse

from .activity_rules import LIBRARY_ACTIVITIES, expected_result
from .models import ActivityCompletion


class LibraryAPITests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(username="library-player")
        self.other = get_user_model().objects.create_user(username="library-other")
        self.client.force_login(self.user)
        self.progress = reverse("library_progress")
        self.first = next(iter(LIBRARY_ACTIVITIES))
        self.answer = expected_result(LIBRARY_ACTIVITIES[self.first])

    def submit(self, quest_id=None, answer=None, client=None, payload=None):
        return (client or self.client).post(
            reverse("complete_library_quest", args=[quest_id or self.first]),
            json.dumps({"answer": self.answer if answer is None else answer} if payload is None else payload),
            content_type="application/json",
        )

    def test_catalog_is_public_and_excludes_correctness(self):
        response = Client().get(reverse("library_activities"))
        self.assertEqual(response.status_code, 200)
        activities = response.json()["activities"]
        self.assertEqual(len(activities), 60)
        for entry in activities:
            if entry["topic"] == "alphabet":
                self.assertEqual(set(entry), {"id", "topic", "position", "prompt", "type", "tiles", "picture", "translation"})
                self.assertEqual(entry["type"], "spelling")
            else:
                self.assertEqual(set(entry), {"id", "topic", "position", "prompt", "options"})
                self.assertEqual(len(entry["options"]), 3)

    def test_guest_cannot_store_progress(self):
        self.client.logout()
        self.assertEqual(self.client.get(self.progress).status_code, 401)
        self.assertEqual(self.submit().status_code, 401)

    def test_correct_wrong_and_repeated_answers(self):
        self.assertFalse(self.submit(answer="WRONG").json()["correct"])
        self.assertFalse(ActivityCompletion.objects.exists())
        self.assertTrue(self.submit().json()["newlyCompleted"])
        self.assertFalse(self.submit().json()["newlyCompleted"])
        self.assertEqual(self.client.get(self.progress).json(), {"completedIds": [self.first]})
        self.assertEqual(ActivityCompletion.objects.count(), 1)

    def test_locked_unknown_and_invalid_payload(self):
        self.assertEqual(self.submit(quest_id="alphabet-2").status_code, 409)
        self.assertEqual(self.submit(quest_id="counting-1").status_code, 404)
        for payload in ({"answer": True}, {"answer": 3}, {"answer": "1"}, {"answer": self.answer, "user_id": self.other.pk}):
            self.assertEqual(self.submit(payload=payload).status_code, 400)
        self.assertFalse(ActivityCompletion.objects.exists())

    def test_user_and_area_isolation(self):
        ActivityCompletion.objects.create(user=self.user, area="market", quest_id="counting-1")
        self.submit()
        self.assertEqual(self.client.get(reverse("market_progress")).json(), {"completedIds": ["counting-1"]})
        self.client.force_login(self.other)
        self.assertEqual(self.client.get(self.progress).json(), {"completedIds": []})
        self.assertEqual(self.client.get(reverse("player_rewards")).json()["coins"], 0)

    def test_csrf_required(self):
        client = Client(enforce_csrf_checks=True)
        client.force_login(self.user)
        self.assertEqual(self.submit(client=client).status_code, 403)
        self.assertFalse(ActivityCompletion.objects.exists())

    def test_full_library_and_upgrade_share_existing_economy(self):
        ActivityCompletion.objects.create(user=self.user, area="market", quest_id="counting-1")
        for quest_id, activity in LIBRARY_ACTIVITIES.items():
            response = self.submit(quest_id, expected_result(activity))
            self.assertEqual(response.status_code, 200)
            self.assertTrue(response.json()["newlyCompleted"])
        summary = self.client.get(reverse("player_rewards")).json()
        self.assertEqual(summary["stars"], 61)
        self.assertEqual(summary["coins"], 305)
        self.assertEqual(summary["areaCounts"], {"market": 1, "library": 60, "garden": 0})
        for level, coins in ((1, 280), (2, 230), (3, 130)):
            response = self.client.post(reverse("upgrade_building", args=["library"]), json.dumps({"targetLevel": level}), content_type="application/json")
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json()["coins"], coins)
            self.assertEqual(response.json()["buildingLevels"]["library"], level)
        self.assertEqual(self.client.get(self.progress).json()["completedIds"], list(LIBRARY_ACTIVITIES))
