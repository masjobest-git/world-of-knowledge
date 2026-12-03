import re
from urllib.parse import urlsplit

from django.core.exceptions import ImproperlyConfigured

from .settings import *

if DEBUG:
    raise ImproperlyConfigured("Production requires DEBUG=False.")

if len(SECRET_KEY) < 50 or len(set(SECRET_KEY)) < 5 or SECRET_KEY.startswith("django-insecure-"):
    raise ImproperlyConfigured("Production requires a strong, independently generated SECRET_KEY.")

if not ALLOWED_HOSTS or any(
    not re.fullmatch(r"[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+", host)
    or host.lower().endswith(".localhost")
    or re.fullmatch(r"[0-9.]+", host)
    for host in ALLOWED_HOSTS
):
    raise ImproperlyConfigured("Production requires explicit DNS hostnames in ALLOWED_HOSTS.")

if not DATABASES["default"]["PASSWORD"]:
    raise ImproperlyConfigured("Production requires a database password.")

CSRF_TRUSTED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get("CSRF_TRUSTED_ORIGINS", "").split(",")
    if origin.strip()
]

for origin in CSRF_TRUSTED_ORIGINS:
    try:
        parsed = urlsplit(origin)
        if (
            parsed.scheme != "https"
            or not parsed.hostname
            or parsed.hostname not in {host.lower() for host in ALLOWED_HOSTS}
            or parsed.username is not None
            or parsed.password is not None
            or parsed.path
            or parsed.query
            or parsed.fragment
            or "*" in origin
            or parsed.port not in (None, 443)
        ):
            raise ValueError
    except ValueError:
        raise ImproperlyConfigured("CSRF_TRUSTED_ORIGINS must contain explicit HTTPS origins from ALLOWED_HOSTS.") from None

SECURE_SSL_REDIRECT = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SESSION_COOKIE_HTTPONLY = True
CSRF_COOKIE_HTTPONLY = False
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "same-origin"
X_FRAME_OPTIONS = "DENY"
SECURE_CROSS_ORIGIN_OPENER_POLICY = "same-origin"

try:
    SECURE_HSTS_SECONDS = int(os.environ.get("SECURE_HSTS_SECONDS", "3600"))
except ValueError:
    raise ImproperlyConfigured("SECURE_HSTS_SECONDS must be an integer.") from None

if not 1 <= SECURE_HSTS_SECONDS <= 31536000:
    raise ImproperlyConfigured("SECURE_HSTS_SECONDS must be between 1 and 31536000.")

SECURE_HSTS_INCLUDE_SUBDOMAINS = False
SECURE_HSTS_PRELOAD = False

proxy_https = os.environ.get("TRUST_PROXY_HTTPS", "false").lower()
if proxy_https not in {"true", "false"}:
    raise ImproperlyConfigured("TRUST_PROXY_HTTPS must be true or false.")

SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https") if proxy_https == "true" else None
USE_X_FORWARDED_HOST = False
USE_X_FORWARDED_PORT = False

if DATABASES["default"]["HOST"] not in {"", "localhost", "127.0.0.1", "::1"}:
    DATABASES = {"default": {**DATABASES["default"], "OPTIONS": {"sslmode": "verify-full"}}}
    if os.environ.get("DB_SSLROOTCERT"):
        DATABASES["default"]["OPTIONS"]["sslrootcert"] = os.environ["DB_SSLROOTCERT"]

STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "dist" / "staticfiles"

MIDDLEWARE = list(MIDDLEWARE)
MIDDLEWARE.insert(
    MIDDLEWARE.index("django.middleware.csrf.CsrfViewMiddleware") + 1,
    "game.admin_security.AdminLoginRateLimitMiddleware",
)
