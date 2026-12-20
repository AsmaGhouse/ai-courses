from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.errors import bad_request, forbidden, not_found
from app.models.course import Course, CourseLevel, Lesson, Module
from app.models.progress import Enrollment, LessonProgress


def list_published_courses(db: Session, topic: str | None = None) -> list[Course]:
    stmt = select(Course).where(Course.status == "published").order_by(Course.created_at.desc())
    courses = list(db.scalars(stmt).all())
    if topic:
        t = topic.strip().lower()
        courses = [c for c in courses if any(t in top.lower() for top in (c.topics or []))]
    return courses


def get_course_detail(db: Session, course_id: str) -> Course:
    stmt = (
        select(Course)
        .where(Course.id == course_id, Course.status == "published")
        .options(
            selectinload(Course.levels)
            .selectinload(CourseLevel.modules)
            .selectinload(Module.lessons)
        )
    )
    course = db.scalar(stmt)
    if not course:
        raise not_found("Course not found")
    return course


def enroll_in_course(db: Session, user_id: str, course_id: str, level_id: str | None) -> Enrollment:
    course = get_course_detail(db, course_id)
    existing = db.scalar(
        select(Enrollment).where(Enrollment.user_id == user_id, Enrollment.course_id == course_id)
    )
    if existing:
        if level_id and any(lvl.id == level_id for lvl in course.levels):
            existing.selected_level_id = level_id
            db.commit()
            db.refresh(existing)
        return existing

    target_level = None
    if level_id:
        target_level = next((lvl for lvl in course.levels if lvl.id == level_id), None)
    if not target_level:
        target_level = next((lvl for lvl in course.levels if lvl.is_default), None)
    if not target_level and course.levels:
        target_level = course.levels[0]
    if not target_level:
        raise bad_request("Course has no available levels")

    enrollment = Enrollment(
        user_id=user_id,
        course_id=course.id,
        selected_level_id=target_level.id,
        status="active",
    )
    db.add(enrollment)
    db.commit()
    db.refresh(enrollment)
    return enrollment


def get_user_enrollments(db: Session, user_id: str) -> list[Enrollment]:
    stmt = (
        select(Enrollment)
        .where(Enrollment.user_id == user_id)
        .order_by(Enrollment.enrolled_at.desc())
    )
    return list(db.scalars(stmt).all())


def get_lesson_detail(db: Session, lesson_id: str) -> Lesson:
    stmt = (
        select(Lesson)
        .where(Lesson.id == lesson_id, Lesson.status == "published")
        .options(
            selectinload(Lesson.code_examples),
            selectinload(Lesson.quiz),
        )
    )
    lesson = db.scalar(stmt)
    if not lesson:
        raise not_found("Lesson not found")
    return lesson


def get_course_progress(db: Session, user_id: str, course_id: str) -> dict:
    enrollment = db.scalar(
        select(Enrollment).where(Enrollment.user_id == user_id, Enrollment.course_id == course_id)
    )
    if not enrollment:
        raise forbidden("You are not enrolled in this course")

    level = db.scalar(
        select(CourseLevel)
        .where(CourseLevel.id == enrollment.selected_level_id)
        .options(selectinload(CourseLevel.modules).selectinload(Module.lessons))
    )
    if not level:
        raise not_found("Selected level not found")

    ordered_lessons: list[Lesson] = []
    for mod in level.modules:
        for les in mod.lessons:
            if les.status == "published":
                ordered_lessons.append(les)

    lesson_ids = [les.id for les in ordered_lessons]
    completed_rows = list(
        db.scalars(
            select(LessonProgress).where(
                LessonProgress.enrollment_id == enrollment.id,
                LessonProgress.status == "completed",
                LessonProgress.lesson_id.in_(lesson_ids) if lesson_ids else False,
            )
        ).all()
    )
    completed_ids = {row.lesson_id for row in completed_rows}
    total = len(ordered_lessons)
    pct = int((len(completed_ids) / total) * 100) if total > 0 else 0
    next_lesson = next((les.id for les in ordered_lessons if les.id not in completed_ids), None)

    return {
        "course_id": course_id,
        "enrollment_id": enrollment.id,
        "selected_level_id": enrollment.selected_level_id,
        "completed_lesson_ids": list(completed_ids),
        "total_lessons": total,
        "progress_percent": pct,
        "course_completed": enrollment.status == "completed" or (total > 0 and len(completed_ids) == total),
        "next_lesson_id": next_lesson,
    }


def mark_lesson_complete(db: Session, user_id: str, lesson_id: str) -> dict:
    lesson = get_lesson_detail(db, lesson_id)
    module = db.scalar(select(Module).where(Module.id == lesson.module_id))
    level = db.scalar(select(CourseLevel).where(CourseLevel.id == module.level_id))
    enrollment = db.scalar(
        select(Enrollment).where(Enrollment.user_id == user_id, Enrollment.course_id == level.course_id)
    )
    if not enrollment:
        raise forbidden("You must enroll in this course before completing lessons")

    progress = db.scalar(
        select(LessonProgress).where(
            LessonProgress.enrollment_id == enrollment.id,
            LessonProgress.lesson_id == lesson_id,
        )
    )
    now = datetime.now(UTC)
    if not progress:
        progress = LessonProgress(
            enrollment_id=enrollment.id,
            lesson_id=lesson_id,
            status="completed",
            completed_at=now,
        )
        db.add(progress)
    else:
        progress.status = "completed"
        progress.completed_at = now
    db.commit()

    course_prog = get_course_progress(db, user_id, level.course_id)
    if course_prog["course_completed"] and enrollment.status != "completed":
        enrollment.status = "completed"
        enrollment.completed_at = now
        db.commit()

    return {
        "lesson_id": lesson_id,
        "status": "completed",
        "progress_percent": course_prog["progress_percent"],
        "course_completed": course_prog["course_completed"],
    }
