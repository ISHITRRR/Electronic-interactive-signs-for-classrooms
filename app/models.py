from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from app.database import Base

class Auditorium(Base):
    __tablename__ = "auditoriums"
    id = Column(Integer, primary_key=True)
    number = Column(String, nullable=False)
    type = Column(String)
    seats = Column(Integer)

class Lesson(Base):
    __tablename__ = "lessons"
    id = Column(Integer, primary_key=True)
    auditorium_id = Column(Integer, ForeignKey("auditoriums.id"), nullable=False)
    title = Column(String, nullable=False)
    kind = Column(String)
    start = Column(DateTime, nullable=False)
    end = Column(DateTime, nullable=False)
    teacher = Column(String)
    groups = Column(String)  # через запятую: "8ПМ61, 8ПМ62"
    program = Column(String)
    level = Column(String)

class IdempotencyKey(Base):
    __tablename__ = "idempotency_keys"
    key = Column(String, primary_key=True)
    request_hash = Column(String, nullable=False)
    response = Column(JSON)
    created_at = Column(DateTime, nullable=False)