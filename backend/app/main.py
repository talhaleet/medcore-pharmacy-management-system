import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from .database import engine, Base, SessionLocal
from .seed import seed_database
from .routers import auth, pharmacy

load_dotenv()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="MedCore Pharmacy Management System API",
    description="FastAPI + Neon PostgreSQL backend implementing SP1–SP5 Pharmacy Operations.",
    version="1.0.0",
    lifespan=lifespan,
)

raw_frontend_urls = os.getenv("FRONTEND_URL", "http://localhost:5173")
extra_origins = [u.strip().rstrip("/") for u in raw_frontend_urls.split(",") if u.strip()]

origins = list(dict.fromkeys([
    *extra_origins,
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
]))

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=r"https://.*\.(vercel\.app|faable\.app|faable\.dev)",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(pharmacy.router)


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "MedCore Pharmacy API"}
