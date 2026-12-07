import json
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from django.urls import reverse

from .validators import MAX_PASSWORD_LENGTH


class AuthSecurityTests(TestCase):
    def setUp(self):
        self.login_url = reverse("login_user")
        self.register_url = reverse("register_user")
        self.credentials = {"username": "securityplayer", "password": "Adventure!2026#"}

    def post(self, url, data):
        return self.client.post(url, json.dumps(data), content_type="application/json")

    def registration(self):
        return {**self.credentials, "confirm_password": self.credentials["password"]}

    def test_non_json_requests_are_rejected(self):
        for url in (self.login_url, self.register_url):
            with self.subTest(url=url):
                response = self.client.post(url, "{}", content_type="text/plain")
                self.assertEqual(response.status_code, 415)

    def test_extra_fields_are_rejected(self):
        self.assertEqual(self.post(self.login_url, {**self.credentials, "is_staff": True}).status_code, 400)
        self.assertEqual(self.post(self.register_url, {**self.registration(), "is_superuser": True}).status_code, 400)
        self.assertFalse(get_user_model().objects.filter(username="securityplayer").exists())

    def test_oversized_body_is_rejected(self):
        for url in (self.login_url, self.register_url):
            with self.subTest(url=url):
                self.assertEqual(self.post(url, {"password": "x" * 65537}).status_code, 413)

    @override_settings(DATA_UPLOAD_MAX_MEMORY_SIZE=64)
    def test_django_body_limit_returns_json(self):
        for url in (self.login_url, self.register_url):
            with self.subTest(url=url):
                response = self.post(url, {"password": "x" * 100})
                self.assertEqual(response.status_code, 413)
                self.assertIn("error", response.json())

    def test_invalid_json_shapes(self):
        for url in (self.login_url, self.register_url):
            for data in ([], None, 42):
                with self.subTest(url=url, data=data):
                    self.assertEqual(self.post(url, data).status_code, 400)

    def test_deep_json_returns_bad_request(self):
        for url in (self.login_url, self.register_url):
            response = self.client.post(url, "[" * 3000 + "]" * 3000, content_type="application/json")
            self.assertEqual(response.status_code, 400)

    def test_invalid_unicode_is_rejected(self):
        for url in (self.login_url, self.register_url):
            response = self.post(url, {"username": "\ud800", "password": "secret"})
            self.assertEqual(response.status_code, 400)

    def test_registration_invalid_username_does_not_query_null(self):
        response = self.post(self.register_url, {**self.registration(), "username": "bad\u0000name"})
        self.assertEqual(response.status_code, 400)
        self.assertIn("username", response.json()["errors"])

    def test_login_invalid_username_is_not_authenticated(self):
        with patch("game.views.authenticate") as authenticate:
            response = self.post(self.login_url, {**self.credentials, "username": "bad\u0000name"})
            self.assertEqual(response.status_code, 401)
            authenticate.assert_not_called()

    def test_long_login_credentials_are_not_authenticated(self):
        with patch("game.views.authenticate") as authenticate:
            for data in ({**self.credentials, "username": "x" * 151}, {**self.credentials, "password": "x" * (MAX_PASSWORD_LENGTH + 1)}):
                self.assertEqual(self.post(self.login_url, data).status_code, 400)
            authenticate.assert_not_called()

    def test_long_registration_password_is_rejected(self):
        password = "x" * (MAX_PASSWORD_LENGTH + 1)
        response = self.post(self.register_url, {**self.registration(), "password": password, "confirm_password": password})
        self.assertEqual(response.status_code, 400)
        self.assertIn("password", response.json()["errors"])

    def test_auth_responses_are_not_cached(self):
        responses = [self.client.get(reverse("csrf_token")), self.client.get(reverse("current_user")), self.client.get(reverse("player_profile"))]
        responses.append(self.post(self.register_url, self.registration()))
        self.assertEqual(responses[-1].status_code, 201)
        responses.append(self.post(self.login_url, self.credentials))
        self.assertEqual(responses[-1].status_code, 200)
        responses.append(self.client.get(reverse("current_user")))
        responses.append(self.client.get(reverse("player_profile")))
        responses.append(self.client.post(reverse("logout_user")))
        for response in responses:
            self.assertIn("no-store", response["Cache-Control"])
            self.assertIn("private", response["Cache-Control"])
