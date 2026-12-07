"""
Anomaly detection service using Isolation Forest and statistical methods.
Clearly distinguishes suspicious patterns from confirmed issues.
"""
import logging
from typing import Optional

import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest

logger = logging.getLogger(__name__)


def detect_anomalies(df: pd.DataFrame, mapping: dict) -> list[dict]:
    """
    Run multiple anomaly detection methods and return a consolidated list.
    """
    anomalies = []

    # 1. Statistical outliers (Z-score)
    anomalies.extend(_zscore_anomalies(df, mapping))

    # 2. Isolation Forest on numeric columns
    anomalies.extend(_isolation_forest_anomalies(df, mapping))

    # 3. Duplicate transaction detection
    anomalies.extend(_detect_duplicates(df, mapping))

    # 4. Unusual patterns (sudden drops/spikes)
    anomalies.extend(_detect_trend_breaks(df, mapping))

    # Deduplicate by record index
    seen = set()
    unique_anomalies = []
    for a in anomalies:
        key = (a.get("record_index"), a.get("anomaly_type"))
        if key not in seen:
            seen.add(key)
            unique_anomalies.append(a)

    # Sort by severity
    severity_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
    unique_anomalies.sort(key=lambda x: severity_order.get(x.get("severity", "low"), 3))

    return unique_anomalies


def _zscore_anomalies(df: pd.DataFrame, mapping: dict) -> list[dict]:
    """Detect outliers using Z-score (> 3 std deviations)."""
    anomalies = []
    date_col = mapping.get("date")

    for role in ["revenue", "expenses", "profit"]:
        col = mapping.get(role)
        if not col or col not in df.columns or col == "__computed__":
            continue

        series = df[col].dropna()
        if len(series) < 5:
            continue

        mean = series.mean()
        std = series.std()
        if std == 0:
            continue

        z_scores = (df[col] - mean) / std

        for idx, z in z_scores.items():
            if abs(z) > 3:
                severity = "critical" if abs(z) > 5 else "high" if abs(z) > 4 else "medium"
                direction = "unusually high" if z > 0 else "unusually low"
                value = df.loc[idx, col]

                date_str = ""
                if date_col and date_col in df.columns:
                    d = df.loc[idx, date_col]
                    if pd.notna(d):
                        date_str = f" on {d.strftime('%Y-%m-%d')}"

                anomalies.append({
                    "record_index": int(idx),
                    "anomaly_type": f"statistical_outlier_{role}",
                    "severity": severity,
                    "description": f"Statistically {direction} {role}: ${value:,.2f}{date_str}",
                    "detection_method": "Z-Score (>3σ)",
                    "details": {
                        "value": round(float(value), 2),
                        "mean": round(float(mean), 2),
                        "std_dev": round(float(std), 2),
                        "z_score": round(float(z), 2),
                        "column": col,
                        "date": date_str.strip(),
                    },
                    "explanation": (
                        f"This {role} value (${value:,.2f}) is {abs(z):.1f} standard deviations "
                        f"from the mean (${mean:,.2f}). Values this extreme occur rarely in normal "
                        f"financial operations and warrant review."
                    ),
                    "is_reviewed": False,
                })

    return anomalies


def _isolation_forest_anomalies(df: pd.DataFrame, mapping: dict) -> list[dict]:
    """Detect anomalies using Isolation Forest on numeric columns."""
    anomalies = []
    date_col = mapping.get("date")

    numeric_cols = []
    for role in ["revenue", "expenses", "profit"]:
        col = mapping.get(role)
        if col and col in df.columns and col != "__computed__":
            numeric_cols.append(col)

    if not numeric_cols or len(df) < 10:
        return []

    feature_df = df[numeric_cols].dropna()
    if len(feature_df) < 10:
        return []

    try:
        clf = IsolationForest(contamination=0.05, random_state=42)
        predictions = clf.fit_predict(feature_df)
        scores = clf.decision_function(feature_df)

        for i, (idx, pred) in enumerate(zip(feature_df.index, predictions)):
            if pred == -1:  # anomaly
                score = scores[i]
                severity = "high" if score < -0.2 else "medium"

                date_str = ""
                if date_col and date_col in df.columns:
                    d = df.loc[idx, date_col]
                    if pd.notna(d):
                        date_str = f" on {d.strftime('%Y-%m-%d')}"

                values = {col: round(float(df.loc[idx, col]), 2) for col in numeric_cols if pd.notna(df.loc[idx, col])}

                anomalies.append({
                    "record_index": int(idx),
                    "anomaly_type": "isolation_forest_anomaly",
                    "severity": severity,
                    "description": f"Unusual financial pattern detected{date_str}",
                    "detection_method": "Isolation Forest",
                    "details": {**values, "anomaly_score": round(float(score), 4), "date": date_str.strip()},
                    "explanation": (
                        "Isolation Forest identified this record as statistically unusual compared "
                        "to the overall dataset. This does not confirm fraud or error — it indicates "
                        "the record differs significantly from typical patterns and should be reviewed."
                    ),
                    "is_reviewed": False,
                })
    except Exception as e:
        logger.warning(f"Isolation Forest failed: {e}")

    return anomalies


def _detect_duplicates(df: pd.DataFrame, mapping: dict) -> list[dict]:
    """Detect potential duplicate transactions."""
    anomalies = []
    date_col = mapping.get("date")
    rev_col = mapping.get("revenue")
    exp_col = mapping.get("expenses")

    check_cols = [c for c in [date_col, rev_col, exp_col] if c and c in df.columns]
    if len(check_cols) < 2:
        return []

    duplicates = df[df.duplicated(subset=check_cols, keep=False)]

    if len(duplicates) == 0:
        return []

    seen_groups = set()
    for idx, row in duplicates.iterrows():
        key = tuple(str(row.get(c, "")) for c in check_cols)
        if key in seen_groups:
            continue
        seen_groups.add(key)

        date_str = ""
        if date_col and date_col in df.columns and pd.notna(row.get(date_col)):
            date_str = f" on {row[date_col].strftime('%Y-%m-%d')}"

        anomalies.append({
            "record_index": int(idx),
            "anomaly_type": "potential_duplicate",
            "severity": "medium",
            "description": f"Potential duplicate transaction detected{date_str}",
            "detection_method": "Duplicate Detection",
            "details": {col: str(row.get(col, "")) for col in check_cols},
            "explanation": (
                "One or more records share identical values across date and amount fields. "
                "This may indicate a duplicate entry that could cause double-counting. "
                "Please verify whether this is intentional."
            ),
            "is_reviewed": False,
        })

    return anomalies


def _detect_trend_breaks(df: pd.DataFrame, mapping: dict) -> list[dict]:
    """Detect sudden trend breaks (month-over-month >50% change)."""
    anomalies = []
    date_col = mapping.get("date")
    rev_col = mapping.get("revenue")
    exp_col = mapping.get("expenses")

    if not date_col or date_col not in df.columns:
        return []

    for col_role, col in [("revenue", rev_col), ("expenses", exp_col)]:
        if not col or col not in df.columns:
            continue

        df_copy = df.copy()
        df_copy["_period"] = df_copy[date_col].dt.to_period("M")
        monthly = df_copy.groupby("_period")[col].sum().sort_index()

        if len(monthly) < 3:
            continue

        pct_changes = monthly.pct_change()

        for period, pct in pct_changes.items():
            if pd.isna(pct) or abs(pct) < 0.5:
                continue

            direction = "spike" if pct > 0 else "drop"
            value = float(monthly[period])
            severity = "high" if abs(pct) > 1.0 else "medium"

            anomalies.append({
                "record_index": None,
                "anomaly_type": f"trend_break_{col_role}",
                "severity": severity,
                "description": f"Sudden {direction} in {col_role}: {pct*100:+.1f}% in {period}",
                "detection_method": "Month-over-Month Analysis",
                "details": {
                    "period": str(period),
                    "value": round(value, 2),
                    "pct_change": round(float(pct) * 100, 2),
                    "direction": direction,
                },
                "explanation": (
                    f"This period's {col_role} changed by {pct*100:+.1f}% compared to the previous period. "
                    f"Changes greater than 50% may indicate one-time events, data issues, or significant "
                    f"operational changes worth investigating."
                ),
                "is_reviewed": False,
            })

    return anomalies
