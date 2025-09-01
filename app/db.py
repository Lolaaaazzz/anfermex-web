
import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import QueuePool

DB_URL = os.getenv("DB_URL", "").strip()
# Railway da URL tipo mysql://...  -> SQLAlchemy espera mysql+pymysql://...
if DB_URL.startswith("mysql://"):
    DB_URL = DB_URL.replace("mysql://", "mysql+pymysql://", 1)

# Fallback para desarrollo
if not DB_URL:
    # Esto solo sirve para correr local si usas otro motor; en deploy siempre usar DB_URL
    DB_URL = "sqlite:///./local.db"

engine = create_engine(DB_URL, poolclass=QueuePool, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
