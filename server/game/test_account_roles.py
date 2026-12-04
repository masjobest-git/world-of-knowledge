from importlib import import_module
from types import SimpleNamespace

from django.apps import apps
from django.db import connection
from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from django.urls import reverse

from .models import GuardianLink, PlayerProfile


@override_settings(PARENT_DASHBOARD_ENABLED=True)
class AccountRoleTests(TestCase):
    def setUp(self):
        self.password = "AccountRole-QA-82!safe"
        self.parent = get_user_model().objects.create_user(username="role-parent", password=self.password)
        self.child = get_user_model().objects.create_user(username="role-child", password=self.password)
        PlayerProfile.objects.create(user=self.parent, account_role="guardian")
        PlayerProfile.objects.create(user=self.child)

    def test_register_guardian_and_login_persist_role(self):
        data = {"username": "new-guardian", "password": self.password, "confirm_password": self.password, "role": "guardian"}
        response = self.client.post(reverse("register_user"), data, content_type="application/json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["user"]["role"], "guardian")
        response = self.client.post(reverse("login_user"), {"username": data["username"], "password": self.password}, content_type="application/json")
        self.assertEqual(response.json()["user"]["role"], "guardian")
        self.assertEqual(self.client.get(reverse("current_user")).json()["user"]["role"], "guardian")
        self.assertEqual(self.client.get(reverse("parent_children")).json(), {"children": []})

    def test_invalid_role_cannot_register_admin(self):
        response = self.client.post(reverse("register_user"), {"username": "bad-role", "password": self.password, "confirm_password": self.password, "role": "staff"}, content_type="application/json")
        self.assertEqual(response.status_code, 400)
        self.assertFalse(get_user_model().objects.filter(username="bad-role").exists())

    def test_guardian_cannot_use_game_apis(self):
        self.client.force_login(self.parent)
        for name in ("player_profile", "player_rewards", "market_progress", "library_progress", "garden_progress", "daily_challenges", "avatar_selection", "get_locations"):
            self.assertEqual(self.client.get(reverse(name)).status_code, 403, name)
        for name, args in (("complete_market_quest", ["counting-1"]), ("upgrade_building", ["market"]), ("claim_daily_bonus", []), ("family_create_code", [])):
            self.assertEqual(self.client.post(reverse(name, args=args), {}, content_type="application/json").status_code, 403, name)

    def test_child_cannot_read_guardian_reports_or_redeem(self):
        self.client.force_login(self.child)
        self.assertEqual(self.client.get(reverse("parent_children")).status_code, 403)
        self.assertEqual(self.client.get(reverse("parent_progress", args=[self.child.pk])).status_code, 403)
        self.assertEqual(self.client.post(reverse("family_redeem_code"), {}, content_type="application/json").status_code, 403)
        self.assertEqual(self.client.get(reverse("family_overview")).status_code, 200)
        self.assertEqual(self.client.get(reverse("market_progress")).status_code, 200)

    def test_role_is_not_permission_and_survives_revocation(self):
        self.client.force_login(self.parent)
        url = reverse("parent_progress", args=[self.child.pk])
        self.assertEqual(self.client.get(url).status_code, 404)
        link = GuardianLink.objects.create(guardian=self.parent, child=self.child)
        self.assertEqual(self.client.get(url).status_code, 200)
        link.delete()
        self.assertEqual(self.client.get(url).status_code, 404)
        self.assertEqual(self.client.get(reverse("current_user")).json()["user"]["role"], "guardian")

    def test_staff_role_cannot_play_or_read_reports(self):
        staff = get_user_model().objects.create_superuser(username="role-admin", password=self.password)
        self.client.force_login(staff)
        self.assertEqual(self.client.get(reverse("current_user")).json()["user"]["role"], "staff")
        self.assertEqual(self.client.get(reverse("market_progress")).status_code, 403)
        self.assertEqual(self.client.get(reverse("parent_children")).status_code, 403)

    def test_existing_link_migration_preserves_history_and_roles(self):
        PlayerProfile.objects.filter(user=self.parent).update(account_role="player")
        link = GuardianLink.objects.create(guardian=self.parent, child=self.child)
        migration = import_module("game.migrations.0009_playerprofile_account_role")
        migration.assign_existing_roles(apps, SimpleNamespace(connection=connection))
        self.assertTrue(GuardianLink.objects.filter(pk=link.pk).exists())
        self.assertEqual(PlayerProfile.objects.get(user=self.parent).account_role, "guardian")
        self.assertEqual(PlayerProfile.objects.get(user=self.child).account_role, "player")

    def test_migration_refuses_conflicting_legacy_roles(self):
        GuardianLink.objects.create(guardian=self.parent, child=self.child)
        GuardianLink.objects.create(guardian=self.child, child=self.parent)
        migration = import_module("game.migrations.0009_playerprofile_account_role")
        with self.assertRaisesRegex(RuntimeError, "Conflicting existing family roles"):
            migration.assign_existing_roles(apps, SimpleNamespace(connection=connection))
