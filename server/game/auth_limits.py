from datetime import timedelta
from ipaddress import IPv6Address, ip_address
from math import ceil
from unicodedata import normalize

from django.db import DatabaseError, transaction
from django.http import JsonResponse
from django.utils import timezone
from django.utils.crypto import salted_hmac

from .models import AuthRateBucket

WINDOW_SECONDS = 900
LOGIN_NETWORK_LIMIT = 300
REGISTER_NETWORK_LIMIT = 60
LOGIN_IDENTITY_LIMIT = 30
LOGIN_PAIR_LIMIT = 8


def network_identity(request):
    try:
        address = ip_address(request.META.get("REMOTE_ADDR", ""))
    except ValueError:
        return "unknown"
    if isinstance(address, IPv6Address) and address.ipv4_mapped:
        address = address.ipv4_mapped
    return str(address)


def bucket_key(scope, *parts):
    value = "\x00".join((scope, *parts))
    return salted_hmac("game.auth-rate.v1", value, algorithm="sha256").hexdigest()


def reserve(key, limit):
    with transaction.atomic():
        bucket, _ = AuthRateBucket.objects.select_for_update().get_or_create(
            key=key,
            defaults={"expires_at": timezone.now() + timedelta(seconds=WINDOW_SECONDS)},
        )
        now = timezone.now()
        if bucket.expires_at <= now:
            bucket.count = 0
            bucket.expires_at = now + timedelta(seconds=WINDOW_SECONDS)
        if bucket.count >= limit:
            return max(1, ceil((bucket.expires_at - now).total_seconds()))
        bucket.count += 1
        bucket.save(update_fields=["count", "expires_at"])
        return None


def limit_request(key, maximum):
    try:
        retry_after = reserve(key, maximum)
    except DatabaseError:
        return JsonResponse({"error": "Authentication temporarily unavailable."}, status=503)
    if retry_after is None:
        return None
    response = JsonResponse({"error": "Too many attempts. Please try again later."}, status=429)
    response["Retry-After"] = str(retry_after)
    return response


def limit_network(request, action):
    maximum = LOGIN_NETWORK_LIMIT if action == "login" else REGISTER_NETWORK_LIMIT
    return limit_request(bucket_key(action, network_identity(request)), maximum)


def limit_login_identity(request, username):
    identity = normalize("NFKC", username).casefold()
    limited = limit_request(bucket_key("login-pair", network_identity(request), identity), LOGIN_PAIR_LIMIT)
    if limited is not None:
        return limited
    return limit_request(bucket_key("login-identity", identity), LOGIN_IDENTITY_LIMIT)
