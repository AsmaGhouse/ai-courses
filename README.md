# AI-Powered Interactive Coding Learning Platform

A portfolio-grade, interactive programming learning platform inspired by guided course experiences. Learners sign in, select a course and starting level (Beginner by default), learn from a friendly cartoon AI teacher avatar with accessible transcripts, inspect copyable code demos, ask a lesson-scoped Grok (xAI) AI tutor, complete quizzes with server-side scoring and AI remediation, and track durable progress through course completion.

## Architecture Overview

- **Frontend (`frontend/`)**: React 18, TypeScript (strict), Vite, Tailwind CSS, shadcn/ui-style accessible primitives, TanStack Query, React Router.
- **Backend (`backend/`)**: Python 3.12+, FastAPI, Pydantic v2, SQLAlchemy 2.x, Alembic, PostgreSQL, Redis, `httpx` (Grok / xAI API).
- **Cartoon AI Teacher Avatar**: Original SVG character with `idle`, `speaking`, `listening`, and `thinking` states, `prefers-reduced-motion` support, optional browser speech synthesis, and full text/transcript fallback.
- **GitHub Pages Demo Mode**: When `VITE_API_BASE_URL` is unset (e.g., on GitHub Pages), the frontend automatically runs in a self-contained Demo Mode with seeded React lessons, quiz scoring, AI remediation, and `localStorage` persistence.

## Quick Start (Local Full-Stack)

1. Copy environment variables:
   ```bash
   cp .env.example .env
   ```
2. Start PostgreSQL, Redis, and the FastAPI backend:
   ```bash
   docker compose up --build
   ```
3. Run database migrations & seed the React course:
   ```bash
   docker compose exec api alembic upgrade head
   docker compose exec api python -m scripts.seed
   ```
4. Start the frontend in another terminal:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Quick Start (Frontend Only / GitHub Pages Preview)

```bash
cd frontend
npm install
npm run dev
```

## Deploying to GitHub Pages

1. Push this repository to GitHub (`main` branch).
2. In your GitHub repository settings, go to **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
3. The workflow `.github/workflows/deploy-pages.yml` automatically builds `frontend/` with the repository base path and deploys it to `https://<username>.github.io/<repo-name>/`.

## Running Tests & Linting

### Backend
```bash
cd backend
ruff check .
mypy app
pytest
```

### Frontend
```bash
cd frontend
npm run typecheck
npm run build
npm test
```

## Security & Privacy
See [SECURITY.md](./SECURITY.md) and [docs/threat-model.md](./docs/threat-model.md). Never commit `.env` or real `XAI_API_KEY` values.


<!-- git init
git add .
git commit -m "Initial commit: AI Interactive Coding Learning Platform"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main -->