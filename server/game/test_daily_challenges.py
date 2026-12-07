from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone as utc_timezone
from threading import Barrier
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.db import close_old_connections, connection, connections
from django.test import Client, TestCase, TransactionTestCase
from django.urls import reverse

from .activity_rules import ACTIVITY_CATALOGS, expected_result
from .daily_challenges import challenge_day
from .models import ActivityCompletion, DailyChallenge


class DailyChallengeTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(username="daily-player", password="Daily-QA-test-93!")
        self.other = get_user_model().objects.create_user(username="daily-other")
        self.client.force_login(self.user)
        self.status_url = reverse("daily_challenges")
        self.claim_url = reverse("claim_daily_bonus")
        self.day = challenge_day()

    def status(self):
        return self.client.get(self.status_url).json()

    def submit(self, area, index=0, answer=None):
        quest_id, activity = list(ACTIVITY_CATALOGS[area].items())[index]
        return self.client.post(reverse(f"complete_{area}_quest", args=[quest_id]), {"answer": expected_result(activity) if answer is None else answer}, content_type="application/json")

    def finish(self):
        for area in ACTIVITY_CATALOGS:
            self.assertTrue(self.submit(area).json()["correct"])

    def claim(self, day=None):
        return self.client.post(self.claim_url, {"date": (day or self.day).isoformat()}, content_type="application/json")

    def coins(self):
        return self.client.get(reverse("player_rewards")).json()["coins"]

    def test_empty_status_read_only(self):
        response = self.client.get(self.status_url)
        self.assertEqual(response.status_code, 200)
        self.assertIn("no-store", response["Cache-Control"])
        self.assertEqual(response.json()["areas"], {"market": False, "library": False, "garden": False})
        self.assertEqual(response.json()["streak"], 0)
        self.assertFalse(DailyChallenge.objects.exists())

    def test_wrong_and_locked_do_not_count(self):
        self.assertFalse(self.submit("market", answer=2).json()["correct"])
        self.assertEqual(self.submit("market", index=1).status_code, 409)
        self.assertFalse(DailyChallenge.objects.exists())
        self.assertFalse(ActivityCompletion.objects.exists())

    def test_each_area_counts_once(self):
        self.submit("market")
        self.submit("market")
        self.submit("market", index=1)
        self.assertEqual(self.status()["completedCount"], 1)
        self.assertEqual(ActivityCompletion.objects.filter(user=self.user).count(), 2)
        self.assertEqual(DailyChallenge.objects.filter(user=self.user).count(), 1)

    def test_full_day_claim_once_and_regular_rewards_unchanged(self):
        self.finish()
        self.assertEqual(self.coins(), 15)
        self.assertEqual(self.status()["completedCount"], 3)
        self.assertEqual(self.status()["pendingDates"], [self.day.isoformat()])
        self.assertEqual(self.status()["streak"], 1)
        first = self.claim()
        self.assertEqual(first.status_code, 200)
        self.assertEqual(first.json()["awardedCoins"], 15)
        self.assertEqual(first.json()["rewards"]["coins"], 30)
        self.assertEqual(first.json()["rewards"]["dailyBonusCoins"], 15)
        self.assertEqual(self.client.get(reverse("player_rewards")).json()["dailyBonusCoins"], 15)
        self.assertEqual(self.claim().json()["awardedCoins"], 0)
        self.finish()
        self.assertEqual(self.coins(), 30)
        self.assertEqual(self.status()["pendingDates"], [])
        self.assertTrue(self.status()["claimed"])

    def test_incomplete_claim_rejected(self):
        self.submit("market")
        self.assertEqual(self.claim().status_code, 409)
        self.assertEqual(self.coins(), 5)

    def test_new_day_replay_counts_without_regular_reward(self):
        self.finish()
        self.claim()
        with patch("game.daily_challenges.challenge_day", return_value=self.day + timedelta(days=1)), patch("game.daily_views.challenge_day", return_value=self.day + timedelta(days=1)):
            self.assertEqual(self.status()["completedCount"], 0)
            self.assertEqual(self.status()["streak"], 1)
            self.finish()
            self.assertEqual(self.status()["streak"], 2)
            self.assertEqual(self.claim(self.day + timedelta(days=1)).json()["awardedCoins"], 15)
        self.assertEqual(ActivityCompletion.objects.filter(user=self.user).count(), 3)
        self.assertEqual(self.coins(), 45)

    def test_past_completed_day_can_still_be_claimed(self):
        previous = self.day - timedelta(days=2)
        DailyChallenge.objects.create(user=self.user, day=previous, market=True, library=True, garden=True)
        self.assertEqual(self.status()["streak"], 0)
        self.assertEqual(self.status()["pendingDates"], [previous.isoformat()])
        self.assertEqual(self.claim(previous).json()["awardedCoins"], 15)
        self.assertEqual(self.coins(), 15)

    def test_future_and_invalid_claim_rejected(self):
        self.assertEqual(self.claim(self.day + timedelta(days=1)).status_code, 400)
        for payload in ({}, {"date": "2026-02-30"}, {"date": self.day.isoformat(), "coins": 999}, {"date": True}):
            self.assertEqual(self.client.post(self.claim_url, payload, content_type="application/json").status_code, 400)
        self.assertEqual(self.client.post(self.claim_url, '{"date":"2026-01-01","date":"2026-01-02"}', content_type="application/json").status_code, 400)
        self.assertEqual(self.client.post(self.claim_url, "x", content_type="text/plain").status_code, 415)
        self.assertEqual(self.client.get(self.claim_url).status_code, 405)

    def test_account_isolation(self):
        self.finish()
        self.client.force_login(self.other)
        self.assertEqual(self.status()["completedCount"], 0)
        self.assertEqual(self.claim().status_code, 409)
        self.assertEqual(self.coins(), 0)

    def test_anonymous_and_staff_denied(self):
        self.client.logout()
        self.assertEqual(self.client.get(self.status_url).status_code, 401)
        self.assertEqual(self.claim().status_code, 401)
        self.user.is_staff = True
        self.user.save(update_fields=["is_staff"])
        self.client.force_login(self.user)
        self.assertEqual(self.client.get(self.status_url).status_code, 403)
        self.assertEqual(self.claim().status_code, 403)

    def test_claim_requires_csrf(self):
        self.finish()
        client = Client(enforce_csrf_checks=True)
        client.force_login(self.user)
        self.assertEqual(client.post(self.claim_url, {"date": self.day.isoformat()}, content_type="application/json").status_code, 403)
        client.get(reverse("csrf_token"))
        token = client.cookies["csrftoken"].value
        self.assertEqual(client.post(self.claim_url, {"date": self.day.isoformat()}, content_type="application/json", HTTP_X_CSRFTOKEN=token).status_code, 200)

    def test_bonus_integrates_with_building_spending_without_unlocking(self):
        self.finish()
        self.claim()
        url = reverse("upgrade_building", args=["market"])
        self.assertEqual(self.client.post(url, {"targetLevel": 1}, content_type="application/json").status_code, 409)
        for index in range(1, 10):
            self.assertTrue(self.submit("market", index=index).json()["correct"])
        before = self.coins()
        response = self.client.post(url, {"targetLevel": 1}, content_type="application/json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["coins"], before - 25)

    def test_export_and_delete_own_daily_records(self):
        self.finish()
        self.claim()
        DailyChallenge.objects.create(user=self.other, day=self.day, market=True)
        response = self.client.post(reverse("export_player_data"), {"password": "Daily-QA-test-93!"}, content_type="application/json")
        self.assertEqual(response.status_code, 200)
        records = response.json()["dailyChallenges"]
        self.assertEqual(len(records), 1)
        self.assertEqual(records[0]["bonus_coins"], 15)
        self.user.delete()
        self.assertEqual(DailyChallenge.objects.count(), 1)
        self.assertTrue(DailyChallenge.objects.filter(user=self.other).exists())

    def test_calendar_day_is_podgorica_local(self):
        moment = datetime(2026, 12, 3, 23, 1, tzinfo=utc_timezone.utc)
        with patch("django.utils.timezone.now", return_value=moment):
            self.assertEqual(challenge_day(), date(2026, 12, 4))


class ConcurrentDailyClaimTests(TransactionTestCase):
    def test_two_simultaneous_claims_credit_once(self):
        if connection.vendor != "postgresql":
            self.skipTest("PostgreSQL row locks required")
        user = get_user_model().objects.create_user(username="daily-race")
        day = challenge_day()
        DailyChallenge.objects.create(user=user, day=day, market=True, library=True, garden=True)
        clients = [Client(), Client()]
        for client in clients:
            client.force_login(user)
        barrier = Barrier(2, timeout=10)

        def claim(client):
            close_old_connections()
            try:
                barrier.wait()
                response = client.post(reverse("claim_daily_bonus"), {"date": day.isoformat()}, content_type="application/json")
                return response.status_code, response.json()["awardedCoins"]
            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(claim, clients))
        self.assertCountEqual(results, [(200, 15), (200, 0)])
        self.assertEqual(DailyChallenge.objects.get(user=user, day=day).bonus_coins, 15)
