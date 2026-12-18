from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import models  # noqa: F401  (registers tables)
from .database import Base, engine
from .routes_auth import router as auth_router
from .routes_orders import router as orders_router

app = FastAPI(title="BERAM DISPATCH API")
app.include_router(auth_router)
app.include_router(orders_router)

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
