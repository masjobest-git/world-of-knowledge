from functools import wraps

from django.http import JsonResponse

from .models import PlayerProfile


def account_role(user):
    if user is None or not user.is_authenticated or not user.is_active:
        return None
    if user.is_staff or user.is_superuser:
        return "staff"
    role = PlayerProfile.objects.filter(user_id=user.pk).values_list("account_role", flat=True).first()
    return "player" if role is None else role


def role_required(view, role):
    @wraps(view)
    def guarded(request, *args, **kwargs):
        if request.user.is_authenticated and account_role(request.user) != role:
            return JsonResponse({"error": "Account role not permitted."}, status=403)
        return view(request, *args, **kwargs)
    return guarded
