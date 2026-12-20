# Architecture

## Modular Monolith + Standalone GitHub Pages Demo Mode

1. **Frontend (`frontend/`)**:
   - React 18 + TypeScript + Vite + Tailwind CSS + TanStack Query.
   - Communicates with FastAPI via `src/services/apiClient.ts` when `VITE_API_BASE_URL` is set.
   - Falls back automatically to `src/services/demoEngine.ts` when deployed to GitHub Pages without a live backend, preserving full interactivity in `localStorage`.

2. **Backend (`backend/app/`)**:
   - **API Layer (`api/v1/`)**: Thin FastAPI routers with Pydantic v2 validation and dependency-injected auth/DB.
   - **Service Layer (`services/`)**: Business logic for auth, enrollment, lesson progression, server-side quiz scoring, AI remediation, and admin publishing.
   - **AI Gateway (`integrations/grok/`)**: Async `httpx` client for Grok (xAI) with timeouts, exponential backoff + jitter, circuit breaker, structured output validation, and fallback responses.
   - **Data Layer (`models/`, `migrations/`)**: SQLAlchemy 2.x + Alembic with UUID primary keys and UTC timestamps.
