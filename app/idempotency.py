import hashlib
import json
from datetime import datetime, timezone
from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from app.models import IdempotencyKey

def run_idempotent(db, key, payload, action):
    """Выполняет action один раз на ключ. Повтор с тем же ключом и данными
    возвращает прежний результат. action не должен вызывать commit сам:
    результат и ключ сохраняются вместе одной транзакцией."""
    digest = hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()

    saved = db.get(IdempotencyKey, key)
    if saved:
        if saved.request_hash != digest:
            raise HTTPException(409, "Ключ уже использован с другими данными")
        return saved.response

    result = action()
    db.add(IdempotencyKey(
        key=key,
        request_hash=digest,
        response=result,
        created_at=datetime.now(timezone.utc),
    ))
    try:
        db.commit()
    except IntegrityError:
        # параллельный запрос с тем же ключом успел раньше: отдаём его результат
        db.rollback()
        return db.get(IdempotencyKey, key).response
    return result