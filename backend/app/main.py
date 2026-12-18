import logging

from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.database.session import get_db

from app.api.routes.auth import router as auth_router
from app.api.routes.projects import router as projects_router
from app.api.routes.labour import router as labour_router
from app.api.routes.construction import router as construction_router
from app.api.routes.dashboard import router as dashboard_router
from app.api.routes import users

from app.core.middleware import RequestLoggingMiddleware

logger = logging.getLogger(__name__)


app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Construction Project, Tender, Cost and Labour Management System",
    version="1.0.0"
)


# Request Logging Middleware

app.add_middleware(RequestLoggingMiddleware)


# CORS Middleware

# CORS Middleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(set([
        settings.FRONTEND_URL,
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173"
    ])),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=[
        "X-Request-ID",
        "X-Process-Time"
    ]
)


# Register API Routers

app.include_router(auth_router)
app.include_router(projects_router)
app.include_router(labour_router)
app.include_router(construction_router)
app.include_router(dashboard_router)
app.include_router(users.router)


# Root Endpoint

@app.get("/")
def root():
    return {
        "message": "Welcome to BuildWise API"
    }


# Application Health Check

@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


# Database Health Check

@app.get("/health/database")
def database_health_check(db: Session = Depends(get_db)):

    try:
        db.execute(text("SELECT 1"))

        return {
            "database": "connected",
            "status": "healthy"
        }

    except Exception:
        logger.exception("Database health check failed")

        raise HTTPException(
            status_code=503,
            detail="Database connection unavailable"
        )