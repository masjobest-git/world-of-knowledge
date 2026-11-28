# World of Knowledge

**Learn. Explore. Discover.**

## Project Overview

World of Knowledge is a free, interactive 2D educational adventure game designed to help children learn through exploration, challenges, and rewards.

Players explore a virtual world, complete educational missions, earn points and stars, and unlock new locations by developing their knowledge.

This application is being developed as a General Assembly Software Engineering Capstone Project.

## Educational World

| Location    | Subject            |
| ----------- | ------------------ |
| Marketplace | Mathematics        |
| Library     | English Language   |
| Garden      | Nature and Science |

## Planned MVP Features

- User registration and authentication
- Guest mode
- Interactive world map
- Educational locations and missions
- Interactive questions and answers
- Server-side scoring system
- Player profiles and saved progress
- Rewards and achievements
- Location unlocking system
- Educational content administration
- Responsive user interface

## Stretch Goals

- Avatar customization
- Daily challenges
- Virtual world building
- Difficulty levels
- Parent dashboard
- Multilingual support
- Additional educational worlds
- Sound effects and audio
- Advanced question types
- Personalized learning

## Technology Stack

### Frontend

- React
- JavaScript
- Vite
- HTML
- CSS
- Native Fetch API
- ESLint

### Backend

- Python
- Django
- Django ORM
- Django Auth
- Django Admin

### Database

- PostgreSQL
- Psycopg

### Development Tools

- Git
- GitHub
- Visual Studio Code
- Trello
- dbdiagram.io

## Project Structure

```
world-of-knowledge/
├── client/
├── server/
├── docs/
├── .gitignore
├── CONVENTIONS.md
└── README.md
```

## Local Development

### Prerequisites

- Node.js
- npm
- Python
- PostgreSQL
- Git

### Backend Setup

```
cd server
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

Create a PostgreSQL database and a dedicated database user.

Copy `.env.example` to `.env` and configure the required environment variables.

```
cp .env.example .env
```

Load the environment variables and apply migrations.

```
set -a
source .env
set +a

python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

### Frontend Setup

Open a separate terminal.

```
cd client
npm install
npm run dev
```

## Local Development URLs

| Service          | URL                                                                    |
| ---------------- | ---------------------------------------------------------------------- |
| React Frontend   | [http://localhost:5173](http://localhost:5173)                         |
| Django Backend   | [http://127.0.0.1:8000](http://127.0.0.1:8000)                         |
| Django Admin     | [http://127.0.0.1:8000/admin/](http://127.0.0.1:8000/admin/)           |
| Health Check API | [http://127.0.0.1:8000/api/health/](http://127.0.0.1:8000/api/health/) |

## Development Status

- [x] Project initialization
- [x] Django backend configuration
- [x] PostgreSQL integration
- [x] Environment configuration
- [x] Database models and migrations
- [x] Django Admin configuration
- [x] React frontend initialization
- [x] Frontend and backend integration
- [x] Health check API
- [ ] User authentication and registration
- [ ] Interactive world map
- [ ] Educational missions
- [ ] Scoring and rewards
- [ ] Player progress
- [ ] Final testing
- [ ] Production deployment

## Project Management

Trello: [https://trello.com/b/pA1HeQNu/world-of-knowledge](https://trello.com/b/pA1HeQNu/world-of-knowledge)

## Development Principles

- Clean and maintainable code
- Minimal dependencies
- Separation of concerns
- Security and privacy by design
- Responsive and accessible interfaces
- Incremental development
- KISS, DRY, and YAGNI principles

All development conventions are defined in `CONVENTIONS.md`.

## Official Documentation

- React: [https://react.dev/](https://react.dev/)
- Django: [https://docs.djangoproject.com/en/5.2/](https://docs.djangoproject.com/en/5.2/)
- PostgreSQL: [https://www.postgresql.org/docs/16/](https://www.postgresql.org/docs/16/)
- Vite: [https://vite.dev/guide/](https://vite.dev/guide/)

## Author

Marko Kaluđerović

General Assembly – Software Engineering Capstone Project

## Project Status

Currently under active development.
