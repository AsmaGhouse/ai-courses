import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.main import app
from scripts.seed import seed_database


@pytest.fixture()
def client():
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    with TestingSessionLocal() as db:
        seed_database(db)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def test_health(client: TestClient):
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


def test_register_login_and_generic_error(client: TestClient):
    reg = client.post(
        "/api/v1/auth/register",
        json={"email": "new@example.com", "password": "Password123!", "display_name": "New User"},
    )
    assert reg.status_code == 201
    assert reg.json()["user"]["role"] == "learner"

    bad = client.post(
        "/api/v1/auth/login",
        json={"email": "new@example.com", "password": "wrong-password"},
    )
    assert bad.status_code == 401
    assert "Invalid email or password" in bad.json()["detail"]["message"]


def test_full_learning_flow_and_quiz_security(client: TestClient):
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "learner@ailearn.dev", "password": "LearnerPass123!"},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    courses = client.get("/api/v1/courses").json()
    assert len(courses) >= 1
    course_id = courses[0]["id"]

    enroll = client.post(f"/api/v1/courses/{course_id}/enroll", json={}, headers=headers)
    assert enroll.status_code == 201

    detail = client.get(f"/api/v1/courses/{course_id}").json()
    lesson_id = detail["levels"][0]["modules"][0]["lessons"][0]["id"]

    lesson = client.get(f"/api/v1/lessons/{lesson_id}", headers=headers).json()
    quiz = lesson["quiz"]
    # Verify answer keys are never leaked to learners
    for opt in quiz["questions"][0]["options"]:
        assert "is_correct" not in opt

    attempt = client.post(f"/api/v1/quizzes/{quiz['id']}/attempts", headers=headers).json()
    wrong_opt_id = quiz["questions"][0]["options"][1]["id"]
    submit = client.post(
        f"/api/v1/quiz-attempts/{attempt['id']}/submit",
        json={"answers": {quiz["questions"][0]["id"]: [wrong_opt_id]}},
        headers=headers,
    ).json()
    assert submit["passed"] is False
    assert submit["remediation"]

    tutor = client.post(
        "/api/v1/tutor/ask",
        json={"lesson_id": lesson_id, "question": "How does JSX work?"},
        headers=headers,
    )
    assert tutor.status_code == 200
    assert tutor.json()["answer"]

    complete = client.post(f"/api/v1/lessons/{lesson_id}/complete", headers=headers)
    assert complete.status_code == 200
    assert complete.json()["status"] == "completed"


def test_admin_route_rejects_learner(client: TestClient):
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "learner@ailearn.dev", "password": "LearnerPass123!"},
    )
    token = login.json()["access_token"]
    resp = client.post(
        "/api/v1/admin/courses",
        json={"slug": "python-101", "title": "Python 101", "description": "Learn Python basics"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 403
