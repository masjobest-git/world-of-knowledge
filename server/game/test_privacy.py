from uuid import uuid4

from django.conf import settings
from django.contrib.auth import get_user_model
from django.test import Client, TestCase
from django.urls import reverse

from .models import ActivityCompletion, AvatarSelection, PlayerProfile


class PrivacyExportTests(TestCase):
    def setUp(self):
        self.password = "QaOnly-" + uuid4().hex + "!"
        self.user = get_user_model().objects.create_user(username="privacy_player", password=self.password)
        self.other = get_user_model().objects.create_user(username="privacy_other", password=self.password)
        PlayerProfile.objects.create(user=self.user)
        PlayerProfile.objects.create(user=self.other)
        AvatarSelection.objects.create(user=self.user, avatar="girl", companion="cat")
        ActivityCompletion.objects.create(user=self.user, area="market", quest_id="counting-1")
        ActivityCompletion.objects.create(user=self.other, area="library", quest_id="alphabet-1")
        self.url = reverse("export_player_data")
        self.client.force_login(self.user)

    def export(self, password=None, client=None):
        return (client or self.client).post(self.url, {"password": self.password if password is None else password}, content_type="application/json")

    def test_anonymous_denied(self):
        self.client.logout()
        self.assertEqual(self.export().status_code, 401)

    def test_get_not_allowed(self):
        self.assertEqual(self.client.get(self.url).status_code, 405)

    def test_wrong_password_denied(self):
        self.assertEqual(self.export("wrong").status_code, 403)

    def test_extra_identity_parameter_denied(self):
        response = self.client.post(self.url, {"password": self.password, "userId": self.other.pk}, content_type="application/json")
        self.assertEqual(response.status_code, 400)

    def test_duplicate_password_denied(self):
        response = self.client.post(self.url, '{"password":"a","password":"b"}', content_type="application/json")
        self.assertEqual(response.status_code, 400)

    def test_staff_denied(self):
        self.user.is_staff = True
        self.user.save(update_fields=["is_staff"])
        self.assertEqual(self.export().status_code, 403)

    def test_export_is_private_and_own_account_only(self):
        response = self.export()
        self.assertEqual(response.status_code, 200)
        self.assertIn("private", response["Cache-Control"])
        self.assertIn("no-store", response["Cache-Control"])
        self.assertIn("attachment", response["Content-Disposition"])
        data = response.json()
        self.assertEqual(data["account"]["id"], self.user.pk)
        self.assertEqual(data["avatarSelection"], {"avatar": "girl", "companion": "cat"})
        self.assertEqual([row["quest_id"] for row in data["activityCompletions"]], ["counting-1"])
        self.assertEqual(set(data["account"]), {"id", "username", "firstName", "lastName", "email", "dateJoined", "lastLogin"})
        self.assertNotContains(response, self.user.password)
        self.assertNotContains(response, self.other.username)
        self.assertNotContains(response, self.password)

    def test_csrf_required_and_valid_token_accepted(self):
        client = Client(enforce_csrf_checks=True)
        client.force_login(self.user)
        self.assertEqual(self.export(client=client).status_code, 403)
        client.get(reverse("csrf_token"))
        response = client.post(self.url, {"password": self.password}, content_type="application/json", HTTP_X_CSRFTOKEN=client.cookies[settings.CSRF_COOKIE_NAME].value)
        self.assertEqual(response.status_code, 200)

    def test_account_rate_limit(self):
        for _ in range(8):
            self.assertEqual(self.export("wrong").status_code, 403)
        response = self.export()
        self.assertEqual(response.status_code, 429)
        self.assertIn("Retry-After", response)
        self.client.force_login(self.other)
        self.assertEqual(self.export().status_code, 200)

    def test_export_does_not_change_progress(self):
        before = ActivityCompletion.objects.count()
        self.assertEqual(self.export().status_code, 200)
        self.assertEqual(ActivityCompletion.objects.count(), before)
        self.assertTrue(get_user_model().objects.filter(pk=self.user.pk).exists())
