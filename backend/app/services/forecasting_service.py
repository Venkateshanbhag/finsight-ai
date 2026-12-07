"""
Forecasting service using Scikit-learn.
Uses chronological train/test splitting to avoid data leakage.
"""
import logging
from typing import Optional

import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.preprocessing import StandardScaler

logger = logging.getLogger(__name__)

AVAILABLE_MODELS = {
    "linear_regression": "Linear Regression",
    "random_forest": "Random Forest",
}


def _prepare_time_series(df: pd.DataFrame, mapping: dict, target_role: str) -> Optional[pd.DataFrame]:
    """Prepare monthly time series for forecasting."""
    date_col = mapping.get("date")
    target_col = mapping.get(target_role)

    if not date_col or date_col not in df.columns:
        return None
    if not target_col or target_col not in df.columns:
        return None

    df_copy = df.copy()
    df_copy["_period"] = df_copy[date_col].dt.to_period("M")
    monthly = df_copy.groupby("_period")[target_col].sum().reset_index()
    monthly["_period"] = monthly["_period"].dt.to_timestamp()
    monthly = monthly.sort_values("_period").reset_index(drop=True)
    monthly["_time_idx"] = range(len(monthly))

    return monthly


def _build_features(df: pd.DataFrame, n_lags: int = 3) -> tuple[np.ndarray, np.ndarray]:
    """Build lag features for time series forecasting."""
    target = df["value"].values  # value column
    time_idx = df["_time_idx"].values

    X = []
    y = []

    for i in range(n_lags, len(target)):
        features = list(target[i - n_lags:i]) + [time_idx[i]]
        X.append(features)
        y.append(target[i])

    return np.array(X), np.array(y)


def run_forecast(
    df: pd.DataFrame,
    mapping: dict,
    target_role: str = "revenue",
    model_type: str = "linear_regression",
    forecast_periods: int = 6,
) -> dict:
    """
    Run forecasting on the given dataset.
    Returns historical data, predictions, metrics, and future forecast.
    """
    if model_type not in AVAILABLE_MODELS:
        return {"error": f"Unknown model: {model_type}. Available: {list(AVAILABLE_MODELS.keys())}"}

    monthly = _prepare_time_series(df, mapping, target_role)

    if monthly is None:
        return {
            "error": "Insufficient data for forecasting. Need date and target columns.",
            "available": False,
        }

    target_col = mapping.get(target_role)
    n_records = len(monthly)

    if n_records < 6:
        return {
            "error": f"Need at least 6 months of data for reliable forecasting. Currently have {n_records} records.",
            "available": False,
        }

    n_lags = min(3, n_records // 3)
    X, y = _build_features(monthly[[target_col, "_time_idx"]].rename(columns={target_col: "value"}), n_lags)

    if len(X) < 4:
        return {
            "error": "Not enough data points after feature engineering. Please upload more historical data.",
            "available": False,
        }

    # Chronological train/test split (80/20)
    split_idx = max(1, int(len(X) * 0.8))
    X_train, X_test = X[:split_idx], X[split_idx:]
    y_train, y_test = y[:split_idx], y[split_idx:]

    # Train model
    if model_type == "linear_regression":
        model = LinearRegression()
    else:
        model = RandomForestRegressor(n_estimators=100, random_state=42)

    model.fit(X_train, y_train)

    # Evaluate
    if len(X_test) > 0:
        y_pred_test = model.predict(X_test)
        mae = float(mean_absolute_error(y_test, y_pred_test))
        rmse = float(np.sqrt(mean_squared_error(y_test, y_pred_test)))
        r2 = float(r2_score(y_test, y_pred_test))
    else:
        mae, rmse, r2 = None, None, None

    # Historical predictions (on all data)
    y_pred_all = model.predict(X)
    start_idx = n_lags  # first n_lags rows were used as features, not targets

    historical = []
    for i, (actual, predicted) in enumerate(zip(y, y_pred_all)):
        period = monthly.iloc[i + n_lags]["_period"]
        historical.append({
            "period": str(period.to_period("M")),
            "actual": round(float(actual), 2),
            "predicted": round(float(predicted), 2),
        })

    # Future forecast
    future_preds = []
    last_values = list(monthly[target_col].values[-n_lags:])
    last_time_idx = int(monthly["_time_idx"].iloc[-1])

    for i in range(1, forecast_periods + 1):
        future_time_idx = last_time_idx + i
        features = last_values[-n_lags:] + [future_time_idx]
        pred = float(model.predict([features])[0])
        if target_role != "profit":
            pred = max(0, pred)  # prevent negative revenue/expense predictions

        last_period = monthly["_period"].iloc[-1]
        future_period = last_period + pd.DateOffset(months=i)
        future_preds.append({
            "period": str(future_period.to_period("M")),
            "predicted": round(pred, 2),
            "is_forecast": True,
        })
        last_values.append(pred)

    return {
        "available": True,
        "target": target_role,
        "model": AVAILABLE_MODELS[model_type],
        "historical": historical,
        "forecast": future_preds,
        "metrics": {
            "mae": round(mae, 2) if mae is not None else None,
            "rmse": round(rmse, 2) if rmse is not None else None,
            "r2_score": round(r2, 4) if r2 is not None else None,
        },
        "data_points": n_records,
        "train_size": split_idx,
        "test_size": len(X_test),
        "disclaimer": (
            "These are statistical projections based on historical patterns. "
            "They are not guaranteed predictions. External factors may significantly "
            "affect actual future values."
        ),
    }
