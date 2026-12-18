from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import models  # noqa: F401  (registers tables)
from .database import Base, engine

app = FastAPI(title="BERAM DISPATCH API")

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
