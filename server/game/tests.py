
import json

from django.contrib.auth import get_user_model
from django.test import Client, TestCase
from django.urls import reverse
from django.core.management import call_command
from django.core.management.base import CommandError
from io import StringIO

from .management.commands.seed_game import Command

from .models import Answer, Location, Mission, PlayerProfile, Question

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

class EducationalContentTests(TestCase):
    @classmethod

    def setUpTestData(cls):
        call_command("seed_game", stdout=StringIO())

    def test_locations_created(self):
        self.assertEqual(Location.objects.count(), 3)

    def test_missions_created(self):
        self.assertEqual(Mission.objects.count(), 9)

    def test_questions_created(self):
        self.assertEqual(Question.objects.count(), 45)

    def test_answers_created(self):
        self.assertEqual(Answer.objects.count(), 180)

    def test_location_names(self):
        names = list(
            Location.objects.order_by("unlock_order")
            .values_list("name", flat=True)
        )

        self.assertEqual(names, ["Pijaca", "Biblioteka", "Bašta"])

    def test_each_location_has_three_missions(self):
        for location in Location.objects.all():
            self.assertEqual(
                Mission.objects.filter(location=location).count(),
                3,
            )

    def test_each_mission_has_five_questions(self):
        for mission in Mission.objects.all():
            self.assertEqual(
                Question.objects.filter(mission=mission).count(),
                5,
            )

    def test_each_question_has_four_answers(self):
        for question in Question.objects.all():
            self.assertEqual(
                Answer.objects.filter(question=question).count(),
                4,
            )

    def test_each_question_has_one_correct_answer(self):
        for question in Question.objects.all():
            self.assertEqual(
                Answer.objects.filter(
                    question=question,
                    is_correct=True,
                ).count(),
                1,
            )

    def test_question_points(self):
        self.assertFalse(
            Question.objects.exclude(points=10).exists()
        )

    def test_mission_passing_scores(self):
        for mission in Mission.objects.all():
            maximum_score = sum(
                Question.objects.filter(mission=mission)
                .values_list("points", flat=True)
            )

            self.assertGreater(mission.passing_score, 0)
            self.assertLessEqual(
                mission.passing_score,
                maximum_score,
            )

    def test_seed_does_not_duplicate_content(self):
        call_command("seed_game", stdout=StringIO())

        self.assertEqual(Location.objects.count(), 3)
        self.assertEqual(Mission.objects.count(), 9)
        self.assertEqual(Question.objects.count(), 45)
        self.assertEqual(Answer.objects.count(), 180)

    def test_seed_preserves_admin_changes(self):
        location = Location.objects.get(unlock_order=1)

        location.description = "Updated description"
        location.save()

        call_command("seed_game", stdout=StringIO())

        location.refresh_from_db()

        self.assertEqual(
            location.description,
            "Updated description",
        )

    def test_invalid_correct_answer_rejected(self):
        content = [
            {
                "missions": [
                    {
                        "passing_score": 10,
                        "questions": [
                            {
                                "answers": ["A", "B", "C", "D"],
                                "correct_answer": 4,
                            }
                        ],
                    }
                ]
            }
        ]

        with self.assertRaises(CommandError):
            Command().validate_content(content)

    def test_duplicate_answers_rejected(self):
        content = [
            {
                "missions": [
                    {
                        "passing_score": 10,
                        "questions": [
                            {
                                "answers": ["A", "A", "B", "C"],
                                "correct_answer": 0,
                            }
                        ],
                    }
                ]
            }
        ]

        with self.assertRaises(CommandError):
            Command().validate_content(content)

class EducationalAPITests(TestCase):
    @classmethod
    
    def setUpTestData(cls):
        call_command("seed_game", stdout=StringIO())

        cls.location = Location.objects.get(unlock_order=1)

        cls.mission = Mission.objects.get(
            location=cls.location,
            position=1,
        )

    def test_locations_api(self):
        response = self.client.get(reverse("get_locations"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()["locations"]), 3)

    def test_locations_order(self):
        response = self.client.get(reverse("get_locations"))

        names = [
            location["name"]
            for location in response.json()["locations"]
        ]

        self.assertEqual(names, ["Pijaca", "Biblioteka", "Bašta"])

    def test_locations_mission_count(self):
        response = self.client.get(reverse("get_locations"))

        for location in response.json()["locations"]:
            self.assertEqual(location["mission_count"], 3)

    def test_locations_available_to_guest(self):
        response = self.client.get(reverse("get_locations"))

        self.assertEqual(response.status_code, 200)

    def test_locations_post_not_allowed(self):
        response = self.client.post(reverse("get_locations"))

        self.assertEqual(response.status_code, 405)

    def test_missions_api(self):
        response = self.client.get(
            reverse("get_missions", args=[self.location.id])
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()["missions"]), 3)

    def test_missions_order(self):
        response = self.client.get(
            reverse("get_missions", args=[self.location.id])
        )

        positions = [
            mission["position"]
            for mission in response.json()["missions"]
        ]

        self.assertEqual(positions, [1, 2, 3])

    def test_missions_belong_to_location(self):
        for location in Location.objects.all():
            response = self.client.get(
                reverse("get_missions", args=[location.id])
            )

            self.assertEqual(response.status_code, 200)

            returned_ids = {
                mission["id"]
                for mission in response.json()["missions"]
            }

            expected_ids = set(
                Mission.objects.filter(location=location)
                .values_list("id", flat=True)
            )

            self.assertEqual(returned_ids, expected_ids)

    def test_invalid_location(self):
        response = self.client.get(
            reverse("get_missions", args=[999999])
        )

        self.assertEqual(response.status_code, 404)

    def test_missions_post_not_allowed(self):
        response = self.client.post(
            reverse("get_missions", args=[self.location.id])
        )

        self.assertEqual(response.status_code, 405)

    def test_questions_api(self):
        response = self.client.get(
            reverse("get_questions", args=[self.mission.id])
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()["questions"]), 5)

    def test_questions_order(self):
        response = self.client.get(
            reverse("get_questions", args=[self.mission.id])
        )

        positions = [
            question["position"]
            for question in response.json()["questions"]
        ]

        self.assertEqual(positions, [1, 2, 3, 4, 5])

    def test_questions_belong_to_mission(self):
        for mission in Mission.objects.all():
            response = self.client.get(
                reverse("get_questions", args=[mission.id])
            )

            self.assertEqual(response.status_code, 200)

            returned_ids = {
                question["id"]
                for question in response.json()["questions"]
            }

            expected_ids = set(
                Question.objects.filter(mission=mission)
                .values_list("id", flat=True)
            )

            self.assertEqual(returned_ids, expected_ids)

    def test_each_question_returns_four_answers(self):
        for mission in Mission.objects.all():
            response = self.client.get(
                reverse("get_questions", args=[mission.id])
            )

            for question in response.json()["questions"]:
                self.assertEqual(len(question["answers"]), 4)

    def test_answers_belong_to_question(self):
        response = self.client.get(
            reverse("get_questions", args=[self.mission.id])
        )

        for question in response.json()["questions"]:
            returned_ids = {
                answer["id"]
                for answer in question["answers"]
            }

            expected_ids = set(
                Answer.objects.filter(question_id=question["id"])
                .values_list("id", flat=True)
            )

            self.assertEqual(returned_ids, expected_ids)

    def test_correct_answers_are_not_exposed(self):
        for mission in Mission.objects.all():
            response = self.client.get(
                reverse("get_questions", args=[mission.id])
            )

            self.assertEqual(response.status_code, 200)

            for question in response.json()["questions"]:
                self.assertNotIn("correct_answer", question)
                self.assertNotIn("is_correct", question)

                for answer in question["answers"]:
                    self.assertEqual(
                        set(answer.keys()),
                        {"id", "text"},
                    )

    def test_invalid_mission(self):
        response = self.client.get(
            reverse("get_questions", args=[999999])
        )

        self.assertEqual(response.status_code, 404)

    def test_questions_post_not_allowed(self):
        response = self.client.post(
            reverse("get_questions", args=[self.mission.id])
        )

        self.assertEqual(response.status_code, 405)

    def test_educational_content_available_to_registered_user(self):
        user = User.objects.create_user(
            username="educationalplayer",
            password="Adventure!2026#",
        )

        self.client.force_login(user)

        urls = [
            reverse("get_locations"),
            reverse("get_missions", args=[self.location.id]),
            reverse("get_questions", args=[self.mission.id]),
        ]

        for url in urls:
            response = self.client.get(url)

            self.assertEqual(response.status_code, 200)

    def test_questions_query_performance(self):
        url = reverse("get_questions", args=[self.mission.id])

        with self.assertNumQueries(3):
            response = self.client.get(url)

        self.assertEqual(response.status_code, 200)
