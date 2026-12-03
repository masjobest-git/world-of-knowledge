from django.contrib.auth import get_user_model
from django.db import transaction
from django.core.exceptions import RequestDataTooBig
from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from django.views.decorators.http import require_http_methods

from .api_security import decode_json
from .avatar_models import AvatarSelection


def serialize_selection(selection):
    if selection is None:
        return None
    return {"avatar": selection.avatar, "companion": selection.companion}


@require_http_methods(["GET", "POST"])
@never_cache
@csrf_protect
@ensure_csrf_cookie
def avatar_selection(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required."}, status=401)
    if request.method == "GET":
        selection = AvatarSelection.objects.filter(user=request.user).first()
        return JsonResponse({"selection": serialize_selection(selection)})
    if request.content_type != "application/json":
        return JsonResponse({"error": "JSON required."}, status=415)
    try:
        body = request.body
        if len(body) > 1024:
            return JsonResponse({"error": "Request too large."}, status=413)
        data = decode_json(body)
    except RequestDataTooBig:
        return JsonResponse({"error": "Request too large."}, status=413)
    except (ValueError, RecursionError):
        return JsonResponse({"error": "Invalid JSON."}, status=400)
    if not isinstance(data, dict) or set(data) != {"avatar", "companion"} or data["avatar"] not in ("girl", "boy") or data["companion"] not in ("lynx", "cat"):
        return JsonResponse({"error": "Invalid selection."}, status=400)
    with transaction.atomic():
        user = get_user_model().objects.select_for_update().filter(pk=request.user.pk, is_active=True).first()
        if user is None:
            return JsonResponse({"error": "Authentication required."}, status=401)
        selection, _ = AvatarSelection.objects.update_or_create(user=user, defaults=data)
        return JsonResponse({"selection": serialize_selection(selection)})
