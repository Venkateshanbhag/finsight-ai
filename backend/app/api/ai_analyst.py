"""AI Analyst API router."""
import logging
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from app.services.ai_service import get_ai_service, SUGGESTED_QUESTIONS
from app.utils.session_store import session_store

logger = logging.getLogger(__name__)
router = APIRouter()

# In-memory conversation histories keyed by session_id
_conversations: dict = {}


class QuestionRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=1000)
    session_id: str


@router.post("/ask")
async def ask_question(request: QuestionRequest):
    """Ask the AI analyst a financial question."""
    # Sanitize input
    question = request.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    session_data = session_store.get(request.session_id)
    df = session_data["df"] if session_data else None
    mapping = session_data["mapping"] if session_data else {}

    history = _conversations.get(request.session_id, [])

    service = get_ai_service()
    result = service.answer_question(question, df, mapping, history)

    # Update history
    history.append({"role": "user", "content": question})
    history.append({"role": "assistant", "content": result["answer"]})
    _conversations[request.session_id] = history[-20:]  # keep last 20 messages

    return {
        "success": True,
        "answer": result["answer"],
        "data_used": result["data_used"],
        "sources": result["sources"],
    }


@router.get("/history/{session_id}")
async def get_history(session_id: str):
    """Get conversation history for a session."""
    return {
        "success": True,
        "history": _conversations.get(session_id, []),
    }


@router.delete("/history/{session_id}")
async def clear_history(session_id: str):
    """Clear conversation history."""
    _conversations.pop(session_id, None)
    return {"success": True, "message": "Conversation cleared."}


@router.get("/suggested-questions")
async def get_suggested_questions():
    """Return suggested questions for the AI analyst."""
    return {"success": True, "questions": SUGGESTED_QUESTIONS}


@router.get("/insight/{session_id}")
async def get_daily_insight(session_id: str):
    """Generate a daily financial insight from the loaded data."""
    session_data = session_store.get(session_id)
    df = session_data["df"] if session_data else None
    mapping = session_data["mapping"] if session_data else {}

    service = get_ai_service()
    insight = service.generate_daily_insight(df, mapping)

    return {"success": True, "insight": insight}
