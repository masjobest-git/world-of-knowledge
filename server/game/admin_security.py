from unicodedata import normalize

from django.http import HttpResponse
from django.utils.cache import add_never_cache_headers
from django.utils.deprecation import MiddlewareMixin

from .auth_limits import bucket_key, limit_request, network_identity

ADMIN_NETWORK_LIMIT = 30
ADMIN_PAIR_LIMIT = 8
ADMIN_IDENTITY_LIMIT = 30


def admin_limit_response(limited):
    message = "Too many login attempts. Please try again later." if limited.status_code == 429 else "Authentication temporarily unavailable."
    response = HttpResponse(message, status=limited.status_code, content_type="text/plain; charset=utf-8")
    if limited.has_header("Retry-After"):
        response["Retry-After"] = limited["Retry-After"]
    add_never_cache_headers(response)
    return response


class AdminLoginRateLimitMiddleware(MiddlewareMixin):
    def process_view(self, request, view_func, view_args, view_kwargs):
        match = request.resolver_match
        if request.method != "POST" or match is None or match.view_name != "admin:login":
            return None

        network = network_identity(request)
        limited = limit_request(bucket_key("admin-network", network), ADMIN_NETWORK_LIMIT)
        if limited is not None:
            return admin_limit_response(limited)

        username = request.POST.get("username", "").strip()
        if not username or len(username) > 150:
            return None
        identity = normalize("NFKC", username).casefold()
        limited = limit_request(bucket_key("admin-pair", network, identity), ADMIN_PAIR_LIMIT)
        if limited is None:
            limited = limit_request(bucket_key("admin-identity", identity), ADMIN_IDENTITY_LIMIT)
        if limited is not None:
            return admin_limit_response(limited)
        return None
