# Deployment Guide

## 1. GitHub Pages (Frontend Live Demo)
- Push to `main`.
- Enable **Settings → Pages → Source: GitHub Actions**.
- `.github/workflows/deploy-pages.yml` builds `frontend/` with `VITE_DEMO_MODE=true` and `VITE_BASE_PATH=/<repo-name>/` and publishes to GitHub Pages.

## 2. Full-Stack Backend (Docker / Cloud)
- Set production secrets (`SECRET_KEY`, `DATABASE_URL`, `REDIS_URL`, `XAI_API_KEY`, `FRONTEND_ORIGIN`, `COOKIE_SECURE=true`).
- Run `alembic upgrade head` and `python -m scripts.seed` (from `backend/`).
- Point `VITE_API_BASE_URL` at your deployed FastAPI URL.
