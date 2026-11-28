# World of Knowledge – Project Conventions

## 1. Technology Stack

- React
- JavaScript
- Vite
- CSS
- Python
- Django
- PostgreSQL
- Django ORM
- Git and GitHub

## 2. Code Quality

- Write clean, readable, and maintainable code.
- Do not include comments in application source code.
- Use meaningful variable, function, class, and file names.
- Use English for source code and documentation.
- Keep functions and components focused on a single responsibility.
- Avoid unnecessary complexity and abstractions.
- Follow KISS, DRY, and YAGNI principles.
- Do not manually modify generated migration files without a justified reason.

## 3. Dependencies

- Install only essential packages.
- Prefer native language and framework functionality.
- Justify every additional dependency before installation.
- Check compatibility and security before introducing dependencies.
- Avoid unnecessary libraries and frameworks.
- Maintain dependency lock files.

## 4. Frontend

- Use React functional components and Hooks.
- Keep components reusable and focused.
- Use the native Fetch API for HTTP requests.
- Separate API communication from UI components.
- Handle loading, success, and error states.
- Avoid unnecessary component re-rendering.
- Maintain responsive and accessible user interfaces.

## 5. Styling

- Keep all CSS in separate `.css` files.
- Do not use inline styles.
- Do not use CSS-in-JS.
- Do not introduce CSS frameworks unless strictly necessary.
- Use meaningful CSS class names.
- Maintain consistent colors, typography, and spacing.
- Optimize images and animations.

## 6. Backend

- Use Django's built-in functionality whenever possible.
- Use Django ORM for database operations.
- Use Django Auth for authentication.
- Use Django Admin for content administration.
- Separate business logic from request handling when appropriate.
- Validate all incoming data on the backend.
- Return appropriate HTTP status codes.
- Handle errors consistently.

## 7. Database

- Use PostgreSQL.
- Maintain a consistent Entity Relationship Diagram.
- Define appropriate relationships between models.
- Enforce database constraints.
- Avoid unnecessary data duplication.
- Use Django migrations for schema changes.
- Optimize database queries when necessary.
- Protect historical player results.

## 8. Security and Privacy

- Store secrets in environment variables.
- Never commit credentials or `.env` files.
- Use secure password hashing through Django Auth.
- Enforce authentication and authorization on the backend.
- Maintain CSRF protection.
- Never trust client-side input.
- Prevent unauthorized access to player data.
- Never expose correct answers before submission.
- Calculate points, rewards, and progression on the backend.
- Prevent duplicate scores and rewards.
- Minimize the collection of children's personal data.
- Use synthetic data during development and testing.

## 9. Testing

- Test every feature before proceeding.
- Test both successful and unsuccessful scenarios.
- Validate authentication and authorization.
- Verify database integrity.
- Run Django system checks.
- Run ESLint and production builds.
- Resolve unexpected browser console and server errors.

## 10. Git and GitHub

- Use meaningful commit messages.
- Keep commits focused on related changes.
- Do not commit secrets, virtual environments, dependencies, or build output.
- Review changes before committing.
- Keep the main branch stable.
- Maintain up-to-date project documentation.

## 11. Development Approach

- Develop incrementally.
- Complete and test each feature before starting the next.
- Prioritize functionality, security, performance, and maintainability.
- Complete MVP requirements before implementing stretch goals.
- Ensure that every line of application code can be understood and explained.

## 12. Official Documentation

- React: https://react.dev/
- Django: https://docs.djangoproject.com/en/5.2/
- PostgreSQL: https://www.postgresql.org/docs/16/
- Vite: https://vite.dev/guide/
- Python: https://docs.python.org/3/
- MDN: https://developer.mozilla.org/