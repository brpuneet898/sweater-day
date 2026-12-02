"""Kamnaa - Sweater Day  |  FastAPI backend.

Run from the project root:
    uvicorn backend.main:app --reload
"""
import json
import random
import string
from datetime import datetime
from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

ROOT = Path(__file__).resolve().parent.parent
FRONTEND = ROOT / "frontend"
STORY_FILE = Path(__file__).resolve().parent / "story.json"
ORDERS_LOG = Path(__file__).resolve().parent / "orders.log"

app = FastAPI(title="Kamnaa - Sweater Day", docs_url=None, redoc_url=None)


class OrderIn(BaseModel):
    name: str = "Kamnaa"
    coupon: str = ""


@app.get("/api/health")
def health():
    return {"status": "ok", "message": "made with love"}


@app.get("/api/story")
def story():
    """All captions / texts / timings live in story.json - edit them freely."""
    with open(STORY_FILE, encoding="utf-8") as f:
        return JSONResponse(json.load(f), headers={"Cache-Control": "no-store"})


@app.post("/api/order")
def place_order(order: OrderIn):
    with open(STORY_FILE, encoding="utf-8") as f:
        cfg = json.load(f)["order"]
    code = "KMN-" + "".join(random.choices(string.digits, k=6))
    record = {
        "id": code,
        "name": order.name,
        "coupon": order.coupon,
        "total": 0,
        "placed_at": datetime.now().isoformat(timespec="seconds"),
    }
    try:  # best-effort; some hosts have a read-only disk
        with open(ORDERS_LOG, "a", encoding="utf-8") as f:
            f.write(json.dumps(record) + "\n")
    except OSError:
        pass
    return {
        "id": code,
        "status": "confirmed",
        "delivery": cfg["delivery_text"],
        "message": "Thank you for ordering!",
    }


@app.get("/")
def index():
    return FileResponse(FRONTEND / "index.html")


app.mount("/", StaticFiles(directory=FRONTEND), name="frontend")
