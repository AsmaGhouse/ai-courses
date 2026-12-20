from datetime import datetime
from pydantic import BaseModel, Field


class CodeExampleResponse(BaseModel):
    id: str
    title: str
    language: str
    source_code: str
    explanation: str
    sequence: int

    model_config = {"from_attributes": True}


class QuizOptionPublic(BaseModel):
    id: str
    text: str

    model_config = {"from_attributes": True}


class QuestionPublic(BaseModel):
    id: str
    type: str
    prompt: str
    points: int
    sequence: int
    options: list[QuizOptionPublic]

    model_config = {"from_attributes": True}


class QuizPublic(BaseModel):
    id: str
    passing_score: int
    attempt_limit: int
    questions: list[QuestionPublic]

    model_config = {"from_attributes": True}


class LessonSummary(BaseModel):
    id: str
    title: str
    sequence: int
    estimated_minutes: int

    model_config = {"from_attributes": True}


class LessonDetail(BaseModel):
    id: str
    module_id: str
    title: str
    sequence: int
    objectives: list[str]
    content_markdown: str
    transcript: str
    estimated_minutes: int
    code_examples: list[CodeExampleResponse]
    quiz: QuizPublic | None = None

    model_config = {"from_attributes": True}


class ModuleSummary(BaseModel):
    id: str
    title: str
    sequence: int
    lessons: list[LessonSummary]

    model_config = {"from_attributes": True}


class CourseLevelSummary(BaseModel):
    id: str
    name: str
    sequence: int
    is_default: bool
    required_score: int
    modules: list[ModuleSummary]

    model_config = {"from_attributes": True}


class CourseSummary(BaseModel):
    id: str
    slug: str
    title: str
    description: str
    topics: list[str]
    status: str

    model_config = {"from_attributes": True}


class CourseDetail(CourseSummary):
    levels: list[CourseLevelSummary]


class EnrollRequest(BaseModel):
    level_id: str | None = None


class EnrollmentResponse(BaseModel):
    id: str
    course_id: str
    selected_level_id: str
    status: str
    enrolled_at: datetime
    completed_at: datetime | None = None

    model_config = {"from_attributes": True}


class AdminCourseCreate(BaseModel):
    slug: str = Field(min_length=2, max_length=120)
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=10)
    topics: list[str] = Field(default_factory=list)
