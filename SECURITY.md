# Security Policy

## Reporting a Vulnerability
Please do not open public GitHub issues for security vulnerabilities. Report them privately to the repository maintainer with steps to reproduce.

## Security Controls Implemented
- **Secrets Management**: `XAI_API_KEY`, `SECRET_KEY`, and database credentials are server-only environment variables and never bundled into the frontend.
- **Password Hashing**: Passwords are hashed with Argon2id/bcrypt via `passlib`/`bcrypt`.
- **Session & Cookie Security**: Short-lived access tokens + rotating refresh tokens in `HttpOnly`, `SameSite` cookies (with `Secure` enabled in production).
- **RBAC & IDOR Prevention**: Every user-scoped endpoint verifies ownership (`enrollment.user_id == current_user.id`) and admin endpoints require `role == "admin"`.
- **Quiz Integrity**: Answer keys (`is_correct`) are excluded from learner-facing Pydantic response schemas and scored strictly on the backend.
- **Prompt Injection Defense**: Learner messages are isolated as untrusted user input inside a structured system prompt scoped to the active lesson.
- **Rate Limiting & Quotas**: Auth, quiz, and AI tutor endpoints enforce rate limits and daily per-user AI quotas.
