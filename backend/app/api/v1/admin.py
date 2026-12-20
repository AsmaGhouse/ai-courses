from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.core.database import get_db
from app.core.errors import bad_request, not_found
from app.models.course import Course, CourseLevel
from app.models.user import User
from app.schemas.course import AdminCourseCreate, CourseSummary

router = APIRouter(prefix="/admin", tags=["admin"])


@router.post("/courses", response_model=CourseSummary, status_code=201)
def create_course(
    payload: AdminCourseCreate,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    existing = db.scalar(select(Course).where(Course.slug == payload.slug))
    if existing:
        raise bad_request("Course slug already exists")
    course = Course(
        slug=payload.slug,
        title=payload.title,
        description=payload.description,
        topics=payload.topics,
        status="draft",
        created_by=admin_user.id,
    )
    db.add(course)
    db.flush()
    db.add(CourseLevel(course_id=course.id, name="Beginner", sequence=1, is_default=True))
    db.commit()
    db.refresh(course)
    return course


@router.post("/courses/{course_id}/publish", response_model=CourseSummary)
def publish_course(
    course_id: str,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    course = db.scalar(select(Course).where(Course.id == course_id))
    if not course:
        raise not_found("Course not found")
    course.status = "published"
    course.published_revision += 1
    db.commit()
    db.refresh(course)
    return course
