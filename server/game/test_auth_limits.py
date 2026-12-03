import json
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from threading import Barrier
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.db import connections
from django.test import TestCase, TransactionTestCase
from django.urls import reverse
from django.utils import timezone

from .auth_limits import bucket_key, reserve
from .models import AuthRateBucket


class AuthRateLimitTests(TestCase):
    def setUp(self):
        self.password = "RateTest!2026#"
        self.login_url = reverse("login_user")
        self.register_url = reverse("register_user")
        get_user_model().objects.create_user(username="rateplayer", password=self.password)

    def login(self, username="rateplayer", password="incorrect", ip="192.0.2.1", **headers):
        return self.client.post(self.login_url, json.dumps({"username": username, "password": password}), content_type="application/json", REMOTE_ADDR=ip, **headers)

    @patch("game.auth_limits.LOGIN_PAIR_LIMIT", 2)
    def test_pair_limit_blocks_before_authentication(self):
        self.assertEqual(self.login().status_code, 401)
        self.assertEqual(self.login().status_code, 401)
        with patch("game.views.authenticate") as authenticate:
            response = self.login(password=self.password)
            self.assertEqual(response.status_code, 429)
            authenticate.assert_not_called()
        self.assertTrue(1 <= int(response["Retry-After"]) <= 900)
        self.assertIn("no-store", response["Cache-Control"])

    @patch("game.auth_limits.LOGIN_PAIR_LIMIT", 1)
    def test_shared_network_other_account_can_login(self):
        get_user_model().objects.create_user(username="otherstudent", password=self.password)
        self.assertEqual(self.login().status_code, 401)
        self.assertEqual(self.login().status_code, 429)
        self.assertEqual(self.login("otherstudent", self.password).status_code, 200)

    @patch("game.auth_limits.LOGIN_PAIR_LIMIT", 1)
    def test_untrusted_forwarded_header_cannot_change_bucket(self):
        self.assertEqual(self.login(HTTP_X_FORWARDED_FOR="198.51.100.1").status_code, 401)
        self.assertEqual(self.login(HTTP_X_FORWARDED_FOR="198.51.100.2").status_code, 429)

    @patch("game.auth_limits.LOGIN_IDENTITY_LIMIT", 2)
    def test_account_limit_across_networks_and_case(self):
        self.assertEqual(self.login(ip="192.0.2.1").status_code, 401)
        self.assertEqual(self.login("RATEPLAYER", ip="192.0.2.2").status_code, 401)
        self.assertEqual(self.login(ip="192.0.2.3").status_code, 429)

    @patch("game.auth_limits.LOGIN_NETWORK_LIMIT", 2)
    def test_network_limit_counts_invalid_requests(self):
        for _ in range(2):
            self.assertEqual(self.client.post(self.login_url, "{", content_type="application/json", REMOTE_ADDR="192.0.2.1").status_code, 400)
        self.assertEqual(self.login("otherstudent").status_code, 429)

    @patch("game.auth_limits.REGISTER_NETWORK_LIMIT", 2)
    def test_registration_limit_is_separate(self):
        for _ in range(2):
            self.assertEqual(self.client.post(self.register_url, "{}", content_type="application/json", REMOTE_ADDR="192.0.2.1").status_code, 400)
        response = self.client.post(self.register_url, json.dumps({"username": "newstudent", "password": self.password, "confirm_password": self.password}), content_type="application/json", REMOTE_ADDR="192.0.2.1")
        self.assertEqual(response.status_code, 429)
        self.assertFalse(get_user_model().objects.filter(username="newstudent").exists())
        self.assertEqual(self.login(password=self.password).status_code, 200)

    @patch("game.auth_limits.LOGIN_PAIR_LIMIT", 1)
    def test_expiration_allows_login(self):
        self.assertEqual(self.login().status_code, 401)
        self.assertEqual(self.login().status_code, 429)
        AuthRateBucket.objects.update(expires_at=timezone.now() - timedelta(seconds=1))
        self.assertEqual(self.login(password=self.password).status_code, 200)

    @patch("game.auth_limits.LOGIN_PAIR_LIMIT", 1)
    def test_unknown_account_has_same_limit(self):
        self.assertEqual(self.login("unknownstudent").status_code, 401)
        self.assertEqual(self.login("unknownstudent").status_code, 429)

    def test_counter_keys_do_not_contain_credentials(self):
        self.login()
        keys = list(AuthRateBucket.objects.values_list("key", flat=True))
        self.assertEqual(len(keys), 3)
        for key in keys:
            self.assertRegex(key, r"^[a-f0-9]{64}$")

    def test_cleanup_keeps_active_counters(self):
        AuthRateBucket.objects.create(key=bucket_key("expired"), expires_at=timezone.now()-timedelta(seconds=1))
        AuthRateBucket.objects.create(key=bucket_key("active"), expires_at=timezone.now()+timedelta(seconds=900))
        call_command("clear_auth_rate_limits")
        self.assertEqual(list(AuthRateBucket.objects.values_list("key", flat=True)), [bucket_key("active")])

    def test_database_failure_does_not_bypass_limit(self):
        from django.db import OperationalError
        with patch("game.auth_limits.reserve", side_effect=OperationalError), patch("game.views.authenticate") as authenticate:
            response = self.login()
            self.assertEqual(response.status_code, 503)
            authenticate.assert_not_called()


class AuthRateConcurrencyTests(TransactionTestCase):
    def test_parallel_requests_do_not_exceed_limit(self):
        key = bucket_key("parallel")
        barrier = Barrier(8)

        def attempt():
            try:
                barrier.wait(timeout=15)
                return reserve(key, 3)
            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=8) as pool:
            results = list(pool.map(lambda _: attempt(), range(8)))
        self.assertEqual(results.count(None), 3)
        self.assertEqual(AuthRateBucket.objects.get(key=key).count, 3)
