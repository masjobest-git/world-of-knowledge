from datetime import timedelta
from io import StringIO
from uuid import uuid4

from django.contrib.auth import get_user_model
from django.core.management import call_command, CommandError
from django.db import IntegrityError, transaction
from django.test import TestCase, override_settings
from django.urls import reverse

from .activity_rules import ACTIVITY_CATALOGS, expected_result
from .daily_challenges import challenge_day
from .models import (
    ActivityAnswerAttempt,
    ActivityCompletion,
    DailyChallenge,
    GuardianLink,
    LearningDay,
    PlayerProfile,
    TopicLearningDay,
)


@override_settings(PARENT_DASHBOARD_ENABLED=True)
class ParentDashboardTests(TestCase):
    def setUp(self):
        User = get_user_model()
        self.password = "QaOnly-" + uuid4().hex + "!"
        self.guardian = User.objects.create_user(username="guardian", password=self.password)
        self.child = User.objects.create_user(username="child", password=self.password)
        self.other = User.objects.create_user(username="other", password=self.password)
        PlayerProfile.objects.create(user=self.guardian, account_role="guardian")
        self.link = GuardianLink.objects.create(guardian=self.guardian, child=self.child)
        self.client.force_login(self.guardian)
        self.children_url = reverse("parent_children")
        self.report_url = reverse("parent_progress", args=[self.child.pk])

    def submit(self, area="market", index=0, answer=None):
        quest, activity = list(ACTIVITY_CATALOGS[area].items())[index]
        return self.client.post(reverse(f"complete_{area}_quest", args=[quest]),
                                {"answer": expected_result(activity) if answer is None else answer}, content_type="application/json")

    def report(self):
        self.client.force_login(self.guardian)
        response = self.client.get(self.report_url)
        self.assertEqual(response.status_code, 200)
        return response.json()

    def test_list_only_linked_children(self):
        response = self.client.get(self.children_url)
        self.assertEqual(response.json(), {"children": [{"id": self.child.pk, "username": self.child.username}]})
        self.assertIn("no-store", response["Cache-Control"])

    def test_anonymous_denied(self):
        self.client.logout()
        self.assertEqual(self.client.get(self.children_url).status_code, 401)
        self.assertEqual(self.client.get(self.report_url).status_code, 401)

    @override_settings(PARENT_DASHBOARD_ENABLED=False)
    def test_disabled_parent_dashboard_still_records_learning_data(self):
        self.assertEqual(self.client.get(self.report_url).status_code, 403)
        self.client.force_login(self.child)
        self.assertTrue(self.submit().json()["correct"])
        self.assertEqual(LearningDay.objects.get(user=self.child).correct, 1)
        self.assertEqual(TopicLearningDay.objects.get(user=self.child).topic, "counting")

    def test_unrelated_and_self_denied(self):
        self.assertEqual(self.client.get(reverse("parent_progress", args=[self.other.pk])).status_code, 404)
        self.assertEqual(self.client.get(reverse("parent_progress", args=[self.guardian.pk])).status_code, 404)
        PlayerProfile.objects.create(user=self.other, account_role="guardian")
        self.client.force_login(self.other)
        self.assertEqual(self.client.get(self.children_url).json(), {"children": []})
        self.assertEqual(self.client.get(self.report_url).status_code, 404)

    def test_staff_denied(self):
        self.guardian.is_staff = True
        self.guardian.save(update_fields=["is_staff"])
        self.assertEqual(self.client.get(self.report_url).status_code, 403)

    def test_inactive_child_denied(self):
        self.child.is_active = False
        self.child.save(update_fields=["is_active"])
        self.assertEqual(self.client.get(self.children_url).json(), {"children": []})
        self.assertEqual(self.client.get(self.report_url).status_code, 404)

    def test_read_only_and_query_rejected(self):
        self.assertEqual(self.client.post(self.report_url, {}).status_code, 405)
        self.assertEqual(self.client.get(self.report_url, {"userId": self.other.pk}).status_code, 400)
        self.assertFalse(ActivityCompletion.objects.exists())
        self.assertFalse(LearningDay.objects.exists())

    def test_empty_report_has_no_invented_accuracy(self):
        data = self.report()
        self.assertEqual((data["completed"], data["total"]), (0, 180))
        self.assertEqual((data["workshopsCompleted"], data["workshopsTotal"]), (0, 18))
        self.assertIsNone(data["answers"]["accuracy"])
        self.assertIsNone(data["answers"]["firstRecordedDay"])
        self.assertEqual(len(data["week"]), 7)

    def test_existing_progress_and_bonus_without_fake_answers(self):
        for quest in list(ACTIVITY_CATALOGS["market"])[:10]:
            ActivityCompletion.objects.create(user=self.child, area="market", quest_id=quest)
        ActivityCompletion.objects.create(user=self.other, area="market", quest_id="counting-1")
        ActivityCompletion.objects.create(user=self.child, area="market", quest_id="invalid-quest")
        DailyChallenge.objects.create(user=self.child, day=challenge_day() - timedelta(days=1), market=True, library=True, garden=True)
        data = self.report()
        self.assertEqual(data["completed"], 10)
        self.assertEqual(data["workshopsCompleted"], 1)
        self.assertEqual(data["dailyChallenges"]["completedDays"], 1)
        self.assertEqual(data["learningDays"], 2)
        self.assertIsNone(data["answers"]["accuracy"])
        self.assertEqual(data["week"][-1]["newCompletions"], 10)
        self.assertEqual(data["rewards"]["coinsEarned"], data["rewards"]["coins"] + data["rewards"]["coinsSpent"])

    def test_validated_attempts_and_replays_count_but_locked_and_invalid_do_not(self):
        self.client.force_login(self.child)
        self.assertFalse(self.submit(answer=0).json()["correct"])
        self.assertEqual(self.submit(index=1).status_code, 409)
        self.assertEqual(self.submit(answer=-1).status_code, 400)
        self.assertTrue(self.submit().json()["correct"])
        self.assertTrue(self.submit().json()["correct"])
        data = self.report()
        self.assertEqual(data["completed"], 1)
        self.assertEqual(data["answers"]["correct"], 2)
        self.assertEqual(data["answers"]["incorrect"], 1)
        self.assertEqual(data["answers"]["accuracy"], 66.7)
        self.assertEqual(data["week"][-1]["correct"], 2)
        counting = data["topics"]["market"][0]["answers"]
        self.assertEqual((counting["correct"], counting["incorrect"]), (2, 1))

    def test_repeated_wrong_answers_are_visible_to_linked_parent_and_recovery_is_recorded(self):
        self.client.force_login(self.child)
        for _ in range(3):
            response = self.submit(area="garden", answer=0)
            self.assertEqual(response.status_code, 200)
            self.assertFalse(response.json()["correct"])

        self.assertEqual(ActivityAnswerAttempt.objects.filter(user=self.child).count(), 3)

        self.client.force_login(self.guardian)
        data = self.report()
        support = data["learningSupport"]["items"]
        self.assertEqual(len(support), 1)
        self.assertEqual(support[0]["area"], "garden")
        self.assertEqual(support[0]["incorrectCount"], 3)
        self.assertEqual(support[0]["correctAnswer"], "Grabuljice")
        self.assertFalse(support[0]["recovered"])

        self.client.force_login(self.child)
        self.assertTrue(self.submit(area="garden", answer=2).json()["correct"])

        self.client.force_login(self.guardian)
        support = self.report()["learningSupport"]["items"]
        self.assertEqual(len(support), 1)
        self.assertTrue(support[0]["recovered"])
        self.assertIsNotNone(support[0]["recoveredAt"])

    def test_topic_mapping_records_answers_in_all_three_worlds(self):
        self.client.force_login(self.child)
        for area in ("market", "library", "garden"):
            response = self.submit(area=area)
            self.assertEqual(response.status_code, 200)
            self.assertTrue(response.json()["correct"])
        records = {
            (record.area, record.topic): record.correct
            for record in TopicLearningDay.objects.filter(user=self.child)
        }
        self.assertEqual(
            records,
            {
                ("market", "counting"): 1,
                ("library", "alphabet"): 1,
                ("garden", "plants"): 1,
            },
        )
        report = self.report()
        self.assertEqual(report["topics"]["market"][0]["answers"]["correct"], 1)
        self.assertEqual(report["topics"]["library"][0]["answers"]["correct"], 1)
        self.assertEqual(report["topics"]["garden"][0]["answers"]["correct"], 1)

    def test_unlinked_player_learning_is_tracked_for_future_adaptation(self):
        self.client.force_login(self.other)
        self.assertTrue(self.submit().json()["correct"])
        self.assertEqual(LearningDay.objects.get(user=self.other).correct, 1)
        self.assertEqual(TopicLearningDay.objects.get(user=self.other).topic, "counting")

    def test_revoke_prevents_parent_access_but_not_child_learning_tracking(self):
        call_command("manage_guardian_link", self.guardian.username, self.child.username, "--revoke", stdout=StringIO())
        self.assertEqual(self.client.get(self.report_url).status_code, 404)
        self.client.force_login(self.child)
        self.assertTrue(self.submit().json()["correct"])
        self.assertEqual(LearningDay.objects.get(user=self.child).correct, 1)
        self.assertEqual(TopicLearningDay.objects.get(user=self.child).topic, "counting")

    def test_operator_grant_idempotent_and_invalid_roles_rejected(self):
        for _ in range(2):
            call_command("manage_guardian_link", self.guardian.username, self.child.username, "--verified", stdout=StringIO())
        self.assertEqual(GuardianLink.objects.count(), 1)
        with self.assertRaises(CommandError):
            call_command("manage_guardian_link", self.child.username, self.other.username, "--verified", stdout=StringIO())
        with self.assertRaises(CommandError):
            call_command("manage_guardian_link", self.other.username, self.other.username, "--verified", stdout=StringIO())

    def test_constraint_disallows_self_link(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            GuardianLink.objects.create(guardian=self.other, child=self.other)

    def test_export_own_data_and_cascade(self):
        self.client.force_login(self.child)
        self.assertTrue(self.submit().json()["correct"])
        response = self.client.post(reverse("export_player_data"), {"password": self.password}, content_type="application/json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["learningDays"][0]["correct"], 1)
        self.assertEqual(response.json()["topicLearningDays"][0]["topic"], "counting")
        self.assertEqual(response.json()["guardianLinks"]["asChild"][0]["guardian_id"], self.guardian.pk)
        self.child.delete()
        self.assertFalse(GuardianLink.objects.exists())
        self.assertFalse(LearningDay.objects.exists())
        self.assertFalse(TopicLearningDay.objects.exists())
        self.assertTrue(get_user_model().objects.filter(pk=self.guardian.pk).exists())
