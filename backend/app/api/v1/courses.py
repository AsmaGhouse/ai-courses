from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.course import CourseDetail, CourseSummary, EnrollmentResponse, EnrollRequest
from app.services.course_service import (
    enroll_in_course,
    get_course_detail,
    get_user_enrollments,
    list_published_courses,
)

router = APIRouter(tags=["courses"])


@router.get("/courses", response_model=list[CourseSummary])
def list_courses(topic: str | None = Query(default=None), db: Session = Depends(get_db)):
    return list_published_courses(db, topic=topic)


@router.get("/courses/{course_id}", response_model=CourseDetail)
def get_course(course_id: str, db: Session = Depends(get_db)):
    return get_course_detail(db, course_id)


@router.post("/courses/{course_id}/enroll", response_model=EnrollmentResponse, status_code=201)
def enroll(
    course_id: str,
    payload: EnrollRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return enroll_in_course(db, current_user.id, course_id, payload.level_id)


@router.get("/enrollments/me", response_model=list[EnrollmentResponse])
def my_enrollments(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return get_user_enrollments(db, current_user.id)
