from datetime import timedelta
from io import StringIO
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.contrib.sessions.models import Session
from django.core.management import call_command, CommandError
from django.db import DatabaseError
from django.db.models.query import QuerySet
from django.test import TestCase, override_settings
from django.utils import timezone

from .models import AuthRateBucket, PlayerProfile


class PrivacyRetentionTests(TestCase):
    def setUp(self):
        self.now = timezone.now()
        self.expired_session = Session.objects.create(
            session_key="expired-session-qa", session_data="synthetic-expired", expire_date=self.now - timedelta(seconds=1)
        )
        self.active_session = Session.objects.create(
            session_key="active-session-qa", session_data="synthetic-active", expire_date=self.now + timedelta(days=1)
        )
        self.expired_counter = AuthRateBucket.objects.create(
            key="a" * 64, count=5, expires_at=self.now - timedelta(seconds=1)
        )
        self.active_counter = AuthRateBucket.objects.create(
            key="b" * 64, count=3, expires_at=self.now + timedelta(hours=1)
        )

    def cleanup(self, *args):
        output = StringIO()
        with patch("game.management.commands.cleanup_expired_privacy_data.timezone.now", return_value=self.now):
            call_command("cleanup_expired_privacy_data", *args, stdout=output)
        return output.getvalue()

    def test_preview_counts_without_deletion(self):
        self.assertIn("Preview: expired sessions=1, expired counters=1", self.cleanup())
        self.assertEqual(Session.objects.count(), 2)
        self.assertEqual(AuthRateBucket.objects.count(), 2)

    def test_apply_removes_expired_sessions(self):
        self.cleanup("--apply")
        self.assertFalse(Session.objects.filter(pk=self.expired_session.pk).exists())

    def test_apply_removes_expired_counters(self):
        self.cleanup("--apply")
        self.assertFalse(AuthRateBucket.objects.filter(pk=self.expired_counter.pk).exists())

    def test_active_records_unchanged(self):
        self.cleanup("--apply")
        self.active_session.refresh_from_db()
        self.active_counter.refresh_from_db()
        self.assertEqual(self.active_session.session_data, "synthetic-active")
        self.assertEqual(self.active_counter.count, 3)
        self.assertEqual(self.active_session.expire_date, self.now + timedelta(days=1))
        self.assertEqual(self.active_counter.expires_at, self.now + timedelta(hours=1))

    def test_expiration_boundary(self):
        Session.objects.filter(pk=self.active_session.pk).update(expire_date=self.now)
        AuthRateBucket.objects.filter(pk=self.active_counter.pk).update(expires_at=self.now)
        self.cleanup("--apply")
        self.assertFalse(Session.objects.exists())
        self.assertFalse(AuthRateBucket.objects.exists())

    def test_repeat_cleanup_is_idempotent(self):
        self.assertIn("Deleted: expired sessions=1, expired counters=1", self.cleanup("--apply"))
        self.assertIn("Deleted: expired sessions=0, expired counters=0", self.cleanup("--apply"))

    def test_output_contains_no_record_identifiers_or_payloads(self):
        output = self.cleanup() + self.cleanup("--apply")
        for value in (self.expired_session.pk, self.active_session.pk, self.expired_counter.pk,
                      self.active_counter.pk, self.expired_session.session_data, self.active_session.session_data):
            self.assertNotIn(value, output)

    def test_player_account_and_profile_are_preserved(self):
        user = get_user_model().objects.create_user(username="retention_test_player")
        profile = PlayerProfile.objects.create(user=user)
        self.cleanup("--apply")
        self.assertTrue(get_user_model().objects.filter(pk=user.pk).exists())
        self.assertTrue(PlayerProfile.objects.filter(pk=profile.pk).exists())

    def test_database_failure_rolls_back_both_deletions(self):
        original_delete = QuerySet.delete

        def failing_delete(queryset):
            if queryset.model is AuthRateBucket:
                raise DatabaseError("Synthetic cleanup failure")
            return original_delete(queryset)

        with patch.object(QuerySet, "delete", failing_delete):
            with self.assertRaises(DatabaseError):
                self.cleanup("--apply")
        self.assertTrue(Session.objects.filter(pk=self.expired_session.pk).exists())
        self.assertTrue(AuthRateBucket.objects.filter(pk=self.expired_counter.pk).exists())

    @override_settings(SESSION_ENGINE="django.contrib.sessions.backends.signed_cookies")
    def test_unsupported_session_backend_is_rejected(self):
        with self.assertRaises(CommandError):
            self.cleanup("--apply")
        self.assertEqual(Session.objects.count(), 2)
        self.assertEqual(AuthRateBucket.objects.count(), 2)
