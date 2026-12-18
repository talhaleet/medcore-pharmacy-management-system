import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "").strip()
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL is not set in backend/.env")

try:
    import psycopg  # noqa: F401
    _pg_driver = "psycopg"
except ImportError:
    _pg_driver = "psycopg2"

if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = f"postgresql+{_pg_driver}://" + DATABASE_URL[len("postgres://"):]
elif DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = f"postgresql+{_pg_driver}://" + DATABASE_URL[len("postgresql://"):]
elif DATABASE_URL.startswith("postgresql+psycopg2://") and _pg_driver == "psycopg":
    DATABASE_URL = "postgresql+psycopg://" + DATABASE_URL[len("postgresql+psycopg2://"):]

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    pool_recycle=300,
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
