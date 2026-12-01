import json

from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.test import Client, TestCase
from django.urls import reverse

from .activity_rules import MARKET_ACTIVITIES
from .models import ActivityCompletion, BuildingUpgrade


class BuildingAPITests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(username="builder")
        self.other = get_user_model().objects.create_user(username="other-builder")
        self.client.force_login(self.user)

    def earn(self, count):
        for quest_id in list(MARKET_ACTIVITIES)[:count]:
            ActivityCompletion.objects.get_or_create(user=self.user, area="market", quest_id=quest_id)

    def upgrade(self, building="market", level=1, data=None, client=None):
        return (client or self.client).post(reverse("upgrade_building", args=[building]),
            json.dumps({"targetLevel": level} if data is None else data), content_type="application/json")

    def test_all_levels_and_persistence(self):
        self.earn(60)
        for level, balance in [(1, 275), (2, 225), (3, 125)]:
            response = self.upgrade(level=level)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json()["coins"], balance)
            self.assertEqual(response.json()["buildingLevels"]["market"], level)
            self.assertEqual(response.json()["stars"], 60)
        self.assertEqual(self.client.get(reverse("player_rewards")).json(), response.json())
        self.assertEqual(BuildingUpgrade.objects.count(), 3)

    def test_retry_does_not_spend_twice_or_advance(self):
        self.earn(60)
        first = self.upgrade().json()
        self.assertEqual(self.upgrade().json(), first)
        self.assertEqual(BuildingUpgrade.objects.count(), 1)

    def test_locked_and_skip(self):
        self.earn(9)
        self.assertEqual(self.upgrade().status_code, 409)
        self.earn(60)
        self.assertEqual(self.upgrade(level=2).status_code, 409)
        for building in ("library", "garden"):
            self.assertEqual(self.upgrade(building).status_code, 409)
        self.assertFalse(BuildingUpgrade.objects.exists())

    def test_authentication_and_isolation(self):
        self.earn(10)
        self.upgrade()
        self.client.force_login(self.other)
        self.assertEqual(self.upgrade().status_code, 409)
        self.assertEqual(self.client.get(reverse("player_rewards")).json()["buildingLevels"]["market"], 0)
        self.client.logout()
        self.assertEqual(self.upgrade().status_code, 401)

    def test_invalid_payload_and_method(self):
        self.earn(60)
        for payload in ({"targetLevel": True}, {"targetLevel": 4}, {"targetLevel": 1, "cost": 0}, {"targetLevel": 1, "user_id": self.other.pk}, []):
            self.assertEqual(self.upgrade(data=payload).status_code, 400)
        self.assertEqual(self.upgrade("unknown").status_code, 404)
        self.assertEqual(self.client.get(reverse("upgrade_building", args=["market"])).status_code, 405)
        self.assertFalse(BuildingUpgrade.objects.exists())

    def test_csrf_required(self):
        self.earn(10)
        client = Client(enforce_csrf_checks=True)
        client.force_login(self.user)
        self.assertEqual(self.upgrade(client=client).status_code, 403)
        self.assertFalse(BuildingUpgrade.objects.exists())

    def test_database_constraints(self):
        self.earn(10)
        self.upgrade()
        for building, level, cost in [("market", 1, 25), ("unknown", 1, 25), ("market", 4, 25), ("market", 2, 0)]:
            with self.assertRaises(IntegrityError), transaction.atomic():
                BuildingUpgrade.objects.create(user=self.user, building=building, level=level, cost=cost)
