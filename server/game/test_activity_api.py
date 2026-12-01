import json

from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.test import Client, TestCase
from django.urls import reverse

from .activity_rules import MARKET_ACTIVITIES, expected_result
from .models import ActivityCompletion


class MarketActivityAPITests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(username="player")
        self.other = get_user_model().objects.create_user(username="other")
        self.client.force_login(self.user)
        self.progress_url = reverse("market_progress")

    def submit(self, quest_id="counting-1", data=None, client=None):
        if data is None:
            data = {"answer": 1}
        return (client or self.client).post(
            reverse("complete_market_quest", args=[quest_id]),
            data=json.dumps(data),
            content_type="application/json",
        )

    def test_guest_requires_authentication(self):
        self.client.logout()
        self.assertEqual(self.client.get(self.progress_url).status_code, 401)
        self.assertEqual(self.submit().status_code, 401)

    def test_empty_progress(self):
        response = self.client.get(self.progress_url)
        self.assertEqual(response.json(), {"completedIds": []})
        self.assertIn("no-store", response["Cache-Control"])

    def test_correct_answer_is_saved(self):
        response = self.submit()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {
            "correct": True, "newlyCompleted": True, "completedIds": ["counting-1"],
        })
        self.assertEqual(self.client.get(self.progress_url).json(), {
            "completedIds": ["counting-1"],
        })

    def test_wrong_answer_does_not_save(self):
        response = self.submit(data={"answer": 2})
        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.json()["correct"])
        self.assertFalse(ActivityCompletion.objects.exists())

    def test_locked_quest_cannot_be_completed(self):
        self.assertEqual(self.submit("counting-2", {"answer": 2}).status_code, 409)
        self.assertFalse(ActivityCompletion.objects.exists())

    def test_replay_is_idempotent(self):
        self.submit()
        response = self.submit()
        self.assertTrue(response.json()["correct"])
        self.assertFalse(response.json()["newlyCompleted"])
        self.assertEqual(ActivityCompletion.objects.count(), 1)

    def test_progress_is_isolated_by_user(self):
        self.submit()
        self.client.force_login(self.other)
        self.assertEqual(self.client.get(self.progress_url).json()["completedIds"], [])
        self.assertEqual(self.submit("counting-2", {"answer": 2}).status_code, 409)

    def test_unknown_quest(self):
        self.assertEqual(self.submit("unknown").status_code, 404)

    def test_payload_cannot_set_user_or_progress(self):
        for field, value in (("user_id", self.other.pk), ("completedIds", ["counting-1"]), ("points", 10000), ("correct", True)):
            self.assertEqual(self.submit(data={"answer": 1, field: value}).status_code, 400)
        self.assertFalse(ActivityCompletion.objects.exists())

    def test_invalid_answer_types(self):
        for answer in (True, False, 1.0, "1", None, [], {}, -1, 100001):
            self.assertEqual(self.submit(data={"answer": answer}).status_code, 400)
        self.assertFalse(ActivityCompletion.objects.exists())

    def test_invalid_json_and_content_type(self):
        url = reverse("complete_market_quest", args=["counting-1"])
        self.assertEqual(self.client.post(url, data="{", content_type="application/json").status_code, 400)
        self.assertEqual(self.client.post(url, data="1", content_type="text/plain").status_code, 415)
        self.assertEqual(self.client.post(url, data=" " * 1025, content_type="application/json").status_code, 413)

    def test_csrf_required(self):
        client = Client(enforce_csrf_checks=True)
        client.force_login(self.user)
        self.assertEqual(self.submit(client=client).status_code, 403)
        client.get(reverse("csrf_token"))
        response = client.post(
            reverse("complete_market_quest", args=["counting-1"]),
            data=json.dumps({"answer": 1}),
            content_type="application/json",
            HTTP_X_CSRFTOKEN=client.cookies["csrftoken"].value,
        )
        self.assertEqual(response.status_code, 200)

    def test_database_prevents_duplicates(self):
        ActivityCompletion.objects.create(user=self.user, area="market", quest_id="counting-1")
        with self.assertRaises(IntegrityError), transaction.atomic():
            ActivityCompletion.objects.create(user=self.user, area="market", quest_id="counting-1")

    def test_complete_all_sixty_and_replay(self):
        for quest_id, activity in MARKET_ACTIVITIES.items():
            response = self.submit(quest_id, {"answer": expected_result(activity)})
            self.assertEqual(response.status_code, 200)
            self.assertTrue(response.json()["newlyCompleted"])
        self.assertEqual(self.client.get(self.progress_url).json()["completedIds"], list(MARKET_ACTIVITIES))
        self.assertFalse(self.submit().json()["newlyCompleted"])
        self.assertEqual(ActivityCompletion.objects.filter(user=self.user).count(), 60)
