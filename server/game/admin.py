
from django.contrib import admin
from .models import (
    ActivityCompletion,
    BuildingUpgrade,
    PlayerProfile,
    Location,
    Mission,
    Question,
    Answer,
    MissionAttempt,
    PlayerAnswer,
    Reward,
    PlayerReward,
)


@admin.register(PlayerProfile)
class PlayerProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "avatar", "created_at")
    search_fields = ("user__username",)


@admin.register(Location)
class LocationAdmin(admin.ModelAdmin):
    list_display = ("name", "unlock_order")
    search_fields = ("name",)
    ordering = ("unlock_order",)


@admin.register(Mission)
class MissionAdmin(admin.ModelAdmin):
    list_display = ("title", "location", "passing_score", "position")
    list_filter = ("location",)
    search_fields = ("title",)


class AnswerInline(admin.TabularInline):
    model = Answer
    extra = 4


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ("text", "mission", "points", "position")
    list_filter = ("mission",)
    search_fields = ("text",)
    inlines = [AnswerInline]


@admin.register(Answer)
class AnswerAdmin(admin.ModelAdmin):
    list_display = ("text", "question", "is_correct")
    list_filter = ("is_correct",)
    search_fields = ("text", "question__text")


@admin.register(MissionAttempt)
class MissionAttemptAdmin(admin.ModelAdmin):
    list_display = ("user", "mission", "score", "passed", "completed_at")
    list_filter = ("passed", "mission")
    search_fields = ("user__username", "mission__title")
    readonly_fields = (
        "user",
        "mission",
        "score",
        "passed",
        "started_at",
        "completed_at",
    )

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(PlayerAnswer)
class PlayerAnswerAdmin(admin.ModelAdmin):
    list_display = ("attempt", "question", "answer", "points_awarded")
    search_fields = ("attempt__user__username", "question__text")
    readonly_fields = (
        "attempt",
        "question",
        "answer",
        "points_awarded",
        "answered_at",
    )

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Reward)
class RewardAdmin(admin.ModelAdmin):
    list_display = ("name", "required_points")
    search_fields = ("name",)
    ordering = ("required_points",)


@admin.register(PlayerReward)
class PlayerRewardAdmin(admin.ModelAdmin):
    list_display = ("user", "reward", "earned_at")
    list_filter = ("reward",)
    search_fields = ("user__username", "reward__name")
    readonly_fields = ("user", "reward", "earned_at")

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


admin.site.site_header = "World of Knowledge Administration"
admin.site.site_title = "World of Knowledge"
admin.site.index_title = "Game Management"


@admin.register(ActivityCompletion)
class ActivityCompletionAdmin(admin.ModelAdmin):
    list_display = ("user", "area", "quest_id", "completed_at")
    list_filter = ("area",)
    search_fields = ("user__username", "quest_id")

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(BuildingUpgrade)
class BuildingUpgradeAdmin(admin.ModelAdmin):
    list_display = ("user", "building", "level", "cost", "created_at")
    list_filter = ("building", "level")
    search_fields = ("user__username",)

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
