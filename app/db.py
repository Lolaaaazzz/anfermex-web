import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from dotenv import load_dotenv

load_dotenv()

# Toma la URL de entorno y normaliza si viene sin el driver (+pymysql)
raw = os.getenv("DB_URL", "mysql+pymysql://root:password@127.0.0.1:3306/sedena")
if raw.startswith("mysql://"):
    raw = raw.replace("mysql://", "mysql+pymysql://", 1)

DB_URL = raw

# conexión con ping y reciclado para evitar timeouts
engine = create_engine(DB_URL, pool_pre_ping=True, pool_recycle=3600)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
