from datetime import timedelta
from unittest.mock import patch
from uuid import uuid4

from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.sessions.models import Session
from django.db import DatabaseError
from django.test import Client, TestCase, override_settings
from django.urls import reverse
from django.utils import timezone

from .models import ActivityCompletion, Answer, AvatarSelection, BuildingUpgrade, Location, Mission, MissionAttempt, PlayerAnswer, PlayerProfile, PlayerReward, Question, Reward


@override_settings(PLAYER_ACCOUNT_DELETION_ENABLED=True)
class AccountDeletionTests(TestCase):
    def setUp(self):
        self.password = "QaOnly-" + uuid4().hex + "!"
        User = get_user_model()
        self.user = User.objects.create_user(username="delete_player", password=self.password)
        self.other = User.objects.create_user(username="keep_player", password=self.password)
        self.user_id = self.user.pk
        location = Location.objects.create(name="Privacy test location", unlock_order=1)
        mission = Mission.objects.create(location=location, title="Privacy test mission", passing_score=1, position=1)
        question = Question.objects.create(mission=mission, text="Question", position=1)
        answer = Answer.objects.create(question=question, text="Answer", is_correct=True)
        reward = Reward.objects.create(name="Privacy test reward", required_points=1)
        self.shared = [location, mission, question, answer, reward]
        self.records = {}
        for user in (self.user, self.other):
            attempt = MissionAttempt.objects.create(user=user, mission=mission)
            self.records[user.pk] = [
                PlayerProfile.objects.create(user=user),
                AvatarSelection.objects.create(user=user, avatar="boy", companion="cat"),
                ActivityCompletion.objects.create(user=user, area="market", quest_id="counting-1"),
                BuildingUpgrade.objects.create(user=user, building="market", level=1, cost=1),
                PlayerReward.objects.create(user=user, reward=reward),
                attempt,
                PlayerAnswer.objects.create(attempt=attempt, question=question, answer=answer),
            ]
        self.client.force_login(self.user)
        self.url = reverse("delete_player_account")

    def delete(self, client=None, **changes):
        data = {"password": self.password, "confirmation": "DELETE", **changes}
        return (client or self.client).post(self.url, data, content_type="application/json")

    def assert_preserved(self):
        self.assertTrue(get_user_model().objects.filter(pk=self.user_id).exists())
        for record in self.records[self.user_id]:
            self.assertTrue(type(record).objects.filter(pk=record.pk).exists())

    @override_settings(PLAYER_ACCOUNT_DELETION_ENABLED=False)
    def test_disabled_by_default_configuration(self):
        self.assertEqual(self.delete().status_code, 403)
        self.assert_preserved()

    def test_anonymous_denied(self):
        self.client.logout()
        self.assertEqual(self.delete().status_code, 401)
        self.assert_preserved()

    def test_get_not_allowed(self):
        self.assertEqual(self.client.get(self.url).status_code, 405)
        self.assert_preserved()

    def test_wrong_password_denied(self):
        self.assertEqual(self.delete(password="wrong").status_code, 403)
        self.assert_preserved()

    def test_invalid_password_type_denied(self):
        self.assertEqual(self.delete(password=[]).status_code, 400)
        self.assert_preserved()

    def test_explicit_confirmation_required(self):
        self.assertEqual(self.delete(confirmation="delete").status_code, 400)
        self.assertEqual(self.client.post(self.url, {"password": self.password}, content_type="application/json").status_code, 400)
        self.assert_preserved()

    def test_caller_cannot_select_another_account(self):
        self.assertEqual(self.delete(userId=self.other.pk).status_code, 400)
        self.assert_preserved()
        self.assertTrue(get_user_model().objects.filter(pk=self.other.pk).exists())

    def test_duplicate_fields_denied(self):
        response = self.client.post(self.url, '{"password":"a","password":"b","confirmation":"DELETE"}', content_type="application/json")
        self.assertEqual(response.status_code, 400)
        self.assert_preserved()

    def test_staff_and_superuser_denied(self):
        self.user.is_staff = True
        self.user.save(update_fields=["is_staff"])
        self.assertEqual(self.delete().status_code, 403)
        self.user.is_staff = False
        self.user.is_superuser = True
        self.user.save(update_fields=["is_staff", "is_superuser"])
        self.assertEqual(self.delete().status_code, 403)
        self.assert_preserved()

    def test_success_cascades_only_own_records(self):
        response = self.delete()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"deleted": True})
        self.assertIn("no-store", response["Cache-Control"])
        self.assertIn("private", response["Cache-Control"])
        self.assertFalse(get_user_model().objects.filter(pk=self.user_id).exists())
        self.assertTrue(get_user_model().objects.filter(pk=self.other.pk).exists())
        for record in self.records[self.user_id]:
            self.assertFalse(type(record).objects.filter(pk=record.pk).exists())
        for record in self.records[self.other.pk] + self.shared:
            self.assertTrue(type(record).objects.filter(pk=record.pk).exists())
        self.assertFalse(self.client.get(reverse("current_user")).json()["authenticated"])
        self.assertEqual(self.delete().status_code, 401)

    def test_all_existing_player_sessions_revoked(self):
        second = Client()
        second.force_login(self.user)
        expired = Client()
        expired.force_login(self.user)
        other_browser = Client()
        other_browser.force_login(self.other)
        keys = [browser.cookies[settings.SESSION_COOKIE_NAME].value for browser in (self.client, second, expired)]
        Session.objects.filter(pk=keys[-1]).update(expire_date=timezone.now() - timedelta(days=1))
        other_key = other_browser.cookies[settings.SESSION_COOKIE_NAME].value
        self.assertEqual(self.delete().status_code, 200)
        self.assertFalse(Session.objects.filter(pk__in=keys).exists())
        self.assertTrue(Session.objects.filter(pk=other_key).exists())
        self.assertFalse(second.get(reverse("current_user")).json()["authenticated"])
        self.assertTrue(other_browser.get(reverse("current_user")).json()["authenticated"])

    def test_csrf_required(self):
        client = Client(enforce_csrf_checks=True)
        client.force_login(self.user)
        self.assertEqual(self.delete(client=client).status_code, 403)
        self.assert_preserved()
        client.get(reverse("csrf_token"))
        response = client.post(self.url, {"password": self.password, "confirmation": "DELETE"}, content_type="application/json", HTTP_X_CSRFTOKEN=client.cookies[settings.CSRF_COOKIE_NAME].value)
        self.assertEqual(response.status_code, 200)

    def test_account_rate_limit(self):
        for _ in range(5):
            self.assertEqual(self.delete(password="wrong").status_code, 403)
        response = self.delete()
        self.assertEqual(response.status_code, 429)
        self.assertIn("Retry-After", response)
        self.assert_preserved()
        self.client.force_login(self.other)
        self.assertEqual(self.delete().status_code, 200)
        self.assert_preserved()

    def test_database_failure_rolls_back_cascade(self):
        session_key = self.client.cookies[settings.SESSION_COOKIE_NAME].value
        with patch("game.account_deletion.revoke_player_sessions", side_effect=DatabaseError("synthetic failure")):
            self.assertEqual(self.delete().status_code, 503)
        self.assert_preserved()
        self.assertTrue(Session.objects.filter(pk=session_key).exists())
        self.assertTrue(self.client.get(reverse("current_user")).json()["authenticated"])
