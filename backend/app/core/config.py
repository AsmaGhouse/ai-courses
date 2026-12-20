from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_ENV: str = "local"
    APP_NAME: str = "AI Learning Platform"
    API_V1_PREFIX: str = "/api/v1"
    SECRET_KEY: str = "dev-secret-key-change-in-production-at-least-32-chars"
    DATABASE_URL: str = "sqlite+pysqlite:///./dev.db"
    REDIS_URL: str = "redis://localhost:6379/0"
    FRONTEND_ORIGIN: str = "http://localhost:5173"

    XAI_API_KEY: str = ""
    XAI_BASE_URL: str = "https://api.x.ai/v1"
    XAI_MODEL: str = "grok-3-mini"
    GROK_REQUEST_TIMEOUT_SECONDS: int = 30
    AI_MAX_OUTPUT_TOKENS: int = 1200
    AI_USER_DAILY_LIMIT: int = 50

    ACCESS_TOKEN_TTL_MINUTES: int = 15
    REFRESH_TOKEN_TTL_DAYS: int = 14
    COOKIE_SECURE: bool = False
    COOKIE_SAMESITE: str = "lax"


settings = Settings()
