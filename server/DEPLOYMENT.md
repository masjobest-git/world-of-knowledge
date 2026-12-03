# Production security configuration

Local development continues using `config.settings` and the existing `.env`.
Production must explicitly select `DJANGO_SETTINGS_MODULE=config.settings_production`.
`production.env.example` is a template, not an active environment file. Store real values
in the hosting service's secret store; never commit them. Generate an independent secret
with Django's `get_random_secret_key()` and replace the placeholder DNS name. Do not use
`runserver` in production.

## Deployment prerequisites

- Serve the built React app and `/api/` and `/admin/` under one HTTPS origin. Configure a production WSGI/ASGI server, TLS certificate, static hosting and SPA routing at deployment.
- Validate host names at the public reverse proxy. Set explicit DNS names in `ALLOWED_HOSTS`. The default same-origin setup needs no `CSRF_TRUSTED_ORIGINS`; additional explicit HTTPS origins are limited to configured hosts. Do not assume this is cross-origin CORS support.
- `TRUST_PROXY_HTTPS=false` is intentional. Enable only after the hosting proxy is verified to strip all incoming `X-Forwarded-Proto`, set its own authoritative value, and prevent direct public access to Django. Verify HTTP redirect and HTTPS response end to end, including spoofed header tests.
- Rate limits use `REMOTE_ADDR`, not an arbitrary forwarded header. A proxy may make all clients appear to share one address. Configure trusted client-address handling in the server infrastructure and verify with real requests before accepting school traffic. Add edge-level request limits and a request body cap. Admin access should additionally be restricted by network/access gateway, with MFA where supported. No MFA or edge protection is provided by this patch.
- Start HSTS at 3600 seconds; increase after verifying TLS. Subdomains and preload are intentionally disabled until all affected domains are confirmed ready. Django deploy warnings W005 and W021 may therefore remain. Do not silence them.
- Session cookies are secure and HttpOnly. The CSRF cookie remains readable by the existing React client; its Secure and SameSite controls remain active.
- Use a separate PostgreSQL database and credentials. Remote DB connections require certificate verification (`verify-full`); provide `DB_SSLROOTCERT` when required by the database provider. Validate connectivity using the actual provider's CA. Back up and test restoration before applying migrations.
- Use `manage.py collectstatic --noinput` to populate `server/dist/staticfiles/` in deployment; serve that directory at `/static/` (not via the development server). Keep generated static output outside version control.
- Run `manage.py check --deploy --settings=config.settings_production` with actual production environment variables, then check all HTTP/HTTPS behavior. Never run test database creation against a production database.
- Schedule `manage.py cleanup_expired_privacy_data --apply --settings=config.settings_production` using the hosting scheduler and production environment (suggested starting interval: hourly). Run the command without `--apply` first to preview counts. The existing individual cleanup commands remain available; do not schedule overlapping jobs. Monitor failures and verify that unexpired records are preserved. Configure monitoring, privacy-aware logs, and database backups as described in PRIVACY.md.

## Admin authentication

The production module adds persistent admin login limits using the existing PostgreSQL counters: 30 requests per source network, 8 per network/account combination, and 30 per normalized account per 15-minute window. Successful attempts count too. The admin limits use separate keys from player login. HTTP 429 includes Retry-After; database failures return 503. CSRF rejection happens before the admin limiter. The limits do not permanently lock accounts; targeted temporary lockout and shared-network limits remain tradeoffs. Validate these thresholds on the real deployment.

No development settings, game rules, frontend source, packages, or migrations are changed by this patch. Production readiness requires a real hosting configuration and verification, not just a passing local check.
