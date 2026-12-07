"""Forecasting API router."""
import logging
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.forecasting_service import run_forecast, AVAILABLE_MODELS
from app.utils.session_store import session_store

logger = logging.getLogger(__name__)
router = APIRouter()


class ForecastRequest(BaseModel):
    session_id: str
    target: str = "revenue"  # revenue, expenses, profit
    model: str = "linear_regression"
    periods: int = 6


@router.post("/run")
async def run_forecasting(request: ForecastRequest):
    """Run financial forecasting."""
    if request.target not in ["revenue", "expenses", "profit"]:
        raise HTTPException(status_code=400, detail="Target must be: revenue, expenses, or profit")

    if request.model not in AVAILABLE_MODELS:
        raise HTTPException(status_code=400, detail=f"Unknown model. Available: {list(AVAILABLE_MODELS.keys())}")

    if not (1 <= request.periods <= 24):
        raise HTTPException(status_code=400, detail="Forecast periods must be between 1 and 24.")

    session_data = session_store.get(request.session_id)
    if not session_data:
        raise HTTPException(status_code=404, detail="Session not found.")

    result = run_forecast(
        session_data["df"],
        session_data["mapping"],
        target_role=request.target,
        model_type=request.model,
        forecast_periods=request.periods,
    )

    if not result.get("available"):
        raise HTTPException(status_code=422, detail=result.get("error", "Forecasting not available."))

    return {"success": True, **result}


@router.get("/models")
async def list_models():
    """List available forecasting models."""
    return {"success": True, "models": AVAILABLE_MODELS}
