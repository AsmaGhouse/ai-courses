# PRD.md — AI-Powered Interactive Coding Learning Platform

**Version:** 1.0  
**Status:** Portfolio project specification / implementation-ready baseline  
**Product type:** Responsive web learning platform with AI teaching, coding practice, quizzes, progress tracking, and optional AI avatar lessons  
**Primary stack:** Python, FastAPI, Grok (xAI) API, React + TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, PostgreSQL, Redis, object storage, cartoon AI-teacher image/avatar

## Deployment Strategy
- **GitHub Pages (Live Demo):** The React + TypeScript frontend builds and deploys automatically via GitHub Actions (`.github/workflows/deploy-pages.yml`) with a built-in standalone Demo Mode (`localStorage`-persisted progress, quizzes, and simulated AI tutor) so visitors can test the full learning journey directly on GitHub Pages.
- **Full-Stack Production:** FastAPI + PostgreSQL + Redis + Grok (xAI) API via Docker Compose (`docker-compose.yml`) or managed container hosting.
