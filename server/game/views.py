
import json

from django.contrib.auth import authenticate, get_user_model, login, logout
from django.db import connection, IntegrityError, transaction
from django.db.utils import OperationalError
from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST

from .models import PlayerProfile
from .validators import validate_registration

User = get_user_model()

@require_GET
def health_check(request):
    try:
        connection.ensure_connection()
    except OperationalError:
        return JsonResponse({
            "status": "error",
            "database": "disconnected",
        }, status=503)

    return JsonResponse({
        "status": "ok",
        "application": "World of Knowledge",
        "database": "connected",
    })

@require_GET
@ensure_csrf_cookie
def csrf_token(request):
    return JsonResponse({
        "status": "ok",
    })

@require_POST
def register_user(request):
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({
            "error": "Invalid JSON data.",
        }, status=400)

    if not isinstance(data, dict):
        return JsonResponse({
            "error": "Invalid registration data.",
        }, status=400)

    errors = validate_registration(data)

    if errors:
        return JsonResponse({
            "errors": errors,
        }, status=400)

    try:
        with transaction.atomic():
            user = User.objects.create_user(
                username=data["username"].strip(),
                password=data["password"],
            )

            PlayerProfile.objects.create(user=user)

    except IntegrityError:
        return JsonResponse({
            "error": "Unable to create account.",
        }, status=409)

    return JsonResponse({
        "message": "Registration successful.",
        "user": {
            "id": user.id,
            "username": user.username,
        },
    }, status=201)

@require_POST
def login_user(request):
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({
            "error": "Invalid JSON data.",
        }, status=400)

    if not isinstance(data, dict):
        return JsonResponse({
            "error": "Invalid login data.",
        }, status=400)

    username = data.get("username", "")
    password = data.get("password", "")

    if not isinstance(username, str) or not isinstance(password, str):
        return JsonResponse({
            "error": "Invalid login data.",
        }, status=400)

    username = username.strip()

    if not username or not password:
        return JsonResponse({
            "error": "Username and password are required.",
        }, status=400)

    user = authenticate(
        request,
        username=username,
        password=password,
    )

    if user is None:
        return JsonResponse({
            "error": "Invalid username or password.",
        }, status=401)

    login(request, user)

    return JsonResponse({
        "message": "Login successful.",
        "user": {
            "id": user.id,
            "username": user.username,
        },
    })

@require_POST
def logout_user(request):
    logout(request)

    return JsonResponse({
        "message": "Logout successful.",
    })

@require_GET
def current_user(request):
    if not request.user.is_authenticated:
        return JsonResponse({
            "authenticated": False,
            "user": None,
        })

    return JsonResponse({
        "authenticated": True,
        "user": {
            "id": request.user.id,
            "username": request.user.username,
        },
    })

@require_GET
def player_profile(request):
    if not request.user.is_authenticated:
        return JsonResponse({
            "error": "Authentication required.",
        }, status=401)

    profile = PlayerProfile.objects.filter(user=request.user).first()

    if profile is None:
        return JsonResponse({
            "error": "Player profile not found.",
        }, status=404)

    return JsonResponse({
        "id": profile.id,
        "username": request.user.username,
        "avatar": profile.avatar,
        "created_at": profile.created_at.isoformat(),
    })