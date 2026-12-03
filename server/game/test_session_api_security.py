from datetime import timedelta
from uuid import uuid4

from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.sessions.models import Session
from django.test import Client, TestCase
from django.urls import reverse
from django.utils import timezone

from .models import PlayerProfile


class SessionApiSecurityTests(TestCase):
    def setUp(self):
        self.password = "QaOnly-" + uuid4().hex + "!"
        self.user = get_user_model().objects.create_user(username="session_player", password=self.password)
        self.other = get_user_model().objects.create_user(username="session_other", password=self.password)
        PlayerProfile.objects.create(user=self.user)
        PlayerProfile.objects.create(user=self.other)

    def login(self, client, user=None):
        client.get(reverse("csrf_token"))
        return client.post(
            reverse("login_user"),
            {"username": (user or self.user).username, "password": self.password},
            content_type="application/json",
            HTTP_X_CSRFTOKEN=client.cookies[settings.CSRF_COOKIE_NAME].value,
        )

    def assert_private(self, response):
        self.assertIn("no-store", response["Cache-Control"])
        self.assertIn("private", response["Cache-Control"])

    def test_api_cache_headers_cover_errors(self):
        for url in (reverse("player_profile"), reverse("login_user"), "/api/not-found/"):
            with self.subTest(url=url):
                response = self.client.get(url)
                self.assertIn(response.status_code, (401, 405, 404))
                self.assert_private(response)

    def test_api_cache_headers_cover_public_catalog(self):
        response = self.client.get(reverse("library_activities"))
        self.assertEqual(response.status_code, 200)
        self.assert_private(response)

    def test_csrf_error_is_private_json(self):
        client = Client(enforce_csrf_checks=True)
        response = client.post(reverse("login_user"), {}, content_type="application/json")
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json(), {"error": "CSRF verification failed."})
        self.assert_private(response)

    def test_admin_keeps_html_csrf_error(self):
        response = Client(enforce_csrf_checks=True).post(reverse("admin:login"), {})
        self.assertEqual(response.status_code, 403)
        self.assertTrue(response["Content-Type"].startswith("text/html"))

    def test_foreign_origin_is_rejected(self):
        client = Client(enforce_csrf_checks=True)
        client.get(reverse("csrf_token"))
        response = client.post(reverse("login_user"), {}, content_type="application/json",
                               HTTP_X_CSRFTOKEN=client.cookies[settings.CSRF_COOKIE_NAME].value,
                               HTTP_ORIGIN="https://untrusted.example")
        self.assertEqual(response.status_code, 403)
        self.assert_private(response)

    def test_login_rotates_anonymous_session(self):
        client = Client(enforce_csrf_checks=True)
        session = client.session
        session["test_marker"] = True
        session.save()
        old = session.session_key
        self.assertEqual(self.login(client).status_code, 200)
        self.assertNotEqual(client.session.session_key, old)
        self.assertFalse(Session.objects.filter(session_key=old).exists())

    def test_logout_invalidates_replayed_session_cookie(self):
        client = Client(enforce_csrf_checks=True)
        self.assertEqual(self.login(client).status_code, 200)
        old = client.cookies[settings.SESSION_COOKIE_NAME].value
        response = client.post(reverse("logout_user"), HTTP_X_CSRFTOKEN=client.cookies[settings.CSRF_COOKIE_NAME].value)
        self.assertEqual(response.status_code, 200)
        replay = Client()
        replay.cookies[settings.SESSION_COOKIE_NAME] = old
        self.assertEqual(replay.get(reverse("player_profile")).status_code, 401)
        self.assertFalse(Session.objects.filter(session_key=old).exists())

    def test_switching_accounts_invalidates_previous_session(self):
        client = Client(enforce_csrf_checks=True)
        self.assertEqual(self.login(client).status_code, 200)
        old = client.cookies[settings.SESSION_COOKIE_NAME].value
        self.assertEqual(self.login(client, self.other).status_code, 200)
        self.assertEqual(client.get(reverse("current_user")).json()["user"]["id"], self.other.pk)
        self.assertNotEqual(client.cookies[settings.SESSION_COOKIE_NAME].value, old)
        replay = Client()
        replay.cookies[settings.SESSION_COOKIE_NAME] = old
        self.assertEqual(replay.get(reverse("player_profile")).status_code, 401)

    def test_expired_session_is_rejected(self):
        self.client.force_login(self.user)
        Session.objects.filter(session_key=self.client.session.session_key).update(expire_date=timezone.now() - timedelta(seconds=1))
        self.assertEqual(self.client.get(reverse("player_profile")).status_code, 401)

    def test_duplicate_auth_fields_are_rejected(self):
        for url in (reverse("login_user"), reverse("register_user")):
            response = self.client.post(url, '{"username":"one","username":"two","password":"example"}', content_type="application/json")
            self.assertEqual(response.status_code, 400)

    def test_duplicate_game_fields_are_rejected(self):
        self.client.force_login(self.user)
        cases = (
            (reverse("avatar_selection"), '{"avatar":"girl","avatar":"boy","companion":"cat"}'),
            (reverse("complete_market_quest", args=["counting-1"]), '{"answer":1,"answer":2}'),
            (reverse("upgrade_building", args=["market"]), '{"targetLevel":1,"targetLevel":2}'),
        )
        for url, body in cases:
            with self.subTest(url=url):
                self.assertEqual(self.client.post(url, body, content_type="application/json").status_code, 400)

    def test_nonstandard_json_constants_and_encoding_rejected(self):
        for body in (b'{"username":NaN}', b'{"username":Infinity}', '{"username":"player"}'.encode("utf-16")):
            with self.subTest(body=body):
                response = self.client.post(reverse("login_user"), body, content_type="application/json")
                self.assertEqual(response.status_code, 400)
