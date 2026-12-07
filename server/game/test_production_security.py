import os
import secrets
import subprocess
import sys
from unittest.mock import patch

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import OperationalError
from django.test import Client, SimpleTestCase, TestCase, override_settings
from django.urls import reverse

from .models import AuthRateBucket


class ProductionSettingsTests(SimpleTestCase):
    def execute(self, code, **overrides):
        env = os.environ.copy()
        env.update(
            DJANGO_SETTINGS_MODULE="config.settings_production",
            DEBUG="False",
            SECRET_KEY=secrets.token_hex(32),
            ALLOWED_HOSTS="game.example.com",
            CSRF_TRUSTED_ORIGINS="",
            TRUST_PROXY_HTTPS="false",
            SECURE_HSTS_SECONDS="3600",
            DB_NAME="wok_config_only",
            DB_USER="wok_config_only",
            DB_PASSWORD=secrets.token_hex(16),
            DB_HOST="127.0.0.1",
            DB_PORT="5432",
            DB_SSLROOTCERT="",
        )
        env.update(overrides)
        return subprocess.run(
            [sys.executable, "-c", "import django; django.setup(); " + code],
            cwd=settings.BASE_DIR,
            env=env,
            text=True,
            capture_output=True,
            timeout=45,
        )

    def valid(self, code, **overrides):
        result = self.execute(code, **overrides)
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_deployment_checks(self):
        self.valid("from django.core.checks import run_checks; issues = run_checks(include_deployment_checks=True); print(issues); assert not [i for i in issues if i.id not in {'security.W005', 'security.W021'}]")

    def test_rejects_debug_weak_secret_and_invalid_hosts(self):
        for invalid in ({"DEBUG": "True"}, {"SECRET_KEY": "weak"}, {"ALLOWED_HOSTS": "*"}, {"ALLOWED_HOSTS": "localhost"}, {"ALLOWED_HOSTS": ""}, {"DB_PASSWORD": ""}):
            with self.subTest(invalid=tuple(invalid)):
                result = self.execute("pass", **invalid)
                self.assertNotEqual(result.returncode, 0)
                self.assertIn("ImproperlyConfigured", result.stderr)

    def test_rejects_unsafe_origins_and_invalid_proxy_flag(self):
        for invalid in ({"CSRF_TRUSTED_ORIGINS": "http://game.example.com"}, {"CSRF_TRUSTED_ORIGINS": "https://*.example.com"}, {"CSRF_TRUSTED_ORIGINS": "https://other.example.com"}, {"TRUST_PROXY_HTTPS": "yes"}, {"SECURE_HSTS_SECONDS": "0"}):
            with self.subTest(invalid=tuple(invalid)):
                result = self.execute("pass", **invalid)
                self.assertNotEqual(result.returncode, 0)
                self.assertIn("ImproperlyConfigured", result.stderr)

    def test_https_redirect_ignores_untrusted_forwarded_proto(self):
        self.valid("from django.test import Client; c=Client(HTTP_HOST='game.example.com'); r=c.get('/api/auth/csrf/', HTTP_X_FORWARDED_PROTO='https'); assert r.status_code == 301; assert r['Location'] == 'https://game.example.com/api/auth/csrf/'")

    def test_secure_headers_and_csrf_cookie(self):
        self.valid("from django.test import Client; r=Client(HTTP_HOST='game.example.com').get('/api/auth/csrf/', secure=True); assert r.status_code == 200; assert r['Strict-Transport-Security']=='max-age=3600'; assert r['X-Content-Type-Options']=='nosniff'; assert r['X-Frame-Options']=='DENY'; assert r.cookies['csrftoken']['secure']; assert not r.cookies['csrftoken']['httponly']; assert 'no-store' in r['Cache-Control']")

    def test_proxy_opt_in_and_remote_database_tls(self):
        self.valid("from django.conf import settings; from django.test import Client; assert settings.DATABASES['default']['OPTIONS']['sslmode']=='verify-full'; r=Client(HTTP_HOST='game.example.com').get('/api/auth/csrf/', HTTP_X_FORWARDED_PROTO='https'); assert r.status_code==200", TRUST_PROXY_HTTPS="true", DB_HOST="db.example.com")

    def test_production_does_not_trust_development_origins(self):
        self.valid("from django.conf import settings; assert settings.CSRF_TRUSTED_ORIGINS==[]; assert settings.SESSION_COOKIE_SECURE and settings.SESSION_COOKIE_HTTPONLY; assert not settings.DEBUG; assert settings.STATIC_ROOT == settings.BASE_DIR / 'dist' / 'staticfiles'")


ADMIN_MIDDLEWARE = list(settings.MIDDLEWARE)
if "game.admin_security.AdminLoginRateLimitMiddleware" not in ADMIN_MIDDLEWARE:
    ADMIN_MIDDLEWARE.insert(ADMIN_MIDDLEWARE.index("django.middleware.csrf.CsrfViewMiddleware") + 1, "game.admin_security.AdminLoginRateLimitMiddleware")


@override_settings(MIDDLEWARE=ADMIN_MIDDLEWARE)
class AdminRateLimitTests(TestCase):
    def setUp(self):
        self.url = reverse("admin:login")
        self.password = "TestOnly!2026#Admin"
        get_user_model().objects.create_superuser(username="qaadmin", password=self.password, email="")

    def attempt(self, username="qaadmin", password="wrong", **headers):
        return self.client.post(self.url, {"username": username, "password": password, "next": "/admin/"}, REMOTE_ADDR="192.0.2.1", **headers)

    @patch("game.admin_security.ADMIN_PAIR_LIMIT", 1)
    def test_admin_pair_limit_blocks_correct_password_after_failure(self):
        self.assertEqual(self.attempt().status_code, 200)
        response = self.attempt(password=self.password, HTTP_X_FORWARDED_FOR="198.51.100.2")
        self.assertEqual(response.status_code, 429)
        self.assertTrue(1 <= int(response["Retry-After"]) <= 900)
        self.assertIn("no-store", response["Cache-Control"])
        self.assertNotIn("_auth_user_id", self.client.session)

    @patch("game.admin_security.ADMIN_NETWORK_LIMIT", 1)
    def test_network_limit_applies_across_usernames(self):
        self.assertEqual(self.attempt().status_code, 200)
        self.assertEqual(self.attempt(username="otheradmin").status_code, 429)

    def test_admin_get_and_missing_csrf_do_not_consume_counters(self):
        client = Client(enforce_csrf_checks=True)
        self.assertEqual(client.get(self.url).status_code, 200)
        self.assertEqual(client.post(self.url, {"username": "qaadmin", "password": self.password}).status_code, 403)
        self.assertEqual(AuthRateBucket.objects.count(), 0)

    @override_settings(SESSION_COOKIE_SECURE=True)
    def test_valid_admin_login_and_secure_session_cookie(self):
        response = self.attempt(password=self.password, secure=True)
        self.assertEqual(response.status_code, 302)
        self.assertIn("_auth_user_id", self.client.session)
        self.assertTrue(response.cookies["sessionid"]["secure"])
        self.assertTrue(response.cookies["sessionid"]["httponly"])

    def test_database_failure_blocks_admin_login(self):
        with patch("game.auth_limits.reserve", side_effect=OperationalError):
            self.assertEqual(self.attempt(password=self.password).status_code, 503)
        self.assertNotIn("_auth_user_id", self.client.session)
