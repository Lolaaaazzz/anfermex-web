import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

DB_URL = os.getenv("DB_URL", "").strip()

# Normaliza a mysql+pymysql:// si viene como mysql://
if DB_URL.startswith("mysql://"):
    DB_URL = "mysql+pymysql://" + DB_URL[len("mysql://"):]

engine = create_engine(
    DB_URL,
    pool_pre_ping=True,
    pool_recycle=3600,
    future=True,
)

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
