from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import Base, SessionLocal, engine, get_db
from app.models import Auditorium, Lesson

TOMSK = timezone(timedelta(hours=7))
BUILDING = "Кибернетический центр"
SNAPSHOT_DIR = os.getenv("TPU_SNAPSHOT_DIR")

app = FastAPI(
    title="Door Plates API",
    description="Электронные таблички",
    version="0.3.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET"],
    allow_headers=["*"],
)

if not SNAPSHOT_DIR:
    Base.metadata.create_all(engine)

def now_tomsk():
    # Текущее время в Томске (в базе время хранится без часового пояса)
    return datetime.now(TOMSK).replace(tzinfo=None, second=0, microsecond=0)

def iso(dt):
    # Время со смещением, например 2026-10-07T14:35:00+07:00
    return dt.replace(microsecond=0, tzinfo=TOMSK).isoformat()

def schedule_url(auditorium):
    # Ссылка для QR-кода. Пока реального адреса расписания нет.
    return None

def busy_until_for(current, lessons):
    # Конец непрерывной цепочки занятий: пары встык и пересекающиеся
    end = max(l.end for l in current)
    for l in lessons:
        if l.start > end:
            break
        end = max(end, l.end)
    return end

def seed_test_data():
    # Тестовые данные. Время считается от момента запуска.
    db = SessionLocal()
    try:
        if db.query(Auditorium).first():
            return
        now = now_tomsk()
        fetched = now - timedelta(minutes=5)

        def at(minutes):
            return now + timedelta(minutes=minutes)

        KOD = "09.04.01 Информатика и вычислительная техника"
        PROG = "09.04.04 Программная инженерия"
        KOCH = "Кочегурова Елена Александровна"
        SAMUEL = "Самуел Рагланд Франсис Натзина Джуанита"
        PETROVA = "Петрова Анна Сергеевна"

        def lesson(room, title, kind, start, end, teacher, groups, program=KOD):
            return Lesson(
                auditorium_id=room, title=title, kind=kind, start=start, end=end,
                teacher=teacher, groups=groups, program=program,
                level="Магистратура", fetched_at=fetched,
            )

        rooms = [
            (313, "Учебная аудитория", 36),
            (314, "Учебная аудитория", 30),
            (315, "Компьютерный класс", 24),
            (316, "Учебная аудитория", 40),
            (317, "Лекционная аудитория", 120),
            (318, "Учебная аудитория", 60),
            (319, "Учебная аудитория", 30),
            (320, "Учебная аудитория", 30),
            (321, "Учебная аудитория", 30),
        ]
        db.add_all([
            Auditorium(id=i, building=BUILDING, number=str(i), type=t, seats=s)
            for i, t, s in rooms
        ])
        db.flush()

        items = [
            # 313: занято, перерыв 20 минут, потом лекция (busy_until = конец первой пары)
            lesson(313, "Код ТПУ", "практика", at(-25), at(35), KOCH, "8ВМ61"),
            lesson(313, "Программирование", "лекция", at(55), at(150), SAMUEL, "8ПМ61, 8ПМ62", PROG),
            # 314: свободно до следующей пары
            lesson(314, "Программирование", "лекция", at(40), at(135), SAMUEL, "8ПМ61, 8ПМ62", PROG),
            # 315: занятий больше нет
            lesson(315, "Базы данных", "практика", at(-180), at(-85), KOCH, "8ВМ61"),
            # 316: две разные пары одновременно
            lesson(316, "Код ТПУ", "практика", at(-30), at(60), KOCH, "8ВМ61"),
            lesson(316, "Иностранный язык", "практика", at(-30), at(60), PETROVA, "8ВМ62"),
            lesson(316, "Программирование", "лекция", at(80), at(175), SAMUEL, "8ПМ61, 8ПМ62", PROG),
            # 319: пары встык, busy_until = конец второй
            lesson(319, "Код ТПУ", "практика", at(-25), at(35), KOCH, "8ВМ61"),
            lesson(319, "Программирование", "лекция", at(35), at(130), SAMUEL, "8ПМ61, 8ПМ62", PROG),
            # 320: пересекающиеся пары, busy_until = конец второй
            lesson(320, "Код ТПУ", "практика", at(-30), at(60), KOCH, "8ВМ61"),
            lesson(320, "Иностранный язык", "практика", at(30), at(90), PETROVA, "8ВМ62"),
            # 321: расписания нет совсем (updated_at = null)
        ]
        # 317: одна лекция, записанная отдельной строкой на каждую группу (фронт склеит в одну)
        items += [
            lesson(317, "Высшая математика", "лекция", at(-30), at(60), "Петров Иван Сергеевич", g)
            for g in ["8ВМ61", "8ВМ62", "8ВМ63", "8ВМ64", "8ВМ65"]
        ]
        # 318: шесть пар сразу (на табличке будет «и ещё N занятий»)
        items += [
            lesson(318, f"Дисциплина {i}", "практика", at(-30), at(60), f"Преподаватель {i}", f"8ВМ6{i}")
            for i in range(1, 7)
        ]
        db.add_all(items)
        db.commit()
    finally:
        db.close()

if not SNAPSHOT_DIR:
    seed_test_data()

def lesson_to_dict(lesson):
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
    if SNAPSHOT_DIR:
        return snapshot_status(auditorium_id)
    auditorium = db.get(Auditorium, auditorium_id)
    if auditorium is None:
        raise HTTPException(status_code=404, detail="Аудитория не найдена")

    now = now_tomsk()
    day_start = now.replace(hour=0, minute=0)
    day_end = day_start + timedelta(days=1)

    # Занятия, которые пересекаются с сегодняшним днём
    lessons = (
        db.query(Lesson)
        .filter(
            Lesson.auditorium_id == auditorium_id,
            Lesson.end > day_start,
            Lesson.start < day_end,
        )
        .order_by(Lesson.start)
        .all()
    )

    # Все пары, идущие прямо сейчас, и ближайшая следующая
    current = [l for l in lessons if l.start <= now < l.end]
    following = next((l for l in lessons if l.start > now), None)

    if current:
        status = "busy"
        busy_until = busy_until_for(current, lessons)
    elif following:
        status = "free_until_next"
        busy_until = None
    else:
        status = "no_more_classes"
        busy_until = max((lesson.end for lesson in lessons), default=None)

    # Когда расписание этой аудитории получено в последний раз.
    # Неизвестно (null), если занятий нет или время не записано.
    fetched_at = (
        db.query(func.max(Lesson.fetched_at))
        .filter(Lesson.auditorium_id == auditorium_id)
        .scalar()
    )

    return {
        "auditorium": {
            "id": auditorium.id,
            "building": auditorium.building,
            "number": auditorium.number,
            "type": auditorium.type,
            "seats": auditorium.seats,
        },
        "status": status,
        "busy_until": iso(busy_until) if busy_until else None,
        # когда получено расписание (не время запроса); null, если неизвестно
        "updated_at": iso(fetched_at) if fetched_at else None,
        # когда обработан этот запрос
        "server_time": iso(now),
        "schedule_url": schedule_url(auditorium),
        "current_lessons": [lesson_to_dict(l) for l in current],
        "next_lesson": lesson_to_dict(following) if following else None,
    }


def snapshot_status(auditorium_id):
    filename = Path(SNAPSHOT_DIR) / f"{auditorium_id}.json"
    try:
        snapshot = json.loads(filename.read_text(encoding="utf-8"))
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Расписание аудитории ещё не загружено")
    now = now_tomsk()
    today = now.date().isoformat()
    fetched = datetime.fromisoformat(snapshot["updated_at"]).astimezone(TOMSK).replace(tzinfo=None)
    if not snapshot["first_day"] <= today <= snapshot["last_day"] or now - fetched > timedelta(hours=24):
        raise HTTPException(status_code=503, detail="Расписание устарело")
    today_lessons = []
    for lesson in snapshot["lessons"]:
        if lesson["date"] != now.strftime("%d.%m.%Y"):
            continue
        start, end = lesson["time"].split("-")
        today_lessons.append({
            "title": lesson["subject"], "kind": lesson["kind"],
            "start": f"{today}T{start.zfill(5)}:00+07:00",
            "end": f"{today}T{end.zfill(5)}:00+07:00",
            "teacher": lesson["teacher"] or None,
            "groups": lesson["groups"].split(", ") if lesson["groups"] else [],
            "program": None, "level": None,
        })
    today_lessons.sort(key=lambda lesson: lesson["start"])
    now_iso = iso(now)
    current = [lesson for lesson in today_lessons if lesson["start"] <= now_iso < lesson["end"]]
    following = next((lesson for lesson in today_lessons if lesson["start"] > now_iso), None)
    if current:
        status = "busy"
        busy_until = max(lesson["end"] for lesson in current)
        for lesson in today_lessons:
            if lesson["start"] > busy_until:
                break
            busy_until = max(busy_until, lesson["end"])
    elif following:
        status, busy_until = "free_until_next", None
    else:
        status = "no_more_classes"
        busy_until = max((lesson["end"] for lesson in today_lessons), default=None)
    return {
        "auditorium": {"id": auditorium_id, "building": snapshot["building"], "number": snapshot["room"]},
        "status": status, "busy_until": busy_until, "updated_at": iso(fetched), "server_time": now_iso,
        "schedule_url": snapshot["schedule_url"], "current_lessons": current, "next_lesson": following,
    }
