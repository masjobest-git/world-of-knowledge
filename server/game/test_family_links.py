from datetime import timedelta
from io import StringIO

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import Client, TestCase, override_settings
from django.urls import reverse
from django.utils import timezone

from .family_links import approve_family_request
from .models import FamilyInvitation, GuardianLink, PlayerProfile


@override_settings(PARENT_DASHBOARD_ENABLED=True)
class FamilyLinkTests(TestCase):
    def setUp(self):
        self.password = "Local-family-QA-only-!82"
        self.child, self.guardian, self.other = [get_user_model().objects.create_user(username=name, password=self.password) for name in ("family-child", "family-guardian", "family-other")]
        PlayerProfile.objects.create(user=self.guardian, account_role="guardian")

    def post(self, name, user, args=None, **data):
        self.client.force_login(user)
        return self.client.post(reverse(name, args=args), {"password": self.password, **data}, content_type="application/json")

    def code(self, child=None):
        response = self.post("family_create_code", child or self.child)
        self.assertEqual(response.status_code, 201)
        self.assertIn("no-store", response.headers["Cache-Control"])
        return response.json()["code"]

    def pending(self):
        response = self.post("family_redeem_code", self.guardian, code=self.code())
        self.assertEqual(response.status_code, 201)
        return FamilyInvitation.objects.get(guardian=self.guardian)

    def test_code_hash_rotation_and_single_use(self):
        first = self.code()
        second = self.code()
        self.assertNotEqual(first, second)
        self.assertEqual(FamilyInvitation.objects.count(), 1)
        self.assertNotEqual(FamilyInvitation.objects.get().code_digest, second)
        self.assertEqual(self.post("family_redeem_code", self.guardian, code=first).status_code, 400)
        self.assertEqual(self.post("family_redeem_code", self.guardian, code=second).status_code, 201)
        self.assertIsNone(FamilyInvitation.objects.get().code_digest)
        PlayerProfile.objects.create(user=self.other, account_role="guardian")
        self.assertEqual(self.post("family_redeem_code", self.other, code=second).status_code, 400)
        self.assertFalse(GuardianLink.objects.exists())

    def test_pending_does_not_grant_reports(self):
        row = self.pending()
        self.assertEqual(self.client.get(reverse("parent_children")).json(), {"children": []})
        self.assertEqual(self.client.get(reverse("parent_progress", args=[self.child.pk])).status_code, 404)
        self.assertEqual(self.client.get(reverse("family_overview")).json()["pending"][0]["id"], row.pk)
        self.assertTrue(approve_family_request(row.pk))
        self.assertFalse(FamilyInvitation.objects.exists())
        self.assertEqual(self.client.get(reverse("parent_progress", args=[self.child.pk])).status_code, 200)

    def test_multiple_children(self):
        self.assertTrue(approve_family_request(self.pending().pk))
        self.assertEqual(self.post("family_redeem_code", self.guardian, code=self.code(self.other)).status_code, 201)
        self.assertTrue(approve_family_request(FamilyInvitation.objects.get().pk))
        self.assertEqual(len(self.client.get(reverse("parent_children")).json()["children"]), 2)

    def test_two_guardians_for_same_child(self):
        PlayerProfile.objects.create(user=self.other, account_role="guardian")
        self.assertTrue(approve_family_request(self.pending().pk))
        self.assertEqual(self.post("family_redeem_code", self.other, code=self.code()).status_code, 201)
        self.assertTrue(approve_family_request(FamilyInvitation.objects.get().pk))
        self.client.force_login(self.child)
        self.assertEqual(len(self.client.get(reverse("family_overview")).json()["links"]), 2)

    def test_open_code_cancellation(self):
        code = self.code()
        row = self.client.get(reverse("family_overview")).json()["openCode"]
        self.assertNotIn("code", row)
        self.assertEqual(self.post("family_cancel_request", self.child, [row["id"]]).status_code, 200)
        self.assertEqual(self.post("family_redeem_code", self.guardian, code=code).status_code, 400)

    def test_self_and_incompatible_role_rejected(self):
        code = self.code()
        self.assertEqual(self.post("family_redeem_code", self.child, code=code).status_code, 403)
        self.assertEqual(self.post("family_redeem_code", self.guardian, code=code).status_code, 201)
        self.assertTrue(approve_family_request(FamilyInvitation.objects.get().pk))
        self.assertEqual(self.post("family_create_code", self.guardian).status_code, 403)
        self.assertEqual(self.post("family_redeem_code", self.child, code=self.code(self.other)).status_code, 403)

    def test_expired_code_and_request_rejected(self):
        code = self.code()
        FamilyInvitation.objects.update(expires_at=timezone.now())
        self.assertEqual(self.post("family_redeem_code", self.guardian, code=code).status_code, 400)
        row = self.pending()
        FamilyInvitation.objects.filter(pk=row.pk).update(expires_at=timezone.now())
        self.assertFalse(approve_family_request(row.pk))
        self.assertFalse(GuardianLink.objects.exists())

    def test_other_account_cannot_cancel_or_see_pending(self):
        row = self.pending()
        self.assertEqual(self.post("family_cancel_request", self.other, [row.pk]).status_code, 404)
        self.assertEqual(self.client.get(reverse("family_overview")).json()["pending"], [])
        self.assertEqual(self.post("family_cancel_request", self.child, [row.pk]).status_code, 200)
        self.assertFalse(approve_family_request(row.pk))

    def test_child_can_revoke_and_other_cannot(self):
        self.assertTrue(approve_family_request(self.pending().pk))
        link = GuardianLink.objects.get()
        self.assertEqual(self.post("family_revoke_link", self.other, [link.pk]).status_code, 404)
        with override_settings(PARENT_DASHBOARD_ENABLED=False):
            self.assertEqual(self.post("family_revoke_link", self.child, [link.pk]).status_code, 200)
        self.client.force_login(self.guardian)
        self.assertEqual(self.client.get(reverse("parent_progress", args=[self.child.pk])).status_code, 404)

    def test_password_and_csrf_required(self):
        self.assertEqual(self.post("family_create_code", self.child, password="invalid").status_code, 403)
        client = Client(enforce_csrf_checks=True)
        client.force_login(self.child)
        self.assertEqual(client.post(reverse("family_create_code"), {"password": self.password}, content_type="application/json").status_code, 403)
        self.assertFalse(FamilyInvitation.objects.exists())

    def test_disabled_and_anonymous_cannot_issue(self):
        self.assertEqual(self.client.get(reverse("family_overview")).status_code, 401)
        with override_settings(PARENT_DASHBOARD_ENABLED=False):
            self.assertEqual(self.post("family_create_code", self.child).status_code, 403)
            self.assertFalse(self.client.get(reverse("family_overview")).json()["enabled"])

    def test_admin_review_requires_superuser(self):
        row = self.pending()
        self.other.is_staff = True
        self.other.save(update_fields=["is_staff"])
        self.client.force_login(self.other)
        url = reverse("admin:game_familyinvitation_changelist")
        self.assertEqual(self.client.get(url).status_code, 403)
        admin = get_user_model().objects.create_superuser(username="family-reviewer", password=self.password)
        self.client.force_login(admin)
        response = self.client.post(url, {"action": "approve_verified", "_selected_action": [str(row.pk)], "index": "0"})
        self.assertEqual(response.status_code, 302)
        self.assertTrue(GuardianLink.objects.filter(guardian=self.guardian, child=self.child).exists())

    def test_revoked_or_inactive_account_cannot_be_approved(self):
        row = self.pending()
        self.child.is_active = False
        self.child.save(update_fields=["is_active"])
        self.assertFalse(approve_family_request(row.pk))
        self.assertFalse(GuardianLink.objects.exists())

    def test_export_cascade_and_cleanup(self):
        self.code()
        response = self.post("export_player_data", self.child)
        self.assertEqual(response.status_code, 200)
        self.assertNotIn("code_digest", str(response.json()))
        self.assertEqual(len(response.json()["familyRequests"]["asChild"]), 1)
        FamilyInvitation.objects.update(expires_at=timezone.now() - timedelta(seconds=1))
        call_command("cleanup_expired_privacy_data", stdout=StringIO())
        self.assertTrue(FamilyInvitation.objects.exists())
        call_command("cleanup_expired_privacy_data", "--apply", stdout=StringIO())
        self.assertFalse(FamilyInvitation.objects.exists())
        self.pending()
        self.child.delete()
        self.assertFalse(FamilyInvitation.objects.exists())
