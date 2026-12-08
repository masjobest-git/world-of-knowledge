
from django.conf import settings
from django.db import models


class PlayerProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="player_profile",
    )
    avatar = models.CharField(max_length=255, blank=True)
    account_role = models.CharField(max_length=8, choices=[("player", "Player"), ("guardian", "Guardian")], default="player", editable=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.user.username


class Location(models.Model):
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField()
    image_url = models.CharField(max_length=255, blank=True)
    unlock_order = models.PositiveIntegerField(unique=True)

    class Meta:
        ordering = ["unlock_order"]

    def __str__(self):
        return self.name


class Mission(models.Model):
    location = models.ForeignKey(
        Location,
        on_delete=models.CASCADE,
        related_name="missions",
    )
    title = models.CharField(max_length=150)
    description = models.TextField()
    passing_score = models.PositiveIntegerField()
    position = models.PositiveIntegerField()

    class Meta:
        ordering = ["position"]
        constraints = [
            models.UniqueConstraint(
                fields=["location", "position"],
                name="unique_mission_position",
            )
        ]

    def __str__(self):
        return self.title


class Question(models.Model):
    mission = models.ForeignKey(
        Mission,
        on_delete=models.CASCADE,
        related_name="questions",
    )
    text = models.TextField()
    points = models.PositiveIntegerField(default=10)
    position = models.PositiveIntegerField()

    class Meta:
        ordering = ["position"]
        constraints = [
            models.UniqueConstraint(
                fields=["mission", "position"],
                name="unique_question_position",
            )
        ]

    def __str__(self):
        return self.text


class Answer(models.Model):
    question = models.ForeignKey(
        Question,
        on_delete=models.CASCADE,
        related_name="answers",
    )
    text = models.TextField()
    is_correct = models.BooleanField(default=False)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["question"],
                condition=models.Q(is_correct=True),
                name="unique_correct_answer",
            )
        ]

    def __str__(self):
        return self.text


class MissionAttempt(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="mission_attempts",
    )
    mission = models.ForeignKey(
        Mission,
        on_delete=models.PROTECT,
        related_name="attempts",
    )
    score = models.PositiveIntegerField(default=0)
    passed = models.BooleanField(default=False)
    started_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-started_at"]

    def __str__(self):
        return f"{self.user.username} - {self.mission.title}"


class PlayerAnswer(models.Model):
    attempt = models.ForeignKey(
        MissionAttempt,
        on_delete=models.CASCADE,
        related_name="player_answers",
    )
    question = models.ForeignKey(
        Question,
        on_delete=models.PROTECT,
        related_name="player_answers",
    )
    answer = models.ForeignKey(
        Answer,
        on_delete=models.PROTECT,
        related_name="player_answers",
    )
    points_awarded = models.PositiveIntegerField(default=0)
    answered_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["attempt", "question"],
                name="unique_attempt_question",
            )
        ]

    def __str__(self):
        return f"{self.attempt.user.username} - {self.question.text}"


class Reward(models.Model):
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField()
    image_url = models.CharField(max_length=255, blank=True)
    required_points = models.PositiveIntegerField()

    class Meta:
        ordering = ["required_points"]

    def __str__(self):
        return self.name


class PlayerReward(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="player_rewards",
    )
    reward = models.ForeignKey(
        Reward,
        on_delete=models.PROTECT,
        related_name="player_rewards",
    )
    earned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "reward"],
                name="unique_player_reward",
            )
        ]

    def __str__(self):
        return f"{self.user.username} - {self.reward.name}"


class ActivityCompletion(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="activity_completions",
    )
    area = models.SlugField(max_length=40)
    quest_id = models.SlugField(max_length=80)
    completed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "area", "quest_id"],
                name="unique_user_area_activity",
            )
        ]

    def __str__(self):
        return f"{self.user.username} - {self.area}/{self.quest_id}"


class BuildingUpgrade(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="building_upgrades",
    )
    building = models.SlugField(max_length=40)
    level = models.PositiveSmallIntegerField()
    cost = models.PositiveIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "building", "level"], name="unique_user_building_upgrade"),
            models.CheckConstraint(condition=models.Q(building__in=["market", "library", "garden"]), name="valid_upgrade_building"),
            models.CheckConstraint(condition=models.Q(level__gte=1, level__lte=3), name="valid_upgrade_level"),
            models.CheckConstraint(condition=models.Q(cost__gt=0), name="positive_upgrade_cost"),
        ]

    def __str__(self):
        return f"{self.user.username} - {self.building}/{self.level}"

from .avatar_models import AvatarSelection as AvatarSelection


class AuthRateBucket(models.Model):
    key = models.CharField(max_length=64, primary_key=True)
    count = models.PositiveIntegerField(default=0)
    expires_at = models.DateTimeField(db_index=True)


class DailyChallenge(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="daily_challenges",
    )
    day = models.DateField()
    market = models.BooleanField(default=False)
    library = models.BooleanField(default=False)
    garden = models.BooleanField(default=False)
    bonus_coins = models.PositiveIntegerField(default=0)
    claimed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "day"], name="unique_user_daily_challenge"),
            models.CheckConstraint(
                condition=(models.Q(bonus_coins=0, claimed_at__isnull=True) | models.Q(
                    bonus_coins__gt=0, claimed_at__isnull=False, market=True, library=True, garden=True
                )),
                name="valid_daily_challenge_bonus",
            ),
        ]


class GuardianLink(models.Model):
    guardian = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="guardian_links")
    child = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="child_guardian_links")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["guardian", "child"], name="unique_guardian_child"),
            models.CheckConstraint(condition=~models.Q(guardian=models.F("child")), name="guardian_not_own_child"),
        ]


class LearningDay(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="learning_days")
    day = models.DateField()
    area = models.SlugField(max_length=40)
    correct = models.PositiveIntegerField(default=0)
    incorrect = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "day", "area"], name="unique_user_learning_day_area"),
            models.CheckConstraint(condition=models.Q(area__in=["market", "library", "garden"]), name="valid_learning_day_area"),
        ]


class TopicLearningDay(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="topic_learning_days",
    )
    day = models.DateField()
    area = models.SlugField(max_length=40)
    topic = models.SlugField(max_length=40)
    correct = models.PositiveIntegerField(default=0)
    incorrect = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "day", "area", "topic"],
                name="unique_user_topic_learning_day",
            ),
            models.CheckConstraint(
                condition=models.Q(area__in=["market", "library", "garden"]),
                name="valid_topic_learning_area",
            ),
        ]

    def __str__(self):
        return f"{self.user.username} - {self.area}/{self.topic} - {self.day}"


class FamilyInvitation(models.Model):
    child = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="family_invitations")
    guardian = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, null=True, blank=True, related_name="family_requests")
    code_digest = models.CharField(max_length=64, unique=True, null=True, blank=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(db_index=True)

    class Meta:
        constraints = [
            models.CheckConstraint(condition=(models.Q(guardian__isnull=True, code_digest__isnull=False) | models.Q(guardian__isnull=False, code_digest__isnull=True)), name="family_invitation_state"),
            models.CheckConstraint(condition=~models.Q(guardian=models.F("child")), name="family_invitation_distinct"),
            models.UniqueConstraint(fields=["child"], condition=models.Q(guardian__isnull=True), name="unique_open_family_code"),
            models.UniqueConstraint(fields=["guardian", "child"], condition=models.Q(guardian__isnull=False), name="unique_pending_family_pair"),
        ]


class ActivityAnswerAttempt(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="activity_answer_attempts",
    )
    area = models.SlugField(max_length=40)
    quest_id = models.SlugField(max_length=80)
    topic = models.SlugField(max_length=40)
    prompt = models.TextField()
    submitted_answer = models.CharField(max_length=200)
    correct_answer = models.CharField(max_length=200)
    is_correct = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(
                fields=["user", "area", "quest_id", "created_at"],
                name="activity_attempt_lookup",
            ),
        ]

    def __str__(self):
        return f"{self.user.username} - {self.area}/{self.quest_id}"
