
from django.urls import path
from . import activity_views, building_views, daily_views, family_views, parent_views, reward_views, views
from .account_deletion import delete_player_account
from .avatar_views import avatar_selection
from .privacy_views import export_player_data

urlpatterns = [
    path("family/", family_views.family_overview, name="family_overview"),
    path("family/code/", family_views.family_create_code, name="family_create_code"),
    path("family/redeem/", family_views.family_redeem_code, name="family_redeem_code"),
    path("family/requests/<int:row_id>/cancel/", family_views.family_cancel_request, name="family_cancel_request"),
    path("family/links/<int:row_id>/revoke/", family_views.family_revoke_link, name="family_revoke_link"),
    path("parent/children/", parent_views.parent_children, name="parent_children"),
    path("parent/children/<int:child_id>/progress/", parent_views.parent_progress, name="parent_progress"),
    path("player/daily-challenges/", daily_views.daily_challenges, name="daily_challenges"),
    path("player/daily-challenges/claim/", daily_views.claim_daily_bonus, name="claim_daily_bonus"),
    path("garden/progress/", activity_views.activity_progress, {"area": "garden"}, name="garden_progress"),
    path("garden/quests/<slug:quest_id>/complete/", activity_views.complete_activity, {"area": "garden"}, name="complete_garden_quest"),
    path("city/buildings/<slug:building>/upgrade/", building_views.upgrade_building, name="upgrade_building"),
    path("player/rewards/", reward_views.player_rewards, name="player_rewards"),
    path("market/progress/", activity_views.activity_progress, name="market_progress"),
    path(
        "market/quests/<slug:quest_id>/complete/",
        activity_views.complete_activity,
        name="complete_market_quest",
    ),
    path("library/activities/", activity_views.library_activities, name="library_activities"),
    path("library/progress/", activity_views.activity_progress, {"area": "library"}, name="library_progress"),
    path("library/quests/<slug:quest_id>/complete/", activity_views.complete_activity, {"area": "library"}, name="complete_library_quest"),
    path("health/", views.health_check, name="health_check"),
    path("auth/csrf/", views.csrf_token, name="csrf_token"),
    path("auth/register/", views.register_user, name="register_user"),
    path("auth/login/", views.login_user, name="login_user"),
    path("auth/logout/", views.logout_user, name="logout_user"),
    path("auth/me/", views.current_user, name="current_user"),
    path("player/profile/", views.player_profile, name="player_profile"),
    path("locations/", views.get_locations, name="get_locations"),
    path("locations/<int:location_id>/missions/", views.get_missions, name="get_missions"),
    path("missions/<int:mission_id>/questions/", views.get_questions, name="get_questions"),
    path("player/avatar-selection/", avatar_selection, name="avatar_selection"),
    path("player/data-export/", export_player_data, name="export_player_data"),
    path("player/account-deletion/", delete_player_account, name="delete_player_account"),
]
