from uuid import uuid4

from django.contrib.auth import get_user_model
from django.test import RequestFactory, TestCase
from django.urls import reverse

from .activity_views import complete_activity
from .avatar_views import avatar_selection
from .building_views import upgrade_building
from .models import ActivityCompletion, AvatarSelection, BuildingUpgrade
from .privacy_views import export_player_data
from .reward_views import player_rewards


class StalePlayerRequestTests(TestCase):
    def setUp(self):
        self.password = "QaOnly-" + uuid4().hex + "!"
        self.user = get_user_model().objects.create_user(username="stale_player", password=self.password)
        self.other = get_user_model().objects.create_user(username="other_player", password=self.password)
        self.factory = RequestFactory()
        self.user_id = self.user.pk
        ActivityCompletion.objects.create(user=self.other, area="market", quest_id="counting-1")

    def check_stale_request(self, view, route, data=None, inactive=False, **kwargs):
        users = get_user_model().objects
        if inactive:
            users.filter(pk=self.user_id).update(is_active=False)
        else:
            users.get(pk=self.user_id).delete()
        request = self.factory.get(route) if data is None else self.factory.post(route, data, content_type="application/json")
        request.user = self.user
        request._dont_enforce_csrf_checks = True
        response = view(request, **kwargs)
        self.assertEqual(response.status_code, 401)
        self.assertIn("no-store", response["Cache-Control"])
        self.assertEqual(users.filter(pk=self.user_id).exists(), inactive)
        self.assertFalse(ActivityCompletion.objects.filter(user_id=self.user_id).exists())
        self.assertFalse(BuildingUpgrade.objects.filter(user_id=self.user_id).exists())
        self.assertFalse(AvatarSelection.objects.filter(user_id=self.user_id).exists())
        self.assertEqual(ActivityCompletion.objects.filter(user=self.other).count(), 1)

    def test_deleted_player_cannot_complete_activity(self):
        self.check_stale_request(complete_activity, reverse("complete_market_quest", args=["counting-1"]), {"answer": 1}, quest_id="counting-1")

    def test_inactive_player_cannot_complete_activity(self):
        self.check_stale_request(complete_activity, reverse("complete_market_quest", args=["counting-1"]), {"answer": 1}, inactive=True, quest_id="counting-1")

    def test_deleted_player_cannot_upgrade(self):
        self.check_stale_request(upgrade_building, reverse("upgrade_building", args=["market"]), {"targetLevel": 1}, building="market")

    def test_inactive_player_cannot_upgrade(self):
        self.check_stale_request(upgrade_building, reverse("upgrade_building", args=["market"]), {"targetLevel": 1}, inactive=True, building="market")

    def test_deleted_player_cannot_read_rewards(self):
        self.check_stale_request(player_rewards, reverse("player_rewards"))

    def test_inactive_player_cannot_read_rewards(self):
        self.check_stale_request(player_rewards, reverse("player_rewards"), inactive=True)

    def test_deleted_player_cannot_save_avatar(self):
        self.check_stale_request(avatar_selection, reverse("avatar_selection"), {"avatar": "boy", "companion": "cat"})

    def test_inactive_player_cannot_save_avatar(self):
        self.check_stale_request(avatar_selection, reverse("avatar_selection"), {"avatar": "boy", "companion": "cat"}, inactive=True)

    def test_deleted_player_cannot_export(self):
        self.check_stale_request(export_player_data, reverse("export_player_data"), {"password": self.password})

    def test_inactive_player_cannot_export(self):
        self.check_stale_request(export_player_data, reverse("export_player_data"), {"password": self.password}, inactive=True)
