"""Dashboard API: returns KPIs and chart data for the financial dashboard."""
import logging
from fastapi import APIRouter, HTTPException, Query
from app.services.data_processor import compute_kpis
from app.services.financial_calculator import (
    calculate_revenue_trends,
    calculate_category_breakdown,
    calculate_cashflow,
    calculate_growth_rates,
    get_top_n,
)
from app.utils.session_store import session_store

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/kpis/{session_id}")
async def get_kpis(session_id: str):
    """Get financial KPIs for a session."""
    data = session_store.get(session_id)
    if not data:
        raise HTTPException(status_code=404, detail="Session not found.")

    kpis = compute_kpis(data["df"], data["mapping"])
    return {"success": True, "kpis": kpis}


@router.get("/charts/{session_id}")
async def get_chart_data(session_id: str):
    """Get all chart data for the dashboard."""
    data = session_store.get(session_id)
    if not data:
        raise HTTPException(status_code=404, detail="Session not found.")

    df = data["df"]
    mapping = data["mapping"]

    return {
        "success": True,
        "revenue_trend": calculate_revenue_trends(df, mapping),
        "expense_categories": calculate_category_breakdown(df, mapping, "expenses"),
        "revenue_categories": calculate_category_breakdown(df, mapping, "revenue"),
        "cashflow": calculate_cashflow(df, mapping),
        "growth_rates": calculate_growth_rates(df, mapping),
        "top_revenue": get_top_n(df, mapping, "revenue", 5),
        "top_expenses": get_top_n(df, mapping, "expenses", 5),
    }


@router.get("/summary/{session_id}")
async def get_dataset_summary(session_id: str):
    """Get metadata summary about the loaded dataset."""
    data = session_store.get(session_id)
    if not data:
        raise HTTPException(status_code=404, detail="Session not found.")

    df = data["df"]
    mapping = data["mapping"]
    date_col = mapping.get("date")

    date_range = {}
    if date_col and date_col in df.columns:
        date_range = {
            "start": str(df[date_col].min().date()) if df[date_col].notna().any() else None,
            "end": str(df[date_col].max().date()) if df[date_col].notna().any() else None,
        }

    return {
        "success": True,
        "filename": data.get("filename"),
        "row_count": len(df),
        "columns": list(df.columns),
        "column_mapping": mapping,
        "date_range": date_range,
        "has_revenue": bool(mapping.get("revenue")),
        "has_expenses": bool(mapping.get("expenses")),
        "has_profit": bool(mapping.get("profit")),
        "has_categories": bool(mapping.get("category")),
    }
