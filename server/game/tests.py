
import json

from django.contrib.auth import get_user_model
from django.test import Client, TestCase
from django.urls import reverse

from .models import PlayerProfile

User = get_user_model()


class RegistrationTests(TestCase):
    def setUp(self):
        self.url = reverse("register_user")
        self.data = {
            "username": "testplayer",
            "password": "Adventure!2026#",
            "confirm_password": "Adventure!2026#",
        }

    def register(self, data):
        return self.client.post(
            self.url,
            data=json.dumps(data),
            content_type="application/json",
        )

    def test_successful_registration(self):
        response = self.register(self.data)

        self.assertEqual(response.status_code, 201)
        self.assertTrue(
            User.objects.filter(username="testplayer").exists()
        )

    def test_player_profile_created(self):
        self.register(self.data)

        user = User.objects.get(username="testplayer")

        self.assertTrue(
            PlayerProfile.objects.filter(user=user).exists()
        )

    def test_password_is_hashed(self):
        self.register(self.data)

        user = User.objects.get(username="testplayer")

        self.assertNotEqual(user.password, self.data["password"])
        self.assertTrue(user.check_password(self.data["password"]))

    def test_duplicate_username(self):
        self.register(self.data)

        response = self.register(self.data)

        self.assertEqual(response.status_code, 400)
        self.assertIn("username", response.json()["errors"])

    def test_missing_username(self):
        self.data["username"] = ""

        response = self.register(self.data)

        self.assertEqual(response.status_code, 400)
        self.assertIn("username", response.json()["errors"])

    def test_invalid_username(self):
        self.data["username"] = "invalid username"

        response = self.register(self.data)

        self.assertEqual(response.status_code, 400)
        self.assertIn("username", response.json()["errors"])

    def test_weak_password(self):
        self.data["password"] = "123"
        self.data["confirm_password"] = "123"

        response = self.register(self.data)

        self.assertEqual(response.status_code, 400)
        self.assertIn("password", response.json()["errors"])

    def test_password_mismatch(self):
        self.data["confirm_password"] = "DifferentPassword"

        response = self.register(self.data)

        self.assertEqual(response.status_code, 400)
        self.assertIn("confirm_password", response.json()["errors"])

    def test_invalid_json(self):
        response = self.client.post(
            self.url,
            data="invalid json",
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 400)

    def test_get_method_not_allowed(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 405)

    def test_registration_without_csrf_token(self):
        client = Client(enforce_csrf_checks=True)

        response = client.post(
            self.url,
            data=json.dumps(self.data),
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 403)

    def test_registration_with_csrf_token(self):
        client = Client(enforce_csrf_checks=True)

        client.get(reverse("csrf_token"))

        token = client.cookies["csrftoken"].value

        response = client.post(
            self.url,
            data=json.dumps(self.data),
            content_type="application/json",
            HTTP_X_CSRFTOKEN=token,
        )

        self.assertEqual(response.status_code, 201)

    def test_registered_user_has_no_admin_privileges(self):
        self.register(self.data)

        user = User.objects.get(username="testplayer")

        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)


class AuthenticationTests(TestCase):
    def setUp(self):
        self.password = "Adventure!2026#"

        self.user = User.objects.create_user(
            username="testplayer",
            password=self.password,
        )

        self.profile = PlayerProfile.objects.create(
            user=self.user,
        )

        self.login_url = reverse("login_user")
        self.logout_url = reverse("logout_user")
        self.me_url = reverse("current_user")
        self.profile_url = reverse("player_profile")

    def login(self, username="testplayer", password=None):
        return self.client.post(
            self.login_url,
            data=json.dumps({
                "username": username,
                "password": self.password if password is None else password,
            }),
            content_type="application/json",
        )

    def test_successful_login(self):
        response = self.login()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["user"]["id"], self.user.id)

    def test_login_creates_session(self):
        self.login()

        self.assertEqual(
            self.client.session["_auth_user_id"],
            str(self.user.id),
        )

    def test_invalid_password(self):
        response = self.login(password="WrongPassword")

        self.assertEqual(response.status_code, 401)

    def test_nonexistent_user(self):
        response = self.login(username="unknownplayer")

        self.assertEqual(response.status_code, 401)

    def test_missing_username(self):
        response = self.login(username="")

        self.assertEqual(response.status_code, 400)

    def test_missing_password(self):
        response = self.login(password="")

        self.assertEqual(response.status_code, 400)

    def test_invalid_login_json(self):
        response = self.client.post(
            self.login_url,
            data="invalid json",
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 400)

    def test_login_get_not_allowed(self):
        response = self.client.get(self.login_url)

        self.assertEqual(response.status_code, 405)

    def test_current_user_authenticated(self):
        self.login()

        response = self.client.get(self.me_url)

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["authenticated"])
        self.assertEqual(
            response.json()["user"]["username"],
            self.user.username,
        )

    def test_current_user_guest(self):
        response = self.client.get(self.me_url)

        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.json()["authenticated"])
        self.assertIsNone(response.json()["user"])

    def test_successful_logout(self):
        self.login()

        response = self.client.post(self.logout_url)

        self.assertEqual(response.status_code, 200)

    def test_logout_destroys_session(self):
        self.login()
        self.client.post(self.logout_url)

        self.assertNotIn("_auth_user_id", self.client.session)

    def test_current_user_after_logout(self):
        self.login()
        self.client.post(self.logout_url)

        response = self.client.get(self.me_url)

        self.assertFalse(response.json()["authenticated"])
        self.assertIsNone(response.json()["user"])

    def test_logout_get_not_allowed(self):
        response = self.client.get(self.logout_url)

        self.assertEqual(response.status_code, 405)

    def test_authenticated_player_profile(self):
        self.login()

        response = self.client.get(self.profile_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["id"], self.profile.id)
        self.assertEqual(
            response.json()["username"],
            self.user.username,
        )

    def test_guest_cannot_access_profile(self):
        response = self.client.get(self.profile_url)

        self.assertEqual(response.status_code, 401)

    def test_user_without_profile(self):
        user = User.objects.create_user(
            username="noprofile",
            password=self.password,
        )

        self.client.force_login(user)

        response = self.client.get(self.profile_url)

        self.assertEqual(response.status_code, 404)

    def test_player_can_only_access_own_profile(self):
        other_user = User.objects.create_user(
            username="otherplayer",
            password=self.password,
        )

        other_profile = PlayerProfile.objects.create(
            user=other_user,
        )

        self.login()

        response = self.client.get(
            self.profile_url,
            {"user_id": other_user.id},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["id"], self.profile.id)
        self.assertNotEqual(response.json()["id"], other_profile.id)

    def test_login_without_csrf_token(self):
        client = Client(enforce_csrf_checks=True)

        response = client.post(
            self.login_url,
            data=json.dumps({
                "username": self.user.username,
                "password": self.password,
            }),
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 403)

    def test_login_with_csrf_token(self):
        client = Client(enforce_csrf_checks=True)

        client.get(reverse("csrf_token"))

        token = client.cookies["csrftoken"].value

        response = client.post(
            self.login_url,
            data=json.dumps({
                "username": self.user.username,
                "password": self.password,
            }),
            content_type="application/json",
            HTTP_X_CSRFTOKEN=token,
        )

        self.assertEqual(response.status_code, 200)

    def test_logout_without_csrf_token(self):
        client = Client(enforce_csrf_checks=True)
        client.force_login(self.user)

        response = client.post(self.logout_url)

        self.assertEqual(response.status_code, 403)
        self.assertIn("_auth_user_id", client.session)

    def test_logout_with_csrf_token(self):
        client = Client(enforce_csrf_checks=True)
        client.force_login(self.user)

        client.get(reverse("csrf_token"))

        token = client.cookies["csrftoken"].value

        response = client.post(
            self.logout_url,
            HTTP_X_CSRFTOKEN=token,
        )

        self.assertEqual(response.status_code, 200)
        self.assertNotIn("_auth_user_id", client.session)
