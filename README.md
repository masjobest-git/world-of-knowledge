# World of Knowledge

**Learn. Explore. Discover.**

World of Knowledge is an interactive educational adventure game for children, developed as a General Assembly Software Engineering Capstone Project. Players explore an illustrated world, solve educational challenges, earn rewards and upgrade their city.

## Educational world

| Location | Subject | Workshops | Activities |
| --- | --- | ---: | ---: |
| Marketplace | Mathematics | 6 | 60 |
| Library | English language | 6 | 60 |
| Garden | Nature and science | 6 | 60 |
| Total | | 18 | 180 |

Mathematics covers counting, addition, subtraction, multiplication, division and money. English covers first words, numbers, colors and shapes, animals, objects and sentences. Nature covers plants, animals, water, weather, seasons and ecology. Ecology includes twenty wrong-answer recovery paths with restoration activities.

## Implemented features

- Guest play and registered player accounts with saved progress.
- Interactive city and educational maps, animated movement and character selection.
- Two avatars and two companions, with registered selections saved in PostgreSQL and guest selections in browser local storage.
- Sequential activities, interactive answer types, hints, educational feedback and speech playback.
- Server-validated registered progression, rewards, replay protection and nine building upgrade steps.
- Django administration and separate production security configuration.
- Authentication input validation, CSRF protection, session security, persistent rate limiting and privacy maintenance.
- Password-confirmed data export and a disabled-by-default account deletion endpoint. Guardian authorization and player-facing privacy controls remain pending.

## Technology stack

React 19, JavaScript, Vite 8, CSS and native Fetch API; Python, Django 5.2.20 LTS, Django ORM/Auth/Admin, PostgreSQL and Psycopg 3. Dependency versions are maintained in `client/package-lock.json` and `server/requirements.txt`.

## Project structure

```text
world-of-knowledge/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── constants/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── styles/
│   │   └── utils/
│   └── tests/
├── server/
│   ├── config/
│   ├── game/
│   ├── DEPLOYMENT.md
│   ├── PRIVACY.md
│   └── requirements.txt
├── CONVENTIONS.md
└── README.md
```

## Local development

Install a compatible Node.js version for the locked Vite toolchain, npm, Python, PostgreSQL and Git. Create a local PostgreSQL database and a dedicated database user. Do not use production credentials or data for development.

### Backend

```bash
cd server
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
```

Configure `.env` with a unique development secret, local database credentials and `DEBUG=True` for local HTTP. Do not overwrite an existing environment file. Then run:

```bash
set -a
source .env
set +a
python manage.py migrate
python manage.py runserver
```

Optional: `python manage.py createsuperuser` for local administration.

### Frontend

Open another terminal from the project root:

```bash
cd client
npm ci
npm run dev
```

| Service | URL |
| --- | --- |
| React | http://localhost:5173 |
| Django API health | http://127.0.0.1:8000/api/health/ |
| Django Admin | http://127.0.0.1:8000/admin/ |

Vite proxies `/api` to Django during local development. The Django root URL is not the game entry point.

## Testing

Frontend: run `npm run check` in `client` for formatting, lint, tests and production build. Run `npm run security` for dependency audits.

Backend: load the local environment as above and run `python manage.py check`, `python manage.py makemigrations --check --dry-run`, `python manage.py migrate --check`, and `python manage.py test game` using local test-capable PostgreSQL credentials. Confirm the test database is separate from development and production before testing. Use synthetic accounts only.

Stable reference: `v1.1.0-security-hardened` (`ed7049c`), verified on 3 December 2026: 180 frontend tests, 224 Django tests and 341 QA checks passed. The QA checks include program-test execution checks, so they are not an independent additive test count. No known dependency vulnerabilities were reported by the audits at that time. These are historical results, not a security certification.

## Security and privacy

See [DEPLOYMENT.md](server/DEPLOYMENT.md) for production configuration and [PRIVACY.md](server/PRIVACY.md) for data inventory, retention, export and account deletion. Actual hosting, HTTPS, backup policy, guardian authorization, privacy notice and legal review remain release gates. Guest/offline activity logic is delivered to the browser; registered progression and rewards are validated on the server. The client is not a security boundary. Do not enable real account deletion before reviewing guardian authorization and concurrent authentication/session behavior.

## Stretch goals and release status

Implemented: avatar customization, virtual world building and advanced question types. Partial: speech/audio (central sound controls and effects remain). Planned: daily challenges and parent dashboard. Deferred: difficulty levels, multilingual support, additional worlds and personalized learning.

Full responsive layout, accessibility, cross-browser testing and production deployment remain open. Current QA covers selected browser journeys and all activity API submissions, not every visual interaction on every device.

## Project management and conventions

- [Trello board](https://trello.com/b/pA1HeQNu/world-of-knowledge-ga-capstone-project)
- [Project conventions](CONVENTIONS.md)
- [React](https://react.dev/), [Django 5.2](https://docs.djangoproject.com/en/5.2/), [PostgreSQL 16](https://www.postgresql.org/docs/16/), [Vite](https://vite.dev/guide/)

## Author

Marko Kaluđerović — General Assembly Software Engineering Capstone Project.
