from django.urls import path
from . import views

urlpatterns = [
    path("health/", views.health_check, name="health_check"),
    path("auth/csrf/", views.csrf_token, name="csrf_token"),
    path("auth/register/", views.register_user, name="register_user"),
    path("auth/login/", views.login_user, name="login_user"),
    path("auth/logout/", views.logout_user, name="logout_user"),
    path("auth/me/", views.current_user, name="current_user"),
    path("player/profile/", views.player_profile, name="player_profile"),
]