"""
Data processing service: reads uploaded files, detects columns,
cleans data, and returns structured financial records.
"""

import logging
import re
from pathlib import Path
from typing import Optional

import numpy as np
import pandas as pd

logger = logging.getLogger(__name__)

# Common column name patterns for auto-detection
DATE_PATTERNS = [
    "date", "time", "period", "month", "year", "day", "created", "timestamp",
    "transaction_date", "txn_date", "invoice_date", "payment_date",
]
REVENUE_PATTERNS = [
    "revenue", "income", "sales", "turnover", "receipts", "credit", "earnings",
    "total_income", "gross_income", "inflow", "total_revenue",
]
EXPENSE_PATTERNS = [
    "expense", "cost", "expenditure", "debit", "spend", "outflow", "payment",
    "charges", "total_expense", "total_cost", "operating_expense",
]
PROFIT_PATTERNS = [
    "profit", "net_income", "net_profit", "earnings", "net", "margin",
    "net_earnings", "gross_profit",
]
CATEGORY_PATTERNS = [
    "category", "type", "description", "account", "department", "segment",
    "classification", "label", "group",
]


def _normalize_col(col: str) -> str:
    """Lowercase, strip, replace spaces/hyphens with underscore."""
    return re.sub(r"[\s\-/]+", "_", col.strip().lower())


def _match_patterns(col: str, patterns: list[str]) -> bool:
    normalized = _normalize_col(col)
    return any(p in normalized for p in patterns)


def auto_detect_columns(df: pd.DataFrame) -> dict:
    """
    Attempt to auto-detect date, revenue, expenses, profit, and category columns.
    Returns a mapping dict: {role: column_name | None}
    """
    mapping = {
        "date": None,
        "revenue": None,
        "expenses": None,
        "profit": None,
        "category": None,
    }

    for col in df.columns:
        if mapping["date"] is None and _match_patterns(col, DATE_PATTERNS):
            mapping["date"] = col
        elif mapping["revenue"] is None and _match_patterns(col, REVENUE_PATTERNS):
            mapping["revenue"] = col
        elif mapping["expenses"] is None and _match_patterns(col, EXPENSE_PATTERNS):
            mapping["expenses"] = col
        elif mapping["profit"] is None and _match_patterns(col, PROFIT_PATTERNS):
            mapping["profit"] = col
        elif mapping["category"] is None and _match_patterns(col, CATEGORY_PATTERNS):
            mapping["category"] = col

    # If profit not found but revenue+expenses exist, we can compute it
    if mapping["profit"] is None and mapping["revenue"] and mapping["expenses"]:
        mapping["profit"] = "__computed__"

    return mapping


def clean_dataframe(df: pd.DataFrame, column_mapping: dict) -> pd.DataFrame:
    """
    Clean the dataframe:
    - Parse dates
    - Convert numeric columns
    - Drop fully empty rows
    - Handle duplicates
    """
    df = df.copy()

    # Drop completely empty rows
    df.dropna(how="all", inplace=True)

    # Parse date column
    date_col = column_mapping.get("date")
    if date_col and date_col in df.columns:
        df[date_col] = pd.to_datetime(df[date_col], infer_datetime_format=True, errors="coerce")
        df.dropna(subset=[date_col], inplace=True)
        df.sort_values(date_col, inplace=True)

    # Parse numeric columns
    for role in ["revenue", "expenses", "profit"]:
        col = column_mapping.get(role)
        if col and col in df.columns:
            # Remove currency symbols, commas, whitespace
            df[col] = (
                df[col]
                .astype(str)
                .str.replace(r"[^\d.\-]", "", regex=True)
                .replace("", np.nan)
            )
            df[col] = pd.to_numeric(df[col], errors="coerce")

    # Compute profit if needed
    if column_mapping.get("profit") == "__computed__":
        rev_col = column_mapping["revenue"]
        exp_col = column_mapping["expenses"]
        df["profit"] = df[rev_col] - df[exp_col]
        column_mapping["profit"] = "profit"

    # Drop duplicate rows
    df.drop_duplicates(inplace=True)
    df.reset_index(drop=True, inplace=True)

    return df


def read_file(file_path: str, file_type: str) -> pd.DataFrame:
    """Read CSV, Excel, or PDF file into a DataFrame."""
    path = Path(file_path)

    if file_type == "csv":
        try:
            df = pd.read_csv(path, encoding="utf-8")
        except UnicodeDecodeError:
            df = pd.read_csv(path, encoding="latin-1")
        return df

    elif file_type in ("xlsx", "xls"):
        return pd.read_excel(path)

    elif file_type == "pdf":
        return _extract_pdf_tables(path)

    else:
        raise ValueError(f"Unsupported file type: {file_type}")


def _extract_pdf_tables(path: Path) -> pd.DataFrame:
    """Extract tables from PDF using PyMuPDF. Returns best-effort DataFrame."""
    try:
        import fitz  # PyMuPDF

        doc = fitz.open(str(path))
        all_tables = []

        for page_num in range(len(doc)):
            page = doc.load_page(page_num)
            # Extract text as blocks and try to find tabular data
            text = page.get_text("text")
            lines = [line.strip() for line in text.split("\n") if line.strip()]
            all_tables.extend(lines)

        doc.close()

        if not all_tables:
            raise ValueError("No extractable text found in PDF.")

        # Try to parse as CSV-like structure
        from io import StringIO
        text_content = "\n".join(all_tables)

        # Simple heuristic: look for comma or tab separated data
        df = pd.read_csv(StringIO(text_content), sep=None, engine="python", on_bad_lines="skip")
        return df

    except ImportError:
        raise ValueError("PDF processing requires PyMuPDF. Run: pip install pymupdf")
    except Exception as e:
        logger.warning(f"PDF extraction partially failed: {e}")
        raise ValueError(
            f"Could not extract structured data from PDF. "
            f"PDFs work best when they contain tabular financial data. "
            f"Error: {str(e)}"
        )


def compute_kpis(df: pd.DataFrame, mapping: dict) -> dict:
    """
    Compute financial KPIs from cleaned dataframe.
    Returns a dict of KPI metrics.
    """
    rev_col = mapping.get("revenue")
    exp_col = mapping.get("expenses")
    profit_col = mapping.get("profit")
    date_col = mapping.get("date")

    kpis = {}

    # Total revenue
    if rev_col and rev_col in df.columns:
        total_rev = df[rev_col].sum()
        kpis["total_revenue"] = round(float(total_rev), 2)
    else:
        kpis["total_revenue"] = None

    # Total expenses
    if exp_col and exp_col in df.columns:
        total_exp = df[exp_col].sum()
        kpis["total_expenses"] = round(float(total_exp), 2)
    else:
        kpis["total_expenses"] = None

    # Net profit
    if profit_col and profit_col in df.columns:
        net_profit = df[profit_col].sum()
        kpis["net_profit"] = round(float(net_profit), 2)
    elif kpis.get("total_revenue") is not None and kpis.get("total_expenses") is not None:
        kpis["net_profit"] = round(kpis["total_revenue"] - kpis["total_expenses"], 2)
    else:
        kpis["net_profit"] = None

    # Profit margin
    if kpis.get("total_revenue") and kpis.get("net_profit") is not None:
        margin = (kpis["net_profit"] / kpis["total_revenue"]) * 100
        kpis["profit_margin"] = round(float(margin), 2)
    else:
        kpis["profit_margin"] = None

    # Operating expense ratio
    if kpis.get("total_revenue") and kpis.get("total_expenses") is not None:
        ratio = (kpis["total_expenses"] / kpis["total_revenue"]) * 100
        kpis["operating_expense_ratio"] = round(float(ratio), 2)
    else:
        kpis["operating_expense_ratio"] = None

    # Monthly breakdown
    kpis["monthly_data"] = []
    if date_col and date_col in df.columns:
        df_copy = df.copy()
        df_copy["_month"] = df_copy[date_col].dt.to_period("M")
        monthly = df_copy.groupby("_month").agg(
            revenue=(rev_col, "sum") if rev_col and rev_col in df.columns else ("id", "count"),
            expenses=(exp_col, "sum") if exp_col and exp_col in df.columns else ("id", "count"),
        ).reset_index()

        monthly_list = []
        for _, row in monthly.iterrows():
            entry = {"month": str(row["_month"])}
            if rev_col and rev_col in df.columns:
                entry["revenue"] = round(float(row["revenue"]), 2)
            if exp_col and exp_col in df.columns:
                entry["expenses"] = round(float(row["expenses"]), 2)
            if entry.get("revenue") is not None and entry.get("expenses") is not None:
                entry["profit"] = round(entry["revenue"] - entry["expenses"], 2)
            monthly_list.append(entry)

        kpis["monthly_data"] = monthly_list

    # Period-over-period comparison (last 2 halves)
    kpis["period_comparison"] = _compute_period_comparison(df, mapping)

    # Row count
    kpis["record_count"] = len(df)

    return kpis


def _compute_period_comparison(df: pd.DataFrame, mapping: dict) -> dict:
    """Split data into two halves and compare."""
    date_col = mapping.get("date")
    rev_col = mapping.get("revenue")

    if not (date_col and date_col in df.columns and rev_col and rev_col in df.columns):
        return {}

    df_sorted = df.sort_values(date_col)
    mid = len(df_sorted) // 2

    if mid == 0:
        return {}

    first_half = df_sorted.iloc[:mid]
    second_half = df_sorted.iloc[mid:]

    first_rev = float(first_half[rev_col].sum())
    second_rev = float(second_half[rev_col].sum())

    if first_rev == 0:
        return {}

    change_pct = ((second_rev - first_rev) / abs(first_rev)) * 100

    return {
        "current_period_revenue": round(second_rev, 2),
        "previous_period_revenue": round(first_rev, 2),
        "revenue_change_pct": round(change_pct, 2),
    }


def get_dataframe_summary(df: pd.DataFrame) -> dict:
    """Return a summary of the dataframe for preview."""
    return {
        "row_count": len(df),
        "column_count": len(df.columns),
        "columns": list(df.columns),
        "preview": df.head(10).to_dict(orient="records"),
        "dtypes": {col: str(dtype) for col, dtype in df.dtypes.items()},
        "null_counts": df.isnull().sum().to_dict(),
    }
