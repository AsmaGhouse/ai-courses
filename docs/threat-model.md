# Threat Model Summary

| Threat | Control |
|---|---|
| API key exposure | `XAI_API_KEY` is server-only; never exposed in Vite env or browser responses |
| Account takeover | `bcrypt` password hashing, generic login errors, rate limiting, `HttpOnly` cookies |
| IDOR / Broken Access Control | Ownership verified on every enrollment, progress, and quiz attempt query |
| Quiz answer key leakage | `AnswerOption.is_correct` is omitted from learner Pydantic schemas |
| Prompt injection | Learner messages are isolated as untrusted user content with strict system instructions |
| Provider outage | Grok client uses timeouts, retries, circuit breaker, and graceful text fallback |
