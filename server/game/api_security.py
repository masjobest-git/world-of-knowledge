import json

from django.http import JsonResponse
from django.utils.cache import add_never_cache_headers
from django.views.csrf import csrf_failure


def api_request(request):
    return request.path_info.startswith("/api/")


def api_security_headers(get_response):
    def middleware(request):
        response = get_response(request)
        if api_request(request):
            add_never_cache_headers(response)
        return response

    return middleware


def csrf_rejected(request, reason=""):
    if api_request(request):
        return JsonResponse({"error": "CSRF verification failed."}, status=403)
    return csrf_failure(request, reason=reason)


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("Duplicate JSON key.")
        result[key] = value
    return result


def reject_constant(value):
    raise ValueError("Invalid JSON constant.")


def decode_json(body):
    return json.loads(
        body.decode("utf-8"),
        object_pairs_hook=unique_object,
        parse_constant=reject_constant,
    )
