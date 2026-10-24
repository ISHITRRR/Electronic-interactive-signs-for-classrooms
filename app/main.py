from fastapi import FastAPI
from datetime import datetime, timezone

app = FastAPI(
    title="Door Plates API",
    description="Электронные таблички",
    version="0.1.0",
)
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