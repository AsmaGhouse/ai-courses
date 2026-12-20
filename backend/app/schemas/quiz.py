from datetime import datetime
from pydantic import BaseModel, Field


class QuizSubmitRequest(BaseModel):
    answers: dict[str, list[str]] = Field(
        description="Mapping of question_id -> list of selected option_ids"
    )


class QuestionFeedback(BaseModel):
    question_id: str
    correct: bool
    explanation: str


class QuizAttemptResponse(BaseModel):
    id: str
    quiz_id: str
    attempt_number: int
    score: int | None
    passed: bool | None
    started_at: datetime
    submitted_at: datetime | None
    remediation: str | None = None
    feedback: list[QuestionFeedback] = Field(default_factory=list)


class LessonCompleteResponse(BaseModel):
    lesson_id: str
    status: str
    progress_percent: int
    course_completed: bool


class CourseProgressResponse(BaseModel):
    course_id: str
    enrollment_id: str
    selected_level_id: str
    completed_lesson_ids: list[str]
    total_lessons: int
    progress_percent: int
    course_completed: bool
    next_lesson_id: str | None
