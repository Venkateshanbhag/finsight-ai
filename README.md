# FinSight AI

> **"Your Financial Data. One Intelligent Perspective."**

FinSight AI is an intelligent financial analysis and decision-support web platform built with React, Vite, Tailwind CSS, Recharts, FastAPI, Pandas, Scikit-learn, and LangChain (Groq).

## Features

- **Landing Page & SaaS Workspace**: Modern dark/light themed interface with collapsible sidebar navigation.
- **Data Upload & Cleaning Pipeline**: Supports CSV, Excel (`.xlsx`/`.xls`), and PDF uploads with automatic column detection (`date`, `revenue`, `expenses`, `profit`, `category`), missing-value handling, deduplication, and manual column mapping override in Settings.
- **Interactive Financial Dashboard**: Real-time KPI cards, Revenue vs Expenses area chart, Monthly Profit & Loss bar chart, Expense/Revenue category breakdown pie charts, Cash Flow analysis, and Daily Financial Insight.
- **Financial Analysis**: Monthly, quarterly, and yearly granularity toggles, period range filtering, top revenue/expense records, and CSV export.
- **FinSight Analyst (AI Assistant)**: Natural-language Q&A backed by pre-calculated Python/Pandas metrics and Groq LLM (`ChatGroq` via LangChain), with suggested prompts and conversation history.
- **Predictive Forecasting**: Scikit-learn (`LinearRegression`, `RandomForestRegressor`) time-series projections with chronological train/test splits and MAE, RMSE, and R² evaluation metrics.
- **Anomaly Detection**: Statistical Z-score, Isolation Forest, duplicate detection, and month-over-month trend-break checks with severity filtering and review tracking.
- **Executive Reports**: Report preview with AI-generated executive summary and downloadable PDF (ReportLab) and Excel (OpenPyXL) exports.
- **Account Access**: Email/password sign-up and login with hashed passwords, signed sessions, and authenticated workspace/API access.

## Project Structure

```text
FINSIGHT AI/
├── backend/
│   ├── app/
│   │   ├── api/            # FastAPI routers (auth, upload, dashboard, ai_analyst, forecasting, anomaly, reports)
│   │   ├── models/         # SQLAlchemy ORM models
│   │   ├── services/       # Data processor, calculator, AI service, forecasting, anomaly detection
│   │   ├── utils/          # In-memory session store
│   │   ├── config.py       # Pydantic environment settings
│   │   ├── database.py     # Async SQLAlchemy setup (SQLite / PostgreSQL-ready)
│   │   └── main.py         # FastAPI entry point
│   ├── data/
│   │   └── sample_financial_data.csv
│   ├── .env.example
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── components/     # Layout, charts, KPI cards, UI primitives
    │   ├── context/        # ThemeContext & DataContext
    │   ├── pages/          # Landing, Dashboard, Analysis, AI Analyst, Forecasting, Anomaly, Reports, Upload, Settings
    │   └── services/       # Axios API client
    ├── index.html
    ├── package.json
    └── vite.config.js
```

## Quick Start

### 1. Backend (FastAPI)

```bash
cd backend
pip install -r requirements.txt
# Optional: copy .env.example to .env and add your GROQ_API_KEY
# Set APP_SECRET_KEY to a unique, secure value before deploying.
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install --legacy-peer-deps
npm run dev -- --host 127.0.0.1 --port 5173
```

Open `http://127.0.0.1:5173` in your browser and create an account. Sign in to access the workspace and load the built-in 3-year sample financial dataset.
