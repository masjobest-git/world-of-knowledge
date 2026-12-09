import hmac
import logging
import os
from time import perf_counter

from django.contrib.auth import authenticate, get_user_model, login, logout
from django.contrib.auth.hashers import check_password, identify_hasher, make_password
from django.contrib.auth.validators import UnicodeUsernameValidator
from django.core.exceptions import RequestDataTooBig, ValidationError
from django.db import connection, IntegrityError, transaction
from django.db.utils import OperationalError
from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST
from django.db.models import Count, Prefetch

from .api_security import decode_json
from .account_roles import account_role
from .models import Answer, Location, Mission, PlayerProfile, Question
from .auth_limits import limit_login_identity, limit_network
from .validators import MAX_PASSWORD_LENGTH, validate_registration

User = get_user_model()
logger = logging.getLogger(__name__)


def read_auth_json(request, fields):
    if request.content_type != "application/json":
        return None, JsonResponse({"error": "JSON required."}, status=415)
    try:
        body = request.body
        if len(body) > 65536:
            return None, JsonResponse({"error": "Request too large."}, status=413)
        data = decode_json(body)
        if not isinstance(data, dict) or set(data) - fields:
            return None, JsonResponse({"error": "Invalid authentication data."}, status=400)
        for value in data.values():
            if isinstance(value, str):
                value.encode("utf-8")
    except RequestDataTooBig:
        return None, JsonResponse({"error": "Request too large."}, status=413)
    except (ValueError, RecursionError):
        return None, JsonResponse({"error": "Invalid authentication data."}, status=400)
    return data, None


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
@never_cache
def password_hash_diagnostic(request):
    expected_key = os.environ.get("LOGIN_DIAGNOSTIC_KEY", "")
    supplied_key = request.headers.get("X-Diagnostic-Key", "")

    if not expected_key or not hmac.compare_digest(supplied_key, expected_key):
        return JsonResponse({"error": "Not found."}, status=404)

    test_password = "temporary-diagnostic-password"
    encoded_password = make_password(test_password)
    hasher = identify_hasher(encoded_password)

    check_password(test_password, encoded_password)

    measurements = []

    for _ in range(3):
        start = perf_counter()
        check_password(test_password, encoded_password)
        measurements.append(round((perf_counter() - start) * 1000, 1))

    return JsonResponse({
        "algorithm": hasher.algorithm,
        "iterations": hasher.iterations,
        "measurements_ms": measurements,
        "average_ms": round(sum(measurements) / len(measurements), 1),
        "min_ms": min(measurements),
        "max_ms": max(measurements),
    })


@require_GET
@never_cache
@ensure_csrf_cookie
def csrf_token(request):
    return JsonResponse({
        "status": "ok",
    })


@require_POST
@never_cache
def register_user(request):
    limited = limit_network(request, "register")
    if limited is not None:
        return limited

    data, error = read_auth_json(request, {"username", "password", "confirm_password", "role"})
    if error is not None:
        return error

    errors = validate_registration(data)
    role = data.get("role", "player")
    if role not in ("player", "guardian"):
        errors["role"] = "Invalid account role."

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

            PlayerProfile.objects.create(user=user, account_role=role)

    except IntegrityError:
        return JsonResponse({
            "error": "Unable to create account.",
        }, status=409)

    return JsonResponse({
        "message": "Registration successful.",
        "user": {
            "id": user.id,
            "username": user.username,
            "role": account_role(user),
        },
    }, status=201)


@require_POST
@never_cache
def login_user(request):
    total_start = perf_counter()

    rate_limit_start = perf_counter()

    limited = limit_network(request, "login")
    if limited is not None:
        return limited

    network_limit_ms = (perf_counter() - rate_limit_start) * 1000

    data, error = read_auth_json(request, {"username", "password"})
    if error is not None:
        return error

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

    if len(username) > 150 or len(password) > MAX_PASSWORD_LENGTH:
        return JsonResponse({"error": "Invalid login data."}, status=400)

    try:
        UnicodeUsernameValidator()(username)
    except ValidationError:
        return JsonResponse({"error": "Invalid username or password."}, status=401)

    identity_limit_start = perf_counter()

    limited = limit_login_identity(request, username)
    if limited is not None:
        return limited

    identity_limit_ms = (perf_counter() - identity_limit_start) * 1000

    authenticate_db_ms = 0.0

    def measure_auth_queries(execute, sql, params, many, context):
        nonlocal authenticate_db_ms

        query_start = perf_counter()

        try:
            return execute(sql, params, many, context)
        finally:
            authenticate_db_ms += (perf_counter() - query_start) * 1000

    authenticate_start = perf_counter()

    with connection.execute_wrapper(measure_auth_queries):
        user = authenticate(
            request,
            username=username,
            password=password,
        )

    authenticate_ms = (perf_counter() - authenticate_start) * 1000
    authenticate_other_ms = max(0, authenticate_ms - authenticate_db_ms)

    if user is None:
        return JsonResponse({
            "error": "Invalid username or password.",
        }, status=401)

    session_start = perf_counter()

    login(request, user)

    session_login_ms = (perf_counter() - session_start) * 1000

    response = JsonResponse({
        "message": "Login successful.",
        "user": {
            "id": user.id,
            "username": user.username,
            "role": account_role(user),
        },
    })

    total_ms = (perf_counter() - total_start) * 1000

    logger.info(
        "LOGIN_TIMING network_limit_ms=%.1f identity_limit_ms=%.1f "
        "authenticate_ms=%.1f authenticate_db_ms=%.1f "
        "authenticate_other_ms=%.1f session_login_ms=%.1f total_ms=%.1f",
        network_limit_ms,
        identity_limit_ms,
        authenticate_ms,
        authenticate_db_ms,
        authenticate_other_ms,
        session_login_ms,
        total_ms,
    )

    return response


@require_POST
@never_cache
def logout_user(request):
    logout(request)

    return JsonResponse({
        "message": "Logout successful.",
    })


@require_GET
@never_cache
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
            "role": account_role(request.user),
        },
    })


@require_GET
@never_cache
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


@require_GET
def get_locations(request):
    locations = (
        Location.objects
        .annotate(mission_count=Count("missions"))
        .order_by("unlock_order")
        .values(
            "id",
            "name",
            "description",
            "image_url",
            "unlock_order",
            "mission_count",
        )
    )

    return JsonResponse({
        "locations": list(locations),
    }, json_dumps_params={"ensure_ascii": False})


@require_GET
def get_missions(request, location_id):
    location = Location.objects.filter(id=location_id).first()

    if location is None:
        return JsonResponse({
            "error": "Lokacija nije pronađena.",
        }, status=404)

    missions = (
        Mission.objects
        .filter(location=location)
        .order_by("position")
        .values(
            "id",
            "title",
            "description",
            "passing_score",
            "position",
        )
    )

    return JsonResponse({
        "location": {
            "id": location.id,
            "name": location.name,
        },
        "missions": list(missions),
    }, json_dumps_params={"ensure_ascii": False})


@require_GET
def get_questions(request, mission_id):
    mission = Mission.objects.filter(id=mission_id).first()

    if mission is None:
        return JsonResponse({
            "error": "Misija nije pronađena.",
        }, status=404)

    questions = (
        Question.objects
        .filter(mission=mission)
        .order_by("position")
        .prefetch_related(
            Prefetch(
                "answers",
                queryset=Answer.objects.order_by("id").only(
                    "id",
                    "question_id",
                    "text",
                ),
            )
        )
    )

    return JsonResponse({
        "mission": {
            "id": mission.id,
            "title": mission.title,
            "description": mission.description,
            "passing_score": mission.passing_score,
        },
        "questions": [
            {
                "id": question.id,
                "text": question.text,
                "points": question.points,
                "position": question.position,
                "answers": [
                    {
                        "id": answer.id,
                        "text": answer.text,
                    }
                    for answer in question.answers.all()
                ],
            }
            for question in questions
        ],
    }, json_dumps_params={"ensure_ascii": False})
