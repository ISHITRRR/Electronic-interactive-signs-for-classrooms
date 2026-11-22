from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from app.database import Base

class Auditorium(Base):
    __tablename__ = "auditoriums"
    id = Column(Integer, primary_key=True)
    building = Column(String)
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
    fetched_at = Column(DateTime)  # когда расписание получено; NULL, если неизвестно