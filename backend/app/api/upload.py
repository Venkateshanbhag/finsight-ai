"""
File upload API router.
Validates, saves, and processes uploaded financial files.
"""
import logging
import os
import uuid
from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.services.data_processor import (
    auto_detect_columns,
    clean_dataframe,
    compute_kpis,
    get_dataframe_summary,
    read_file,
)
from app.utils.session_store import session_store

logger = logging.getLogger(__name__)
router = APIRouter()
settings = get_settings()

ALLOWED_EXTENSIONS = {".csv", ".xlsx", ".xls", ".pdf"}
MAX_SIZE_BYTES = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024


@router.post("/file")
async def upload_file(file: UploadFile = File(...)):
    """Upload and process a financial file (CSV, Excel, PDF)."""
    # Validate extension
    suffix = Path(file.filename).suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {suffix}. Allowed: {', '.join(ALLOWED_EXTENSIONS)}",
        )

    # Read content and check size
    content = await file.read()
    if len(content) > MAX_SIZE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File too large. Maximum size: {settings.MAX_UPLOAD_SIZE_MB}MB",
        )

    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    # Save file
    upload_dir = Path(settings.UPLOAD_DIR)
    upload_dir.mkdir(exist_ok=True)
    unique_name = f"{uuid.uuid4().hex}{suffix}"
    file_path = upload_dir / unique_name

    with open(file_path, "wb") as f:
        f.write(content)

    # Process file
    file_type = suffix.lstrip(".")
    if file_type == "xls":
        file_type = "xlsx"

    try:
        df = read_file(str(file_path), file_type)

        if df is None or df.empty:
            raise ValueError("The file contains no data.")

        if len(df.columns) < 2:
            raise ValueError("File must contain at least 2 columns.")

        # Auto-detect columns
        mapping = auto_detect_columns(df)

        # Clean data
        df_clean = clean_dataframe(df, mapping)

        # Store in session
        session_id = session_store.store(df_clean, mapping, file.filename)

        # Get summary
        summary = get_dataframe_summary(df_clean)

        # Compute KPIs
        kpis = compute_kpis(df_clean, mapping)

        return {
            "success": True,
            "session_id": session_id,
            "filename": file.filename,
            "file_type": file_type,
            "file_size": len(content),
            "row_count": len(df_clean),
            "column_count": len(df_clean.columns),
            "column_mapping": mapping,
            "summary": summary,
            "kpis": kpis,
        }

    except ValueError as e:
        # Clean up file on error
        if file_path.exists():
            os.remove(file_path)
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        if file_path.exists():
            os.remove(file_path)
        logger.error(f"File processing error: {e}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to process file: {str(e)}",
        )


@router.post("/map-columns/{session_id}")
async def map_columns(session_id: str, mapping: dict):
    """Allow user to manually set column mapping."""
    data = session_store.get(session_id)
    if not data:
        raise HTTPException(status_code=404, detail="Session not found. Please re-upload your file.")

    df = data["df"]

    # Validate mapping
    for role, col in mapping.items():
        if col and col != "__computed__" and col not in df.columns:
            raise HTTPException(
                status_code=400,
                detail=f"Column '{col}' not found in dataset. Available: {list(df.columns)}",
            )

    # Re-clean with new mapping
    df_clean = clean_dataframe(df, mapping)
    session_store.update(session_id, df_clean, mapping)

    kpis = compute_kpis(df_clean, mapping)

    return {
        "success": True,
        "column_mapping": mapping,
        "kpis": kpis,
    }


@router.get("/session/{session_id}")
async def get_session_info(session_id: str):
    """Get current session data info."""
    data = session_store.get(session_id)
    if not data:
        raise HTTPException(status_code=404, detail="Session not found.")

    return {
        "session_id": session_id,
        "filename": data.get("filename"),
        "row_count": len(data["df"]),
        "columns": list(data["df"].columns),
        "column_mapping": data["mapping"],
        "created_at": data.get("created_at"),
    }


@router.delete("/session/{session_id}")
async def clear_session(session_id: str):
    """Clear a session."""
    session_store.delete(session_id)
    return {"success": True, "message": "Session cleared."}


@router.get("/demo")
async def load_demo_data():
    """Load the built-in demo dataset."""
    demo_path = Path(__file__).parent.parent.parent / "data" / "sample_financial_data.csv"

    if not demo_path.exists():
        raise HTTPException(status_code=404, detail="Demo dataset not found.")

    try:
        from app.services.data_processor import read_file, auto_detect_columns, clean_dataframe, compute_kpis, get_dataframe_summary
        df = read_file(str(demo_path), "csv")
        mapping = auto_detect_columns(df)
        df_clean = clean_dataframe(df, mapping)
        session_id = session_store.store(df_clean, mapping, "sample_financial_data.csv")
        summary = get_dataframe_summary(df_clean)
        kpis = compute_kpis(df_clean, mapping)

        return {
            "success": True,
            "session_id": session_id,
            "filename": "sample_financial_data.csv",
            "file_type": "csv",
            "row_count": len(df_clean),
            "column_mapping": mapping,
            "summary": summary,
            "kpis": kpis,
        }
    except Exception as e:
        logger.error(f"Demo data load failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to load demo data: {str(e)}")
