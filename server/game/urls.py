
from django.urls import path
from . import activity_views, building_views, daily_views, family_views, parent_views, reward_views, views
from .account_deletion import delete_player_account
from .account_roles import role_required
from .avatar_views import avatar_selection
from .privacy_views import export_player_data

urlpatterns = [
    path("family/", family_views.family_overview, name="family_overview"),
    path("family/code/", role_required(family_views.family_create_code, "player"), name="family_create_code"),
    path("family/redeem/", role_required(family_views.family_redeem_code, "guardian"), name="family_redeem_code"),
    path("family/requests/<int:row_id>/cancel/", family_views.family_cancel_request, name="family_cancel_request"),
    path("family/links/<int:row_id>/revoke/", family_views.family_revoke_link, name="family_revoke_link"),
    path("parent/children/", role_required(parent_views.parent_children, "guardian"), name="parent_children"),
    path("parent/children/<int:child_id>/progress/", role_required(parent_views.parent_progress, "guardian"), name="parent_progress"),
    path("player/daily-challenges/", role_required(daily_views.daily_challenges, "player"), name="daily_challenges"),
    path("player/daily-challenges/claim/", role_required(daily_views.claim_daily_bonus, "player"), name="claim_daily_bonus"),
    path("garden/progress/", role_required(activity_views.activity_progress, "player"), {"area": "garden"}, name="garden_progress"),
    path("garden/quests/<slug:quest_id>/complete/", role_required(activity_views.complete_activity, "player"), {"area": "garden"}, name="complete_garden_quest"),
    path("city/buildings/<slug:building>/upgrade/", role_required(building_views.upgrade_building, "player"), name="upgrade_building"),
    path("player/rewards/", role_required(reward_views.player_rewards, "player"), name="player_rewards"),
    path("market/progress/", role_required(activity_views.activity_progress, "player"), name="market_progress"),
    path(
        "market/quests/<slug:quest_id>/complete/",
        role_required(activity_views.complete_activity, "player"),
        name="complete_market_quest",
    ),
    path("library/activities/", role_required(activity_views.library_activities, "player"), name="library_activities"),
    path("library/progress/", role_required(activity_views.activity_progress, "player"), {"area": "library"}, name="library_progress"),
    path("library/quests/<slug:quest_id>/complete/", role_required(activity_views.complete_activity, "player"), {"area": "library"}, name="complete_library_quest"),
    path("health/", views.health_check, name="health_check"),
    path(
        "diagnostics/password-hash/",
        views.password_hash_diagnostic,
        name="password_hash_diagnostic",
    ),
    path("auth/csrf/", views.csrf_token, name="csrf_token"),
    path("auth/register/", views.register_user, name="register_user"),
    path("auth/login/", views.login_user, name="login_user"),
    path("auth/logout/", views.logout_user, name="logout_user"),
    path("auth/me/", views.current_user, name="current_user"),
    path("player/profile/", role_required(views.player_profile, "player"), name="player_profile"),
    path("locations/", role_required(views.get_locations, "player"), name="get_locations"),
    path("locations/<int:location_id>/missions/", role_required(views.get_missions, "player"), name="get_missions"),
    path("missions/<int:mission_id>/questions/", role_required(views.get_questions, "player"), name="get_questions"),
    path("player/avatar-selection/", role_required(avatar_selection, "player"), name="avatar_selection"),
    path("player/data-export/", export_player_data, name="export_player_data"),
    path("player/account-deletion/", delete_player_account, name="delete_player_account"),
]
