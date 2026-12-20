import asyncio
import logging
import random
import time
from dataclasses import dataclass

import httpx

from app.core.config import settings
from app.integrations.grok.prompts import REMEDIATION_PROMPT_TEMPLATE, SYSTEM_PROMPT_TEMPLATE

logger = logging.getLogger(__name__)


@dataclass
class GrokResult:
    content: str
    provider: str
    model: str
    fallback_used: bool
    usage: dict | None = None
    hint: str | None = None


class GrokClient:
    """Async Grok (xAI) API client with retries, circuit breaker, and safe fallback."""

    def __init__(self) -> None:
        self._failure_count = 0
        self._circuit_open_until = 0.0
        self._discovered_model: str | None = None

    async def _discover_model(self, base_url: str, api_key: str) -> str | None:
        if self._discovered_model:
            return self._discovered_model
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.get(
                    f"{base_url.rstrip('/')}/models",
                    headers={"Authorization": f"Bearer {api_key}"},
                )
                resp.raise_for_status()
                items = resp.json().get("data", [])
                skip_terms = ("whisper", "tts", "guard", "prompt-guard", "embed", "vision")
                for item in items:
                    mid = item.get("id", "")
                    if mid and not any(t in mid.lower() for t in skip_terms):
                        self._discovered_model = mid
                        logger.info("Auto-discovered active LLM model: %s", mid)
                        return mid
        except Exception as exc:  # noqa: BLE001
            logger.warning("Model auto-discovery failed: %s", exc)
        return None

    def _is_circuit_open(self) -> bool:
        return time.time() < self._circuit_open_until

    def _record_failure(self) -> None:
        self._failure_count += 1
        if self._failure_count >= 3:
            self._circuit_open_until = time.time() + 60.0

    def _record_success(self) -> None:
        self._failure_count = 0
        self._circuit_open_until = 0.0

    async def ask_tutor(
        self,
        lesson_title: str,
        objectives: list[str],
        lesson_excerpt: str,
        user_question: str,
    ) -> GrokResult:
        api_key = (settings.GROQ_API_KEY or settings.XAI_API_KEY or "").strip().strip('"').strip("'")
        if not api_key or api_key == "replace_me":
            return GrokResult(
                content=(
                    f"Let's look at **{lesson_title}** together! "
                    f"Focus on the core idea: {lesson_excerpt[:240]}... "
                    "Try reviewing the code example step by step, and let me know which line feels unclear."
                ),
                provider="fallback",
                model="local-tutor-fallback",
                fallback_used=True,
            )

        if self._is_circuit_open():
            return GrokResult(
                content=(
                    "The AI tutor is temporarily resting due to high load. "
                    f"Review the lesson objectives for {lesson_title} and try again in a minute."
                ),
                provider="fallback",
                model="circuit-breaker-fallback",
                fallback_used=True,
            )

        system_prompt = SYSTEM_PROMPT_TEMPLATE.format(
            lesson_title=lesson_title,
            objectives=", ".join(objectives),
            lesson_excerpt=lesson_excerpt[:1500],
        )

        is_groq = bool(settings.GROQ_API_KEY) or api_key.startswith("gsk_")
        if is_groq:
            base_url = (settings.XAI_BASE_URL or "https://api.groq.com/openai/v1").strip()
            if "api.x.ai" in base_url:
                base_url = "https://api.groq.com/openai/v1"
            configured_model = (settings.GROQ_MODEL or settings.XAI_MODEL or "").strip()
            if not configured_model or configured_model.startswith("grok-"):
                configured_model = self._discovered_model or await self._discover_model(base_url, api_key) or "llama-3.3-70b-versatile"
            model = configured_model
            provider_name = "groq"
        else:
            base_url = (settings.XAI_BASE_URL or "https://api.x.ai/v1").strip()
            model = (settings.XAI_MODEL or self._discovered_model or await self._discover_model(base_url, api_key) or "grok-3-mini").strip()
            provider_name = "grok"

        payload = {
            "model": model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_question},
            ],
            "max_tokens": settings.AI_MAX_OUTPUT_TOKENS,
            "temperature": 0.4,
        }
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }

        endpoint_url = f"{base_url.rstrip('/')}/chat/completions"

        last_exc: Exception | None = None
        last_reason: str | None = None
        is_client_error = False
        for attempt in range(3):
            try:
                async with httpx.AsyncClient(
                    timeout=settings.GROK_REQUEST_TIMEOUT_SECONDS,
                ) as client:
                    resp = await client.post(endpoint_url, json=payload, headers=headers)
                    resp.raise_for_status()
                    data = resp.json()
                    content = data["choices"][0]["message"]["content"]
                    self._record_success()
                    return GrokResult(
                        content=content,
                        provider=provider_name,
                        model=data.get("model", model),
                        fallback_used=False,
                        usage=data.get("usage"),
                    )
            except httpx.HTTPStatusError as exc:
                last_exc = exc
                status_code = exc.response.status_code
                body_preview = exc.response.text[:240]
                last_reason = f"HTTP {status_code}: {body_preview}"
                logger.warning(
                    "LLM API HTTP %s on attempt %s: %s",
                    status_code,
                    attempt + 1,
                    body_preview,
                )
                if status_code == 404 or "model_not_found" in body_preview:
                    self._discovered_model = None
                    fallback_model = await self._discover_model(base_url, api_key)
                    if fallback_model and fallback_model != payload["model"]:
                        payload["model"] = fallback_model
                        model = fallback_model
                        continue
                if 400 <= status_code < 500 and status_code != 429:
                    is_client_error = True
                    break
                await asyncio.sleep((2**attempt) * 0.4 + random.uniform(0, 0.25))
            except Exception as exc:  # noqa: BLE001
                last_exc = exc
                last_reason = f"{type(exc).__name__}: {exc}"
                logger.warning("LLM API attempt %s failed: %s (%s)", attempt + 1, type(exc).__name__, exc)
                await asyncio.sleep((2**attempt) * 0.4 + random.uniform(0, 0.25))

        if not is_client_error:
            self._record_failure()
        logger.error("Grok API exhausted retries: %s", type(last_exc).__name__ if last_exc else "unknown")
        return GrokResult(
            content=(
                f"I couldn't reach the live AI service right now, but here's a quick tip for **{lesson_title}**: "
                "break the code example into small pieces and trace what data flows into each component."
            ),
            provider="fallback",
            model="error-fallback",
            fallback_used=True,
            hint=last_reason if settings.APP_ENV == "local" else None,
        )

    async def generate_remediation(
        self,
        lesson_title: str,
        score: int,
        passing_score: int,
        missed_topics: list[str],
    ) -> str:
        api_key = (settings.GROQ_API_KEY or settings.XAI_API_KEY or "").strip().strip('"').strip("'")
        if not api_key or api_key == "replace_me":
            topics_str = "; ".join(missed_topics) if missed_topics else lesson_title
            return (
                f"You scored {score}% (need {passing_score}%). "
                f"Let's revisit: {topics_str}. Review the code demo and try the quiz again!"
            )

        prompt = REMEDIATION_PROMPT_TEMPLATE.format(
            score=score,
            lesson_title=lesson_title,
            passing_score=passing_score,
            missed_topics="; ".join(missed_topics) or lesson_title,
        )
        res = await self.ask_tutor(
            lesson_title=lesson_title,
            objectives=missed_topics,
            lesson_excerpt=prompt,
            user_question="Please help me understand what I missed so I can retry the quiz.",
        )
        return res.content


grok_client = GrokClient()
