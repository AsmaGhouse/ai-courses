from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.errors import bad_request, forbidden, not_found
from app.integrations.grok.client import grok_client
from app.models.course import CourseLevel, Lesson, Module
from app.models.progress import Enrollment, QuizAttempt
from app.models.quiz import Question, Quiz
from app.schemas.quiz import QuestionFeedback


def _get_enrollment_for_quiz(db: Session, user_id: str, quiz: Quiz) -> Enrollment:
    lesson = db.scalar(select(Lesson).where(Lesson.id == quiz.lesson_id))
    module = db.scalar(select(Module).where(Module.id == lesson.module_id))
    level = db.scalar(select(CourseLevel).where(CourseLevel.id == module.level_id))
    enrollment = db.scalar(
        select(Enrollment).where(Enrollment.user_id == user_id, Enrollment.course_id == level.course_id)
    )
    if not enrollment:
        raise forbidden("You must enroll in the course before taking quizzes")
    return enrollment


def start_quiz_attempt(db: Session, user_id: str, quiz_id: str) -> QuizAttempt:
    quiz = db.scalar(select(Quiz).where(Quiz.id == quiz_id, Quiz.published.is_(True)))
    if not quiz:
        raise not_found("Quiz not found")

    enrollment = _get_enrollment_for_quiz(db, user_id, quiz)
    existing_count = (
        db.scalar(
            select(func.count(QuizAttempt.id)).where(
                QuizAttempt.enrollment_id == enrollment.id,
                QuizAttempt.quiz_id == quiz.id,
            )
        )
        or 0
    )
    if existing_count >= quiz.attempt_limit:
        raise bad_request(f"Maximum attempts ({quiz.attempt_limit}) reached for this quiz")

    attempt = QuizAttempt(
        enrollment_id=enrollment.id,
        quiz_id=quiz.id,
        attempt_number=existing_count + 1,
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)
    return attempt


async def submit_quiz_attempt(
    db: Session,
    user_id: str,
    attempt_id: str,
    answers: dict[str, list[str]],
) -> dict:
    attempt = db.scalar(select(QuizAttempt).where(QuizAttempt.id == attempt_id))
    if not attempt:
        raise not_found("Quiz attempt not found")

    enrollment = db.scalar(select(Enrollment).where(Enrollment.id == attempt.enrollment_id))
    if not enrollment or enrollment.user_id != user_id:
        raise forbidden("You do not own this quiz attempt")

    if attempt.submitted_at is not None:
        raise bad_request("This quiz attempt has already been submitted")

    quiz = db.scalar(
        select(Quiz)
        .where(Quiz.id == attempt.quiz_id)
        .options(selectinload(Quiz.questions).selectinload(Question.options))
    )
    if not quiz:
        raise not_found("Quiz not found")

    total_points = 0
    earned_points = 0
    feedback: list[QuestionFeedback] = []
    missed_topics: list[str] = []

    for question in quiz.questions:
        total_points += question.points
        correct_ids = {opt.id for opt in question.options if opt.is_correct}
        selected_ids = set(answers.get(question.id, []))
        is_correct = bool(correct_ids) and selected_ids == correct_ids
        if is_correct:
            earned_points += question.points
        else:
            missed_topics.append(question.prompt[:80])
        feedback.append(
            QuestionFeedback(
                question_id=question.id,
                correct=is_correct,
                explanation=question.explanation,
            )
        )

    score = int((earned_points / total_points) * 100) if total_points > 0 else 0
    passed = score >= quiz.passing_score

    attempt.submitted_answers = answers
    attempt.score = score
    attempt.passed = passed
    attempt.submitted_at = datetime.now(UTC)
    db.commit()
    db.refresh(attempt)

    remediation = None
    if not passed:
        lesson = db.scalar(select(Lesson).where(Lesson.id == quiz.lesson_id))
        remediation = await grok_client.generate_remediation(
            lesson_title=lesson.title if lesson else "Lesson",
            score=score,
            passing_score=quiz.passing_score,
            missed_topics=missed_topics,
        )

    return {
        "id": attempt.id,
        "quiz_id": attempt.quiz_id,
        "attempt_number": attempt.attempt_number,
        "score": attempt.score,
        "passed": attempt.passed,
        "started_at": attempt.started_at,
        "submitted_at": attempt.submitted_at,
        "remediation": remediation,
        "feedback": feedback,
    }
