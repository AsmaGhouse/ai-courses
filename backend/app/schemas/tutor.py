from pydantic import BaseModel, Field


class TutorAskRequest(BaseModel):
    lesson_id: str
    question: str = Field(min_length=2, max_length=4000)


class TutorAskResponse(BaseModel):
    answer: str
    hint: str | None = None
    provider: str
    model: str
    fallback_used: bool = False
