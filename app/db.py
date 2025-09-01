
import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

DB_URL = os.getenv("DB_URL") or os.getenv("DATABASE_URL") or ""

def _to_sqla(url: str) -> str:
    if not url:
        return ""
    if url.startswith("mysql://"):
        return url.replace("mysql://", "mysql+pymysql://", 1)
    if url.startswith("mariadb://"):
        return url.replace("mariadb://", "mariadb+pymysql://", 1)
    return url

engine = create_engine(_to_sqla(DB_URL), pool_pre_ping=True, pool_recycle=3600)
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
