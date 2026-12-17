import logging
import os
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import get_settings
from app.database import init_db
from app.api import upload, dashboard, ai_analyst, forecasting, anomaly, reports, auth
from app.services.auth_service import get_current_user

settings = get_settings()

logging.basicConfig(
    level=logging.DEBUG if settings.DEBUG else logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Starting FinSight AI backend...")
    await init_db()
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    logger.info("Database initialized. Upload directory ready.")
    yield
    # Shutdown
    logger.info("Shutting down FinSight AI backend...")


app = FastAPI(
    title="FinSight AI API",
    description="AI-powered financial analysis platform backend",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(
    upload.router,
    prefix="/api/upload",
    tags=["Upload"],
    dependencies=[Depends(get_current_user)],
)
app.include_router(
    dashboard.router,
    prefix="/api/dashboard",
    tags=["Dashboard"],
    dependencies=[Depends(get_current_user)],
)
app.include_router(
    ai_analyst.router,
    prefix="/api/ai",
    tags=["AI Analyst"],
    dependencies=[Depends(get_current_user)],
)
app.include_router(
    forecasting.router,
    prefix="/api/forecast",
    tags=["Forecasting"],
    dependencies=[Depends(get_current_user)],
)
app.include_router(
    anomaly.router,
    prefix="/api/anomaly",
    tags=["Anomaly Detection"],
    dependencies=[Depends(get_current_user)],
)
app.include_router(
    reports.router,
    prefix="/api/reports",
    tags=["Reports"],
    dependencies=[Depends(get_current_user)],
)


@app.get("/", tags=["Health"])
async def root():
    return {
        "message": "FinSight AI API is running",
        "version": "1.0.0",
        "status": "healthy",
    }


@app.get("/api/health", tags=["Health"])
async def health_check():
    return {
        "status": "healthy",
        "environment": settings.APP_ENV,
        "llm_configured": bool(settings.GROQ_API_KEY),
    }
