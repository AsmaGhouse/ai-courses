from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.database import get_db
from app.core.rate_limit import rate_limiter
from app.integrations.grok.client import grok_client
from app.models.ai import AIConversation, AIMessage
from app.models.user import User
from app.schemas.tutor import TutorAskRequest, TutorAskResponse
from app.services.course_service import get_lesson_detail

router = APIRouter(prefix="/tutor", tags=["tutor"])


@router.post("/ask", response_model=TutorAskResponse)
async def ask_tutor(
    payload: TutorAskRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rate_limiter.check(
        f"tutor:{current_user.id}",
        limit=settings.AI_USER_DAILY_LIMIT,
        window_seconds=86400,
    )
    lesson = get_lesson_detail(db, payload.lesson_id)
    result = await grok_client.ask_tutor(
        lesson_title=lesson.title,
        objectives=lesson.objectives,
        lesson_excerpt=lesson.content_markdown,
        user_question=payload.question,
    )

    conv = AIConversation(user_id=current_user.id, lesson_id=lesson.id)
    db.add(conv)
    db.flush()
    db.add(
        AIMessage(
            conversation_id=conv.id,
            role="user",
            content=payload.question,
            provider="user",
            model="user",
        )
    )
    db.add(
        AIMessage(
            conversation_id=conv.id,
            role="assistant",
            content=result.content,
            provider=result.provider,
            model=result.model,
            usage_metadata=result.usage,
        )
    )
    db.commit()

    return TutorAskResponse(
        answer=result.content,
        hint=result.hint,
        provider=result.provider,
        model=result.model,
        fallback_used=result.fallback_used,
    )
