
from django.contrib import admin, messages
from django.utils import timezone

from .family_links import approve_family_request
from .models import (
    ActivityCompletion,
    BuildingUpgrade,
    FamilyInvitation,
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
    list_display = ("user", "account_role", "avatar", "created_at")
    readonly_fields = ("account_role",)
    search_fields = ("user__username",)

    def get_readonly_fields(self, request, obj=None):
        return ("account_role", "user") if obj else ("account_role",)

    def has_delete_permission(self, request, obj=None):
        return False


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


@admin.register(FamilyInvitation)
class FamilyInvitationAdmin(admin.ModelAdmin):
    list_display = ("guardian", "child", "created_at", "expires_at")
    readonly_fields = list_display
    fields = list_display
    actions = ("approve_verified", "reject_requests")

    def get_queryset(self, request):
        return super().get_queryset(request).filter(guardian__isnull=False, expires_at__gt=timezone.now()).select_related("guardian", "child")

    def has_module_permission(self, request):
        return request.user.is_active and request.user.is_superuser

    def has_view_permission(self, request, obj=None):
        return self.has_module_permission(request)

    def has_change_permission(self, request, obj=None):
        return False

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False

    def has_review_permission(self, request):
        return self.has_module_permission(request)

    @admin.action(description="Approve ONE request after independently verifying guardian authority", permissions=["review"])
    def approve_verified(self, request, queryset):
        ids = list(queryset.values_list("pk", flat=True)[:2])
        if not self.has_review_permission(request) or len(ids) != 1:
            self.message_user(request, "Select exactly one independently reviewed relationship.", messages.ERROR)
            return
        if approve_family_request(ids[0]):
            self.message_user(request, "Guardian access granted.", messages.SUCCESS)
        else:
            self.message_user(request, "Request expired, unavailable or incompatible with current relationships.", messages.ERROR)

    @admin.action(description="Reject selected pending requests", permissions=["review"])
    def reject_requests(self, request, queryset):
        if self.has_review_permission(request):
            queryset.delete()
            self.message_user(request, "Pending requests removed.", messages.SUCCESS)
