from django.conf import settings
from django.contrib.auth import SESSION_KEY, get_user_model, logout
from django.contrib.auth.hashers import check_password
from django.contrib.sessions.models import Session
from django.db import DatabaseError, transaction
from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_POST

from .auth_limits import bucket_key, limit_request, network_identity
from .validators import MAX_PASSWORD_LENGTH
from .views import read_auth_json


def revoke_player_sessions(user_id):
    for session in Session.objects.only("session_key", "session_data").iterator(chunk_size=200):
        if str(session.get_decoded().get(SESSION_KEY, "")) == str(user_id):
            Session.objects.filter(pk=session.pk, session_data=session.session_data).delete()


@never_cache
@require_POST
@csrf_protect
def delete_player_account(request):
    if not getattr(settings, "PLAYER_ACCOUNT_DELETION_ENABLED", False):
        return JsonResponse({"error": "Account deletion is not enabled."}, status=403)
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)
    if request.user.is_staff or request.user.is_superuser:
        return JsonResponse({"error": "Player account required."}, status=403)
    if settings.SESSION_ENGINE != "django.contrib.sessions.backends.db":
        return JsonResponse({"error": "Account deletion temporarily unavailable."}, status=503)

    user_id = request.user.pk
    limited = limit_request(bucket_key("privacy-delete-network", network_identity(request)), 30)
    if limited is not None:
        return limited
    limited = limit_request(bucket_key("privacy-delete-account", str(user_id)), 5)
    if limited is not None:
        return limited

    data, error = read_auth_json(request, {"password", "confirmation"})
    if error is not None:
        return error
    password = data.get("password")
    if not isinstance(password, str) or not password or len(password) > MAX_PASSWORD_LENGTH:
        return JsonResponse({"error": "Invalid password."}, status=400)
    if data.get("confirmation") != "DELETE":
        return JsonResponse({"error": "Explicit deletion confirmation required."}, status=400)

    User = get_user_model()
    try:
        with transaction.atomic():
            user = User.objects.select_for_update().get(pk=user_id, is_active=True)
            if user.is_staff or user.is_superuser:
                return JsonResponse({"error": "Player account required."}, status=403)
            if not check_password(password, user.password):
                return JsonResponse({"error": "Invalid password."}, status=403)
            user.delete()
            revoke_player_sessions(user_id)
            logout(request)
    except User.DoesNotExist:
        return JsonResponse({"error": "Authentication required."}, status=401)
    except DatabaseError:
        return JsonResponse({"error": "Account deletion temporarily unavailable."}, status=503)

    return JsonResponse({"deleted": True})
