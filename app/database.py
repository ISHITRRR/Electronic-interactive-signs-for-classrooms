import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

DATABASE_URL = os.getenv(
    "DATABASE_URL", "postgresql://admin:secret@localhost:5432/doorplates"
)
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,      #проверять соединение перед использованием
    pool_timeout=5,          #сколько ждать свободное соединение из пула
    connect_args={
        "connect_timeout":5,
        "options": "-c statement_timeout=5000",
    },
)
SessionLocal = sessionmaker(bind=engine)

class Base(DeclarativeBase):
    pass

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()