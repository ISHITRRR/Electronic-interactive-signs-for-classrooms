from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError

from app.resilience import call_with_retry

from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime, timedelta, timezone

from fastapi import Depends, FastAPI, HTTPException
from sqlalchemy.orm import Session

from app.database import Base, SessionLocal, engine, get_db
from app.models import Auditorium, Lesson

TOMSK = timezone(timedelta(hours=7))

app = FastAPI(
    title="Door Plates API",
    description="Электронные таблички",
    version="0.1.0",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET"],
    allow_headers=["*"],
)

@app.exception_handler(OperationalError)
async def db_unavailable(request, exc):
    #5xx фронт считает временной ошибкой и держит последние данные до 3 минут
    return JSONResponse(
        status_code=503,
        content={"detail": "База данных временно недоступна"},
        headers={"Retry-After": "15"},
    )

# БД может стартовать позже API: повторяем с растущей паузой
call_with_retry(
    lambda: Base.metadata.create_all(engine),
    retry_on=(OperationalError,),
    attempts=10,
    base_delay=1,
    max_delay=5,
)

def now_tomsk():
    #Текущее время в Томске без tzinfo (так время хранится в базе)
    return datetime.now(TOMSK).replace(tzinfo=None, second=0, microsecond=0)

def iso(dt):
    #Время со смещением, например 2026-10-07T14:35:00+07:00.
    return dt.replace(microsecond=0, tzinfo=TOMSK).isoformat()

def seed_test_data():
    #Тестовые данные, пока нет API ТПУ. Время считается от текущего.
    db = SessionLocal()
    try:
        if db.query(Auditorium).first():
            return
        now = now_tomsk()
        db.add_all([
            Auditorium(id=313, number="313", type="Учебная аудитория", seats=36),
            Auditorium(id=314, number="314", type="Учебная аудитория", seats=30),
            Auditorium(id=315, number="315", type="Компьютерный класс", seats=24),
        ])
        db.flush()
        db.add_all([
            # 313: занято
            Lesson(
                auditorium_id=313, title="Код ТПУ", kind="практика",
                start=now - timedelta(minutes=25), end=now + timedelta(minutes=35),
                teacher="Кочегурова Елена Александровна", groups="8ВМ61",
                program="09.04.01 Информатика и вычислительная техника",
                level="Магистратура",
            ),
            Lesson(
                auditorium_id=313, title="Программирование", kind="лекция",
                start=now + timedelta(minutes=55), end=now + timedelta(minutes=150),
                teacher="Самуел Рагланд Франсис Натзина Джуанита",
                groups="8ПМ61, 8ПМ62",
                program="09.04.04 Программная инженерия", level="Магистратура",
            ),
            # 314: свободно до следующей пары
            Lesson(
                auditorium_id=314, title="Программирование", kind="лекция",
                start=now + timedelta(minutes=40), end=now + timedelta(minutes=135),
                teacher="Самуел Рагланд Франсис Натзина Джуанита",
                groups="8ПМ61, 8ПМ62",
                program="09.04.04 Программная инженерия", level="Магистратура",
            ),
            # 315: занятий больше нет
            Lesson(
                auditorium_id=315, title="Базы данных", kind="практика",
                start=now - timedelta(minutes=180), end=now - timedelta(minutes=85),
                teacher="Кочегурова Елена Александровна", groups="8ВМ61",
                program="09.04.01 Информатика и вычислительная техника",
                level="Магистратура",
            ),
        ])
        db.commit()
    finally:
        db.close()

seed_test_data()

def lesson_to_dict(lesson):
    if lesson is None:
        return None
    return {
        "title": lesson.title,
        "kind": lesson.kind,
        "start": iso(lesson.start),
        "end": iso(lesson.end),
        "teacher": lesson.teacher,
        "groups": lesson.groups.split(", ") if lesson.groups else [],
        "program": lesson.program,
        "level": lesson.level,
    }

@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "service": "door-plates",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }

@app.get("/")
async def root():
    return {"message": "Door Plates API работает. Документация: /docs"}

@app.get("/auditoriums/{auditorium_id}/status")
def auditorium_status(auditorium_id: int, db: Session = Depends(get_db)):
    auditorium = db.get(Auditorium, auditorium_id)
    if auditorium is None:
        raise HTTPException(status_code=404, detail="Аудитория не найдена")

    now = now_tomsk()
    day_start = now.replace(hour=0, minute=0)
    day_end = day_start + timedelta(days=1)

    lessons = (
        db.query(Lesson)
        .filter(
        Lesson.auditorium_id == auditorium_id,
        Lesson.start >= day_start,
        Lesson.start < day_end,
    )
    .order_by(Lesson.start)
    .all()
    )

    current = next((l for l in lessons if l.start <= now < l.end), None)
    following = next((l for l in lessons if l.start > now), None)

    if current:
        status = "busy"
    elif following:
        status = "free_until_next"
    else:
        status = "no_more_classes"

    return {
        "auditorium": {
            "id": auditorium.id,
            "number": auditorium.number,
            "type": auditorium.type,
            "seats": auditorium.seats,
        },
        "status": status,
        "busy_until": iso(max(l.end for l in lessons)) if lessons else None,
        "updated_at": iso(now),
        "current_lesson": lesson_to_dict(current),
        "next_lesson": lesson_to_dict(following), }