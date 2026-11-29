"""FastAPI entrypoint for TACTIX AI-Powered Football Intelligence Platform."""

from __future__ import annotations

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import analytics, auth, coach, formations, scenarios, simulations
from app.config import get_settings
from app.database.turso import db_manager


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await db_manager.connect()
    yield
    await db_manager.close()


settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="TACTIX V1 — Football Tactical Learning, 3D Simulation Engine & AI Coach API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(formations.router)
app.include_router(scenarios.router)
app.include_router(simulations.router)
app.include_router(coach.router)
app.include_router(analytics.router)


@app.get("/health")
async def health_check():
    return {
        "status": "ok",
        "service": settings.app_name,
        "database_mode": db_manager.mode,
    }
