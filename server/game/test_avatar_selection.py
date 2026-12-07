import json

from django.contrib.auth import get_user_model
from django.test import Client, TestCase
from django.urls import reverse

from .avatar_models import AvatarSelection


class AvatarSelectionTests(TestCase):
    def setUp(self):
        self.first = get_user_model().objects.create_user(username="avatar_first", password="test-password-123")
        self.second = get_user_model().objects.create_user(username="avatar_second", password="test-password-123")
        self.url = reverse("avatar_selection")

    def submit(self, data):
        return self.client.post(self.url, json.dumps(data), content_type="application/json")

    def test_guest_has_no_server_access(self):
        self.assertEqual(self.client.get(self.url).status_code, 401)
        self.assertEqual(self.submit({"avatar": "boy", "companion": "cat"}).status_code, 401)

    def test_all_combinations_and_persistence(self):
        self.client.force_login(self.first)
        self.assertIsNone(self.client.get(self.url).json()["selection"])
        for avatar in ("girl", "boy"):
            for companion in ("lynx", "cat"):
                data = {"avatar": avatar, "companion": companion}
                self.assertEqual(self.submit(data).json()["selection"], data)
                self.assertEqual(self.client.get(self.url).json()["selection"], data)
        self.assertEqual(AvatarSelection.objects.count(), 1)
        self.client.logout()
        self.client.force_login(self.first)
        self.assertEqual(self.client.get(self.url).json()["selection"], {"avatar": "boy", "companion": "cat"})

    def test_accounts_are_isolated(self):
        self.client.force_login(self.first)
        self.submit({"avatar": "boy", "companion": "cat"})
        self.client.force_login(self.second)
        self.assertIsNone(self.client.get(self.url).json()["selection"])
        self.assertEqual(self.submit({"avatar": "girl", "companion": "lynx"}).status_code, 200)
        self.assertEqual(AvatarSelection.objects.get(user=self.first).avatar, "boy")

    def test_invalid_fields_do_not_modify_selection(self):
        self.client.force_login(self.first)
        original = {"avatar": "girl", "companion": "lynx"}
        self.submit(original)
        for invalid in ({"avatar": "other", "companion": "cat"}, {"avatar": "boy", "companion": []}, {"avatar": "boy"}, {"avatar": "boy", "companion": "cat", "user_id": self.second.pk}, {"avatar": "boy", "companion": "cat", "coins": 999}):
            self.assertEqual(self.submit(invalid).status_code, 400)
        self.assertEqual(self.client.get(self.url).json()["selection"], original)

    def test_csrf_required(self):
        client = Client(enforce_csrf_checks=True)
        client.force_login(self.first)
        response = client.post(self.url, json.dumps({"avatar": "boy", "companion": "cat"}), content_type="application/json")
        self.assertEqual(response.status_code, 403)
