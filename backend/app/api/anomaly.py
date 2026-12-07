"""Anomaly Detection API router."""
import logging
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.anomaly_service import detect_anomalies
from app.utils.session_store import session_store

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/detect/{session_id}")
async def detect(session_id: str):
    """Run anomaly detection on session data."""
    session_data = session_store.get(session_id)
    if not session_data:
        raise HTTPException(status_code=404, detail="Session not found.")

    anomalies = detect_anomalies(session_data["df"], session_data["mapping"])

    return {
        "success": True,
        "total": len(anomalies),
        "anomalies": anomalies,
        "severity_counts": {
            "critical": sum(1 for a in anomalies if a["severity"] == "critical"),
            "high": sum(1 for a in anomalies if a["severity"] == "high"),
            "medium": sum(1 for a in anomalies if a["severity"] == "medium"),
            "low": sum(1 for a in anomalies if a["severity"] == "low"),
        },
    }
