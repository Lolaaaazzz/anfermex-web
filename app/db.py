import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

DB_URL = os.getenv("DB_URL") or os.getenv("DATABASE_URL") or os.getenv("MYSQL_URL")
if not DB_URL:
    # fallback local (won't be used on Railway, but helpful for dev)
    DB_URL = "mysql+pymysql://root:password@localhost:3306/railway"

# Ensure driver prefix if plain mysql://
if DB_URL.startswith("mysql://"):
    DB_URL = DB_URL.replace("mysql://", "mysql+pymysql://", 1)

engine = create_engine(DB_URL, pool_pre_ping=True, pool_recycle=3600)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
