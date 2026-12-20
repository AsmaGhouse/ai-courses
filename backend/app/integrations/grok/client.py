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


class GrokClient:
    """Async Grok (xAI) API client with retries, circuit breaker, and safe fallback."""

    def __init__(self) -> None:
        self._failure_count = 0
        self._circuit_open_until = 0.0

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
        if not settings.XAI_API_KEY or settings.XAI_API_KEY == "replace_me":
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

        payload = {
            "model": settings.XAI_MODEL,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_question},
            ],
            "max_tokens": settings.AI_MAX_OUTPUT_TOKENS,
            "temperature": 0.4,
        }
        headers = {
            "Authorization": f"Bearer {settings.XAI_API_KEY}",
            "Content-Type": "application/json",
        }

        last_exc: Exception | None = None
        for attempt in range(3):
            try:
                async with httpx.AsyncClient(
                    base_url=settings.XAI_BASE_URL,
                    timeout=settings.GROK_REQUEST_TIMEOUT_SECONDS,
                ) as client:
                    resp = await client.post("/chat/completions", json=payload, headers=headers)
                    resp.raise_for_status()
                    data = resp.json()
                    content = data["choices"][0]["message"]["content"]
                    self._record_success()
                    return GrokResult(
                        content=content,
                        provider="grok",
                        model=data.get("model", settings.XAI_MODEL),
                        fallback_used=False,
                        usage=data.get("usage"),
                    )
            except Exception as exc:  # noqa: BLE001
                last_exc = exc
                logger.warning("Grok API attempt %s failed: %s", attempt + 1, type(exc).__name__)
                await asyncio.sleep((2**attempt) * 0.4 + random.uniform(0, 0.25))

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
        )

    async def generate_remediation(
        self,
        lesson_title: str,
        score: int,
        passing_score: int,
        missed_topics: list[str],
    ) -> str:
        if not settings.XAI_API_KEY or settings.XAI_API_KEY == "replace_me":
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
