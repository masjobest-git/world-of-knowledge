import json

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from .models import ActivityCompletion


class SpellingAPITests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(username="spelling-player")
        self.client.force_login(self.user)

    def submit(self, quest_id, answer):
        return self.client.post(reverse("complete_library_quest", args=[quest_id]), json.dumps({"answer": answer}), content_type="application/json")

    def test_old_completion_preserves_rewards_and_replay_does_not_duplicate(self):
        ActivityCompletion.objects.create(user=self.user, area="library", quest_id="alphabet-1")
        before = self.client.get(reverse("player_rewards")).json()
        result = self.submit("alphabet-1", "APPLE").json()
        self.assertTrue(result["correct"])
        self.assertFalse(result["newlyCompleted"])
        self.assertEqual(before, self.client.get(reverse("player_rewards")).json())
        self.assertTrue(self.submit("alphabet-2", "BALL").json()["newlyCompleted"])
        self.assertEqual(self.client.get(reverse("player_rewards")).json()["stars"], before["stars"] + 1)

    def test_invalid_spellings_and_locked_word_cannot_award_progress(self):
        for value in (2, True, None, "APPLE\n", "A" * 21, ["A", "P"]):
            self.assertEqual(self.submit("alphabet-1", value).status_code, 400)
        self.assertFalse(self.submit("alphabet-1", "PPALE").json()["correct"])
        self.assertEqual(self.submit("alphabet-2", "BALL").status_code, 409)
        self.assertFalse(ActivityCompletion.objects.exists())
