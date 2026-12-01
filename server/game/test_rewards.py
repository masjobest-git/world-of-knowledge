import json

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from .activity_rules import MARKET_ACTIVITIES, expected_result
from .models import ActivityCompletion


class RewardAPITests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(username="reward-player")
        self.other = get_user_model().objects.create_user(username="other-player")
        self.client.force_login(self.user)
        self.url = reverse("player_rewards")

    def submit(self, quest_id, answer):
        return self.client.post(
            reverse("complete_market_quest", args=[quest_id]),
            data=json.dumps({"answer": answer}), content_type="application/json",
        )

    def test_guest_cannot_read_rewards(self):
        self.client.logout()
        self.assertEqual(self.client.get(self.url).status_code, 401)

    def test_initial_summary_and_cache_protection(self):
        response = self.client.get(self.url)
        self.assertEqual(response.json(), {
            "completedCount": 0, "stars": 0, "coins": 0,
            "level": 1, "achievementIds": [], "coinsSpent": 0,
            "buildingLevels": {"market": 0, "library": 0, "garden": 0},
            "areaCounts": {"market": 0, "library": 0, "garden": 0},
        })
        self.assertIn("no-store", response["Cache-Control"])

    def test_correct_answer_awards_once_and_replay_does_not_award(self):
        self.assertEqual(self.submit("counting-1", 1).status_code, 200)
        first = self.client.get(self.url).json()
        self.assertEqual(first["coins"], 5)
        self.assertEqual(first["stars"], 1)
        self.assertEqual(self.submit("counting-1", 1).status_code, 200)
        self.assertEqual(self.client.get(self.url).json(), first)

    def test_wrong_and_locked_answers_do_not_award(self):
        self.assertEqual(self.submit("counting-1", 2).status_code, 200)
        self.assertEqual(self.submit("counting-2", 2).status_code, 409)
        self.assertEqual(self.client.get(self.url).json()["coins"], 0)

    def test_rewards_are_isolated_and_read_only(self):
        ActivityCompletion.objects.create(user=self.other, area="market", quest_id="counting-1")
        self.assertEqual(self.client.get(self.url, {"user_id": self.other.pk}).json()["coins"], 0)
        self.assertEqual(self.client.post(self.url, {"coins": 999}).status_code, 405)
        self.assertEqual(self.client.get(self.url).json()["coins"], 0)

    def test_full_market_rewards_and_levels(self):
        for quest_id, activity in MARKET_ACTIVITIES.items():
            self.assertEqual(self.submit(quest_id, expected_result(activity)).status_code, 200)
        summary = self.client.get(self.url).json()
        self.assertEqual(summary["completedCount"], 60)
        self.assertEqual(summary["stars"], 60)
        self.assertEqual(summary["coins"], 300)
        self.assertEqual(summary["level"], 7)
        self.assertEqual(len(summary["achievementIds"]), 4)
