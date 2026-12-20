from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models.course import CodeExample, Course, CourseLevel, Lesson, Module
from app.models.quiz import AnswerOption, Question, Quiz
from app.models.user import User


def seed_database(db: Session) -> None:
    Base.metadata.create_all(bind=engine)

    admin = db.scalar(select(User).where(User.email == "admin@ailearn.dev"))
    if not admin:
        admin = User(
            email="admin@ailearn.dev",
            password_hash=hash_password("AdminPass123!"),
            display_name="Course Author",
            role="admin",
        )
        db.add(admin)

    learner = db.scalar(select(User).where(User.email == "learner@ailearn.dev"))
    if not learner:
        learner = User(
            email="learner@ailearn.dev",
            password_hash=hash_password("LearnerPass123!"),
            display_name="Alex Learner",
            role="learner",
        )
        db.add(learner)
    db.flush()

    existing_course = db.scalar(select(Course).where(Course.slug == "react-interactive-mastery"))
    if existing_course:
        db.commit()
        return

    course = Course(
        slug="react-interactive-mastery",
        title="React Interactive Mastery",
        description=(
            "Learn modern React from components and JSX to state, hooks, and data fetching "
            "with guided AI teacher lessons, copyable code demos, and adaptive quizzes."
        ),
        topics=["React", "TypeScript", "Frontend", "Hooks"],
        status="published",
        created_by=admin.id,
    )
    db.add(course)
    db.flush()

    beginner = CourseLevel(
        course_id=course.id,
        name="Beginner",
        sequence=1,
        is_default=True,
        required_score=70,
    )
    intermediate = CourseLevel(
        course_id=course.id,
        name="Intermediate",
        sequence=2,
        is_default=False,
        required_score=75,
    )
    db.add_all([beginner, intermediate])
    db.flush()

    mod1 = Module(level_id=beginner.id, title="Module 1: Components & JSX", sequence=1)
    mod2 = Module(level_id=intermediate.id, title="Module 2: Effects & Custom Hooks", sequence=1)
    db.add_all([mod1, mod2])
    db.flush()

    lesson1 = Lesson(
        module_id=mod1.id,
        title="1.1 Your First React Component & JSX",
        sequence=1,
        objectives=[
            "Understand what a React function component is",
            "Write valid JSX with dynamic expressions",
            "Pass and render props safely",
        ],
        content_markdown=(
            "React apps are built from reusable **components**—JavaScript functions that return UI.\n\n"
            "Inside a component, you write **JSX**, which looks like HTML but lets you embed JavaScript "
            "expressions inside curly braces `{}`."
        ),
        transcript=(
            "Welcome! Today we are building your very first React component. "
            "Think of a component like a custom HTML tag powered by a JavaScript function. "
            "Using JSX, we can pass a name prop and render a personalized greeting."
        ),
        estimated_minutes=8,
    )
    lesson2 = Lesson(
        module_id=mod1.id,
        title="1.2 Interactive State with useState",
        sequence=2,
        objectives=[
            "Initialize local component state with useState",
            "Update state immutably on user events",
        ],
        content_markdown=(
            "Props flow into a component from its parent, while **state** is data managed inside the component.\n\n"
            "`const [count, setCount] = useState(0)` gives you the current value and a setter function "
            "that triggers a re-render."
        ),
        transcript=(
            "Now let's make our UI interactive! With the useState hook, React remembers values between renders "
            "and automatically updates the screen whenever you call the state setter."
        ),
        estimated_minutes=10,
    )
    lesson3 = Lesson(
        module_id=mod2.id,
        title="2.1 Side Effects & useEffect",
        sequence=1,
        objectives=[
            "Synchronize components with external systems using useEffect",
            "Use dependency arrays to control when effects run",
        ],
        content_markdown=(
            "`useEffect` lets you run side effects after React updates the DOM—such as fetching data "
            "or subscribing to browser events.\n\nAlways specify a dependency array to avoid infinite loops."
        ),
        transcript=(
            "In Intermediate React, we connect components to external APIs and timers using useEffect, "
            "and keep them predictable with clean dependency arrays."
        ),
        estimated_minutes=12,
    )
    db.add_all([lesson1, lesson2, lesson3])
    db.flush()

    db.add_all(
        [
            CodeExample(
                lesson_id=lesson1.id,
                title="GreetingCard.tsx",
                language="tsx",
                source_code=(
                    "type GreetingProps = { name: string };\n\n"
                    "export function GreetingCard({ name }: GreetingProps) {\n"
                    "  return (\n"
                    "    <div className=\"rounded-xl border p-4\">\n"
                    "      <h2>Hello, {name}!</h2>\n"
                    "      <p>Welcome to React.</p>\n"
                    "    </div>\n"
                    "  );\n"
                    "}"
                ),
                explanation="Curly braces {name} evaluate the prop inside JSX.",
                sequence=1,
            ),
            CodeExample(
                lesson_id=lesson2.id,
                title="CounterButton.tsx",
                language="tsx",
                source_code=(
                    "import { useState } from 'react';\n\n"
                    "export function CounterButton() {\n"
                    "  const [count, setCount] = useState(0);\n"
                    "  return (\n"
                    "    <button onClick={() => setCount((c) => c + 1)}>\n"
                    "      Clicked {count} times\n"
                    "    </button>\n"
                    "  );\n"
                    "}"
                ),
                explanation="Functional updates (c => c + 1) safely compute the next state.",
                sequence=1,
            ),
            CodeExample(
                lesson_id=lesson3.id,
                title="DocumentTitleSync.tsx",
                language="tsx",
                source_code=(
                    "import { useEffect } from 'react';\n\n"
                    "export function DocumentTitleSync({ title }: { title: string }) {\n"
                    "  useEffect(() => {\n"
                    "    document.title = title;\n"
                    "  }, [title]);\n"
                    "  return <p>Synced title: {title}</p>;\n"
                    "}"
                ),
                explanation="The effect only re-runs when `title` changes.",
                sequence=1,
            ),
        ]
    )

    for lesson, q_prompt, opts, expl in [
        (
            lesson1,
            "What syntax allows you to embed a JavaScript expression inside JSX?",
            [("Curly braces { }", True), ("Double quotes \" \"", False), ("Square brackets [ ]", False)],
            "JSX uses curly braces {} to evaluate JavaScript expressions.",
        ),
        (
            lesson2,
            "What does calling the setter function from useState do?",
            [
                ("Updates state and schedules a re-render", True),
                ("Mutates the DOM directly without re-rendering", False),
                ("Resets all parent props", False),
            ],
            "Calling the useState setter schedules a component re-render with the new state.",
        ),
        (
            lesson3,
            "Why do we pass a dependency array to useEffect?",
            [
                ("To control which value changes re-run the effect", True),
                ("To compile TypeScript faster", False),
                ("To prevent JSX from rendering", False),
            ],
            "The dependency array tells React to re-run the effect only when listed dependencies change.",
        ),
    ]:
        quiz = Quiz(lesson_id=lesson.id, passing_score=70, attempt_limit=5, published=True)
        db.add(quiz)
        db.flush()
        question = Question(
            quiz_id=quiz.id,
            type="single_choice",
            prompt=q_prompt,
            explanation=expl,
            points=1,
            sequence=1,
        )
        db.add(question)
        db.flush()
        for text, is_correct in opts:
            db.add(AnswerOption(question_id=question.id, text=text, is_correct=is_correct))

    db.commit()


if __name__ == "__main__":
    with SessionLocal() as session:
        seed_database(session)
        print("Seeded AI Learning Platform database successfully.")
