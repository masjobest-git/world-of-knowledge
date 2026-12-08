# World of Knowledge

**Learn. Explore. Discover.**

World of Knowledge is an interactive educational adventure game for children, developed as a General Assembly Software Engineering Capstone Project. Players explore an illustrated world, complete educational activities, earn rewards and develop their virtual city.

## Educational world

| Location | Subject | Workshops | Activities |
| --- | --- | ---: | ---: |
| Marketplace | Mathematics | 6 | 60 |
| Library | English language | 6 | 60 |
| Garden | Nature and science | 6 | 60 |
| Total | | 18 | 180 |

Mathematics covers counting, addition, subtraction, multiplication, division and money. English covers first words, numbers, colors and shapes, animals, objects and sentences. Nature covers plants, animals, water, weather, seasons and ecology. Ecology includes wrong-answer recovery paths with restoration activities.

## Implemented features

### Game and learning

- Guest play and registered player accounts with saved progress.
- Interactive city and educational maps, animated movement and character selection.
- Two avatars and two companions, with registered selections saved in PostgreSQL and guest selections in browser local storage.
- Sequential educational activities, interactive answer types, hints, educational feedback and speech playback.
- Server-validated registered progression, rewards, replay protection and nine building upgrade steps.
- Daily challenges and reward progression.
- Educational worlds and activities covering mathematics, English, nature and science.

### Parent dashboard and learning support

- Separate parent dashboard with reports for an explicitly linked child account.
- Family pairing and guardian approval workflow. A pairing code alone does not grant access to a child's reports.
- Learning activity summaries by educational area and topic, recent activity and progress information.
- Learning-support insights for repeated incorrect answers: three incorrect attempts on the same question or five incorrect attempts within the same topic can surface a support signal in the parent dashboard.
- The parent view can show the question, submitted answer, correct answer, time of the attempt and a later successful completion of the same question.
- Repeated errors are treated as a possible need for support, not as a diagnosis, grade or reason to penalize the child. The feature does not automatically change question difficulty.

### Security and administration

- Django administration and separate production security configuration.
- Authentication input validation, CSRF protection, session security, persistent rate limiting and privacy maintenance.
- Password-confirmed player data export.
- Account deletion endpoint disabled by default pending guardian authorization and privacy review.
- Parent reporting is restricted to authenticated accounts with an approved guardian-child relationship. Public deployment still requires the release checks described in the deployment and privacy documentation.

## Technology stack

React, JavaScript, Vite, CSS and the native Fetch API; Python, Django, Django ORM/Auth/Admin, PostgreSQL and Psycopg. Exact dependency versions are maintained in `client/package-lock.json` and `server/requirements.txt`.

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
├── FUTURE_UPGRADES.md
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

Backend: load the local environment as above and run:

```bash
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py migrate --check
python manage.py test game
```

Use local test-capable PostgreSQL credentials. Confirm the test database is separate from development and production before testing. Use synthetic accounts only. Include tests for guardian-child authorization, unrelated-account denial, repeated incorrect attempts, later successful recovery and data isolation.

Stable reference: `v1.1.0-security-hardened` (`ed7049c`), verified on 3 December 2026: 180 frontend tests, 224 Django tests and 341 QA checks passed. The QA checks include program-test execution checks, so they are not an independent additive test count. No known dependency vulnerabilities were reported by the audits at that time. These are historical results, not a current test count, independent security audit or security certification.

## Security, privacy and production

See [DEPLOYMENT.md](server/DEPLOYMENT.md) for production configuration and [PRIVACY.md](server/PRIVACY.md) for the data inventory, guardian relationship, learning-support records, retention, export and account deletion.

A passing local check does not establish production readiness. Actual hosting, HTTPS, backups, monitoring, privacy notice, guardian verification, lawful basis and legal review must be completed for the real deployment. Guest activity logic is delivered to the browser; the client is not a security boundary. Registered progression and rewards are validated on the server. Do not enable real account deletion or public parent reporting until the required authorization and privacy reviews are complete.

## Release status and future development

The core educational game, virtual city building and upgrades, avatar and companion selection, daily challenges, parent dashboard, family linking and learning-support insights are implemented.

The roadmap in [FUTURE_UPGRADES.md](FUTURE_UPGRADES.md) covers potential future work, including a fully interactive 3D world, native mobile applications, additional educational worlds, multilingual content, optional difficulty pathways, deeper learning analytics, expanded avatar and companion customization, richer missions and further audio improvements.

Responsive behavior, accessibility, cross-browser coverage, production hosting and operational privacy controls must be verified against the actual release environment. Existing automated QA covers defined test cases and journeys; it does not guarantee every visual interaction on every device.

## Project management and conventions

- [Trello board](https://trello.com/b/pA1HeQNu/world-of-knowledge-ga-capstone-project)
- [Project conventions](CONVENTIONS.md)
- [Future updates roadmap](FUTURE_UPGRADES.md)
- [React](https://react.dev/), [Django](https://docs.djangoproject.com/en/5.2/), [PostgreSQL](https://www.postgresql.org/docs/16/), [Vite](https://vite.dev/guide/)

## Author

Marko Kaluđerović — General Assembly Software Engineering Capstone Project.
