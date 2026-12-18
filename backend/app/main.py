import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import models  # noqa: F401  (registers tables)
from .routes_admin import router as admin_router
from .routes_auth import router as auth_router
from .routes_orders import router as orders_router
from .seed import seed_if_empty
from .simulation import loop


@asynccontextmanager
async def lifespan(app: FastAPI):
    seed_if_empty()  # creates tables, and demo data on a fresh database
    task = asyncio.create_task(loop())  # server-side rider movement + auto cancel
    yield
    task.cancel()


app = FastAPI(title="BERAM DISPATCH API", lifespan=lifespan)
app.include_router(auth_router)
app.include_router(orders_router)
app.include_router(admin_router)

# Middleware
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


# Welcome route
@app.get("/")
def welcome():
    return {"success": True, "message": "Welcome to BERAM DISPATCH API"}


# Health check route
@app.get("/api/health")
def health():
    return {"success": True, "message": "BERAM DISPATCH backend is running!", "status": "healthy"}
