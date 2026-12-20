import time
from collections import defaultdict, deque

from app.core.errors import rate_limited


class InMemoryRateLimiter:
    """Sliding-window rate limiter with Redis-compatible interface for local/test use."""

    def __init__(self) -> None:
        self._buckets: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str, limit: int, window_seconds: int) -> None:
        now = time.time()
        bucket = self._buckets[key]
        cutoff = now - window_seconds
        while bucket and bucket[0] < cutoff:
            bucket.popleft()
        if len(bucket) >= limit:
            raise rate_limited()
        bucket.append(now)


rate_limiter = InMemoryRateLimiter()
