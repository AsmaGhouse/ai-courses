from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.quiz import QuizAttemptResponse, QuizSubmitRequest
from app.services.quiz_service import start_quiz_attempt, submit_quiz_attempt

router = APIRouter(tags=["quizzes"])


@router.post("/quizzes/{quiz_id}/attempts", response_model=QuizAttemptResponse, status_code=201)
def create_attempt(
    quiz_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    attempt = start_quiz_attempt(db, current_user.id, quiz_id)
    return QuizAttemptResponse(
        id=attempt.id,
        quiz_id=attempt.quiz_id,
        attempt_number=attempt.attempt_number,
        score=attempt.score,
        passed=attempt.passed,
        started_at=attempt.started_at,
        submitted_at=attempt.submitted_at,
    )


@router.post("/quiz-attempts/{attempt_id}/submit", response_model=QuizAttemptResponse)
async def submit_attempt(
    attempt_id: str,
    payload: QuizSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return await submit_quiz_attempt(db, current_user.id, attempt_id, payload.answers)
