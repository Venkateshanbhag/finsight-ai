"""
Financial calculator service: derives analytics from cleaned DataFrames.
All numbers come from actual data — no fabrication.
"""
import logging
from typing import Optional
import pandas as pd
import numpy as np

logger = logging.getLogger(__name__)


def calculate_revenue_trends(df: pd.DataFrame, mapping: dict) -> list[dict]:
    """Calculate revenue and expense trends by month."""
    date_col = mapping.get("date")
    rev_col = mapping.get("revenue")
    exp_col = mapping.get("expenses")

    if not date_col or date_col not in df.columns:
        return []

    df_copy = df.copy()
    df_copy["_period"] = df_copy[date_col].dt.to_period("M")

    agg_dict = {}
    if rev_col and rev_col in df_copy.columns:
        agg_dict["revenue"] = (rev_col, "sum")
    if exp_col and exp_col in df_copy.columns:
        agg_dict["expenses"] = (exp_col, "sum")

    if not agg_dict:
        return []

    grouped = df_copy.groupby("_period").agg(**agg_dict).reset_index()
    grouped["_period"] = grouped["_period"].astype(str)

    result = []
    for _, row in grouped.iterrows():
        entry = {"period": row["_period"]}
        if "revenue" in grouped.columns:
            entry["revenue"] = round(float(row.get("revenue", 0)), 2)
        if "expenses" in grouped.columns:
            entry["expenses"] = round(float(row.get("expenses", 0)), 2)
        if "revenue" in entry and "expenses" in entry:
            entry["profit"] = round(entry["revenue"] - entry["expenses"], 2)
        result.append(entry)

    return result


def calculate_category_breakdown(df: pd.DataFrame, mapping: dict, value_col_role: str = "expenses") -> list[dict]:
    """Calculate breakdown by category for a given value column role."""
    cat_col = mapping.get("category")
    val_col = mapping.get(value_col_role)

    if not cat_col or cat_col not in df.columns:
        return []
    if not val_col or val_col not in df.columns:
        return []

    grouped = df.groupby(cat_col)[val_col].sum().reset_index()
    grouped = grouped[grouped[val_col] > 0].sort_values(val_col, ascending=False)

    total = grouped[val_col].sum()
    result = []
    for _, row in grouped.iterrows():
        result.append({
            "category": str(row[cat_col]),
            "value": round(float(row[val_col]), 2),
            "percentage": round(float(row[val_col] / total * 100), 2) if total > 0 else 0,
        })

    return result


def calculate_cashflow(df: pd.DataFrame, mapping: dict) -> list[dict]:
    """Calculate cumulative cash flow over time."""
    date_col = mapping.get("date")
    rev_col = mapping.get("revenue")
    exp_col = mapping.get("expenses")

    if not date_col or date_col not in df.columns:
        return []

    df_copy = df.copy()
    df_copy["_period"] = df_copy[date_col].dt.to_period("M")

    agg_dict = {}
    if rev_col and rev_col in df_copy.columns:
        agg_dict["revenue"] = (rev_col, "sum")
    if exp_col and exp_col in df_copy.columns:
        agg_dict["expenses"] = (exp_col, "sum")

    if not agg_dict:
        return []

    grouped = df_copy.groupby("_period").agg(**agg_dict).reset_index()
    grouped["_period"] = grouped["_period"].astype(str)

    running_cashflow = 0.0
    result = []
    for _, row in grouped.iterrows():
        rev = float(row.get("revenue", 0))
        exp = float(row.get("expenses", 0))
        net = rev - exp
        running_cashflow += net
        result.append({
            "period": row["_period"],
            "net_cashflow": round(net, 2),
            "cumulative_cashflow": round(running_cashflow, 2),
        })

    return result


def calculate_growth_rates(df: pd.DataFrame, mapping: dict) -> dict:
    """Calculate month-over-month and year-over-year growth rates."""
    date_col = mapping.get("date")
    rev_col = mapping.get("revenue")

    if not date_col or date_col not in df.columns or not rev_col or rev_col not in df.columns:
        return {}

    df_copy = df.copy()
    df_copy["_period"] = df_copy[date_col].dt.to_period("M")
    monthly = df_copy.groupby("_period")[rev_col].sum().sort_index()

    if len(monthly) < 2:
        return {}

    # MoM growth
    mom_rates = monthly.pct_change().dropna() * 100
    avg_mom = round(float(mom_rates.mean()), 2)

    # YoY growth (if enough data)
    yoy = {}
    df_copy["_year"] = df_copy[date_col].dt.year
    yearly = df_copy.groupby("_year")[rev_col].sum().sort_index()
    if len(yearly) >= 2:
        yoy_rates = yearly.pct_change().dropna() * 100
        yoy["avg_yoy_growth"] = round(float(yoy_rates.mean()), 2)

    return {
        "avg_mom_growth_pct": avg_mom,
        "latest_mom_growth_pct": round(float(mom_rates.iloc[-1]), 2) if len(mom_rates) > 0 else None,
        **yoy,
    }


def get_top_n(df: pd.DataFrame, mapping: dict, by_role: str = "revenue", n: int = 5) -> list[dict]:
    """Get top N records by a given column role."""
    val_col = mapping.get(by_role)
    date_col = mapping.get("date")
    cat_col = mapping.get("category")

    if not val_col or val_col not in df.columns:
        return []

    top = df.nlargest(n, val_col)

    result = []
    for _, row in top.iterrows():
        entry = {"value": round(float(row[val_col]), 2)}
        if date_col and date_col in df.columns:
            entry["date"] = str(row[date_col].date()) if pd.notna(row[date_col]) else None
        if cat_col and cat_col in df.columns:
            entry["category"] = str(row[cat_col]) if pd.notna(row[cat_col]) else None
        result.append(entry)

    return result
