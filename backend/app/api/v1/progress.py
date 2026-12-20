from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.quiz import CourseProgressResponse
from app.services.course_service import get_course_progress

router = APIRouter(prefix="/progress", tags=["progress"])


@router.get("/course/{course_id}", response_model=CourseProgressResponse)
def course_progress(
    course_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_course_progress(db, current_user.id, course_id)
