"""
LifeLog360 Backend API
Uses local SQLite database for all operations.
No network dependencies - works offline.
"""

from datetime import date, datetime
from uuid import uuid4
import hashlib
import hmac
import json
import os
import secrets
import sqlite3
from contextlib import contextmanager
from typing import Any, Generator

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="LifeLog360 API", version="2.0.0")

# =============================================================================
# DATABASE CONFIGURATION
# =============================================================================
DB_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data"))
DB_PATH = os.path.join(DB_DIR, "lifelog360.db")

os.makedirs(DB_DIR, exist_ok=True)


# =============================================================================
# DATABASE CONNECTION
# =============================================================================
@contextmanager
def get_db() -> Generator[sqlite3.Connection, None, None]:
    """Get a database connection with row factory."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Initialize all database tables."""
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Users table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS app_users (
                id TEXT PRIMARY KEY,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE COLLATE NOCASE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_app_users_email ON app_users(email COLLATE NOCASE)")

        # Daily notes table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS daily_notes (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                title TEXT NOT NULL,
                content TEXT NOT NULL,
                timestamp INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                images TEXT DEFAULT '[]',
                mood_emoji TEXT,
                tags TEXT DEFAULT '[]',
                is_premium INTEGER DEFAULT 0,
                pinned INTEGER DEFAULT 0,
                is_locked INTEGER DEFAULT 0,
                FOREIGN KEY (user_id) REFERENCES app_users(id)
            )
        """)
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_daily_notes_user ON daily_notes(user_id)")

        # Sleep logs table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS sleep_logs (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                hours REAL NOT NULL,
                quality TEXT NOT NULL,
                notes TEXT DEFAULT '',
                timestamp INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES app_users(id)
            )
        """)
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_sleep_logs_user ON sleep_logs(user_id)")

        # Water logs table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS water_logs (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                amount REAL NOT NULL,
                drink_type TEXT NOT NULL,
                timestamp INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES app_users(id)
            )
        """)
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_water_logs_user ON water_logs(user_id)")

        # Financial logs table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS financial_logs (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                transaction_type TEXT NOT NULL,
                amount REAL NOT NULL,
                category TEXT NOT NULL,
                note TEXT DEFAULT '',
                timestamp INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES app_users(id)
            )
        """)
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_financial_logs_user ON financial_logs(user_id)")

        # Mood logs table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS mood_logs (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                mood TEXT NOT NULL,
                emoji TEXT NOT NULL,
                note TEXT DEFAULT '',
                timestamp INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES app_users(id)
            )
        """)
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_mood_logs_user ON mood_logs(user_id)")

        # Steps logs table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS steps_logs (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                log_date TEXT NOT NULL,
                total_steps INTEGER NOT NULL DEFAULT 0,
                session_steps INTEGER NOT NULL DEFAULT 0,
                goal_steps INTEGER NOT NULL DEFAULT 10000,
                distance_km REAL NOT NULL DEFAULT 0,
                calories_kcal REAL NOT NULL DEFAULT 0,
                source TEXT NOT NULL DEFAULT 'mobile_sensor',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                UNIQUE(user_id, log_date),
                FOREIGN KEY (user_id) REFERENCES app_users(id)
            )
        """)
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_steps_logs_user_date ON steps_logs(user_id, log_date)")


# =============================================================================
# PASSWORD HASHING UTILITIES
# =============================================================================
def normalize_email(email: str) -> str:
    return email.strip().lower()


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt.encode("utf-8"), 200000
    )
    return f"{salt}${digest.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt, expected_hex = stored_hash.split("$", 1)
    except ValueError:
        return False
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt.encode("utf-8"), 200000
    )
    return hmac.compare_digest(digest.hex(), expected_hex)


# =============================================================================
# HELPER FUNCTIONS
# =============================================================================
def row_to_dict(row: sqlite3.Row | None) -> dict | None:
    """Convert SQLite Row to dict."""
    if row is None:
        return None
    return dict(row)


def rows_to_list(rows: list[sqlite3.Row]) -> list[dict]:
    """Convert list of SQLite Rows to list of dicts."""
    return [dict(row) for row in rows]


def parse_json_field(value: str | None, default: Any = None) -> Any:
    """Parse JSON field from SQLite."""
    if value is None:
        return default
    try:
        return json.loads(value)
    except json.JSONDecodeError:
        return default


# =============================================================================
# STARTUP EVENT
# =============================================================================
@app.on_event("startup")
async def startup_event():
    print(f"📁 Database path: {DB_PATH}")
    init_db()
    print("✓ SQLite database initialized successfully")


# =============================================================================
# PYDANTIC MODELS
# =============================================================================
class ImageData(BaseModel):
    uri: str
    size_bytes: int | None = None


class DailyNoteIn(BaseModel):
    user_id: str = Field(min_length=1)
    title: str = Field(min_length=1, max_length=120)
    content: str = Field(min_length=1)
    images: list[ImageData] = Field(default_factory=list)
    mood_emoji: str | None = None
    tags: list[str] = Field(default_factory=list)
    is_premium: bool = False
    pinned: bool = False
    is_locked: bool = False


class DailyNote(DailyNoteIn):
    id: str
    timestamp: int
    created_at: str


class DailyNoteUpdate(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    content: str = Field(min_length=1)


class SleepLogIn(BaseModel):
    user_id: str = Field(min_length=1)
    hours: float = Field(gt=0, le=24)
    quality: str = Field(pattern="^(poor|okay|good)$")
    notes: str = ""


class SleepLog(SleepLogIn):
    id: str
    timestamp: int
    created_at: str


class SleepLogUpdate(BaseModel):
    hours: float = Field(gt=0, le=24)
    quality: str = Field(pattern="^(poor|okay|good)$")
    notes: str = ""


class WaterLogIn(BaseModel):
    user_id: str = Field(min_length=1)
    amount: float = Field(gt=0)
    drink_type: str = Field(pattern="^(water|tea|juice|coffee)$")


class WaterLog(WaterLogIn):
    id: str
    timestamp: int
    created_at: str


class WaterLogUpdate(BaseModel):
    amount: float = Field(gt=0)
    drink_type: str = Field(pattern="^(water|tea|juice|coffee)$")


class FinancialLogIn(BaseModel):
    user_id: str = Field(min_length=1)
    transaction_type: str = Field(pattern="^(income|expense)$")
    amount: float = Field(gt=0)
    category: str = Field(min_length=1, max_length=64)
    note: str = ""


class FinancialLog(FinancialLogIn):
    id: str
    timestamp: int
    created_at: str


class MoodLogIn(BaseModel):
    user_id: str = Field(min_length=1)
    mood: str = Field(min_length=1, max_length=32)
    emoji: str = Field(min_length=1, max_length=8)
    note: str = ""


class MoodLog(MoodLogIn):
    id: str
    timestamp: int
    created_at: str


class StepsSyncIn(BaseModel):
    user_id: str = Field(min_length=1)
    total_steps: int = Field(ge=0)
    session_steps: int = Field(default=0, ge=0)
    goal_steps: int = Field(default=10000, ge=1000, le=100000)
    log_date: str | None = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    source: str = Field(default="mobile_sensor", min_length=3, max_length=32)


def resolve_log_date(log_date: str | None) -> date:
    if not log_date:
        return datetime.now().date()
    return datetime.strptime(log_date, "%Y-%m-%d").date()


class AuthSignUpIn(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=6, max_length=200)


class AuthLoginIn(BaseModel):
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=1, max_length=200)


# =============================================================================
# HEALTH CHECK
# =============================================================================
@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "database": "sqlite", "path": DB_PATH}


# =============================================================================
# AUTH ENDPOINTS
# =============================================================================
@app.post("/auth/signup")
def auth_signup(payload: AuthSignUpIn) -> dict:
    email = normalize_email(payload.email)
    full_name = payload.full_name.strip()
    
    if len(payload.password) < 6:
        raise HTTPException(status_code=400, detail="Password should be at least 6 characters")

    with get_db() as conn:
        cursor = conn.cursor()
        
        # Check if email already exists
        cursor.execute("SELECT id FROM app_users WHERE email = ? COLLATE NOCASE", (email,))
        if cursor.fetchone() is not None:
            raise HTTPException(status_code=409, detail="Email already registered")
        
        # Create user
        user_id = str(uuid4())
        created_at = datetime.now().isoformat()
        hashed = hash_password(payload.password)
        
        cursor.execute(
            "INSERT INTO app_users (id, full_name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
            (user_id, full_name, email, hashed, created_at)
        )
        
        return {
            "message": "Signup successful",
            "data": {
                "id": user_id,
                "full_name": full_name,
                "email": email,
                "created_at": created_at,
            },
        }


@app.post("/auth/login")
def auth_login(payload: AuthLoginIn) -> dict:
    email = normalize_email(payload.email)
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, full_name, email, password_hash, created_at FROM app_users WHERE email = ? COLLATE NOCASE",
            (email,)
        )
        row = cursor.fetchone()
    
    if row is None:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    user = dict(row)
    if not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    return {
        "message": "Login successful",
        "data": {
            "id": user["id"],
            "full_name": user["full_name"],
            "email": user["email"],
            "created_at": user["created_at"],
        },
    }


@app.get("/auth/users")
def auth_users() -> dict:
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id, full_name, email, created_at FROM app_users ORDER BY created_at DESC")
        rows = cursor.fetchall()
    
    return {
        "data": {
            "db_connected": True,
            "db_users": rows_to_list(rows),
        }
    }


# =============================================================================
# DAILY NOTES ENDPOINTS
# =============================================================================
@app.get("/daily-notes")
def get_daily_notes(user_id: str) -> dict[str, list[dict]]:
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """SELECT id, user_id, title, content, timestamp, created_at, 
                      images, mood_emoji, tags, is_premium, pinned, is_locked
               FROM daily_notes WHERE user_id = ? ORDER BY pinned DESC, timestamp DESC""",
            (user_id,)
        )
        rows = cursor.fetchall()
    
    notes = []
    for row in rows:
        note = dict(row)
        note["images"] = parse_json_field(note.get("images"), [])
        note["tags"] = parse_json_field(note.get("tags"), [])
        note["is_premium"] = bool(note.get("is_premium", 0))
        note["pinned"] = bool(note.get("pinned", 0))
        note["is_locked"] = bool(note.get("is_locked", 0))
        notes.append(note)
    
    return {"data": notes}


@app.post("/daily-notes")
def create_daily_note(payload: DailyNoteIn) -> dict:
    note_id = str(uuid4())
    timestamp = int(datetime.now().timestamp() * 1000)
    created_at = datetime.now().isoformat()
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """INSERT INTO daily_notes 
               (id, user_id, title, content, timestamp, created_at, images, mood_emoji, tags, is_premium, pinned, is_locked)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (note_id, payload.user_id, payload.title, payload.content, timestamp, created_at,
             json.dumps([img.dict() for img in payload.images]), payload.mood_emoji,
             json.dumps(payload.tags), int(payload.is_premium), int(payload.pinned), int(payload.is_locked))
        )
    
    return {
        "message": "Daily note received",
        "data": {
            "id": note_id,
            "user_id": payload.user_id,
            "title": payload.title,
            "content": payload.content,
            "timestamp": timestamp,
            "created_at": created_at,
            "images": [img.dict() for img in payload.images],
            "mood_emoji": payload.mood_emoji,
            "tags": payload.tags,
            "is_premium": payload.is_premium,
            "pinned": payload.pinned,
            "is_locked": payload.is_locked,
        },
    }


@app.put("/daily-notes/{note_id}")
def update_daily_note(note_id: str, payload: DailyNoteIn) -> dict:
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT id FROM daily_notes WHERE id = ?", (note_id,))
        if cursor.fetchone() is None:
            raise HTTPException(status_code=404, detail="Daily note not found")
        
        cursor.execute(
            """UPDATE daily_notes SET title = ?, content = ?, images = ?, mood_emoji = ?, 
               tags = ?, is_premium = ?, pinned = ?, is_locked = ? WHERE id = ?""",
            (payload.title, payload.content, json.dumps([img.dict() for img in payload.images]),
             payload.mood_emoji, json.dumps(payload.tags), int(payload.is_premium),
             int(payload.pinned), int(payload.is_locked), note_id)
        )
        
        cursor.execute(
            "SELECT id, user_id, title, content, timestamp, created_at, images, mood_emoji, tags, is_premium, pinned, is_locked FROM daily_notes WHERE id = ?",
            (note_id,)
        )
        row = cursor.fetchone()
    
    note = dict(row)
    note["images"] = parse_json_field(note.get("images"), [])
    note["tags"] = parse_json_field(note.get("tags"), [])
    note["is_premium"] = bool(note.get("is_premium", 0))
    note["pinned"] = bool(note.get("pinned", 0))
    note["is_locked"] = bool(note.get("is_locked", 0))
    
    return {"message": "Daily note updated", "data": note}


@app.delete("/daily-notes/{note_id}")
def delete_daily_note(note_id: str) -> dict[str, str]:
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT id FROM daily_notes WHERE id = ?", (note_id,))
        if cursor.fetchone() is None:
            raise HTTPException(status_code=404, detail="Daily note not found")
        
        cursor.execute("DELETE FROM daily_notes WHERE id = ?", (note_id,))
    
    return {"message": "Daily note deleted"}


# =============================================================================
# SLEEP LOGS ENDPOINTS
# =============================================================================
@app.get("/sleep-logs")
def get_sleep_logs(user_id: str) -> dict[str, list[dict]]:
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, user_id, hours, quality, notes, timestamp, created_at FROM sleep_logs WHERE user_id = ? ORDER BY timestamp DESC",
            (user_id,)
        )
        rows = cursor.fetchall()
    return {"data": rows_to_list(rows)}


@app.post("/sleep-logs")
def create_sleep_log(payload: SleepLogIn) -> dict:
    log_id = str(uuid4())
    timestamp = int(datetime.now().timestamp() * 1000)
    created_at = datetime.now().isoformat()
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO sleep_logs (id, user_id, hours, quality, notes, timestamp, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (log_id, payload.user_id, payload.hours, payload.quality, payload.notes, timestamp, created_at)
        )
    
    return {
        "message": "Sleep log received",
        "data": {
            "id": log_id,
            "user_id": payload.user_id,
            "hours": payload.hours,
            "quality": payload.quality,
            "notes": payload.notes,
            "timestamp": timestamp,
            "created_at": created_at,
        },
    }


@app.put("/sleep-logs/{log_id}")
def update_sleep_log(log_id: str, payload: SleepLogUpdate) -> dict:
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT id FROM sleep_logs WHERE id = ?", (log_id,))
        if cursor.fetchone() is None:
            raise HTTPException(status_code=404, detail="Sleep log not found")
        
        cursor.execute(
            "UPDATE sleep_logs SET hours = ?, quality = ?, notes = ? WHERE id = ?",
            (payload.hours, payload.quality, payload.notes, log_id)
        )
        
        cursor.execute("SELECT * FROM sleep_logs WHERE id = ?", (log_id,))
        row = cursor.fetchone()
    
    return {"message": "Sleep log updated", "data": dict(row)}


@app.delete("/sleep-logs/{log_id}")
def delete_sleep_log(log_id: str) -> dict[str, str]:
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT id FROM sleep_logs WHERE id = ?", (log_id,))
        if cursor.fetchone() is None:
            raise HTTPException(status_code=404, detail="Sleep log not found")
        
        cursor.execute("DELETE FROM sleep_logs WHERE id = ?", (log_id,))
    
    return {"message": "Sleep log deleted"}


# =============================================================================
# WATER LOGS ENDPOINTS
# =============================================================================
@app.get("/water-logs")
def get_water_logs(user_id: str) -> dict[str, list[dict]]:
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, user_id, amount, drink_type, timestamp, created_at FROM water_logs WHERE user_id = ? ORDER BY timestamp DESC",
            (user_id,)
        )
        rows = cursor.fetchall()
    return {"data": rows_to_list(rows)}


@app.post("/water-logs")
def create_water_log(payload: WaterLogIn) -> dict:
    log_id = str(uuid4())
    timestamp = int(datetime.now().timestamp() * 1000)
    created_at = datetime.now().isoformat()
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO water_logs (id, user_id, amount, drink_type, timestamp, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (log_id, payload.user_id, payload.amount, payload.drink_type, timestamp, created_at)
        )
    
    return {
        "message": "Water log received",
        "data": {
            "id": log_id,
            "user_id": payload.user_id,
            "amount": payload.amount,
            "drink_type": payload.drink_type,
            "timestamp": timestamp,
            "created_at": created_at,
        },
    }


@app.put("/water-logs/{log_id}")
def update_water_log(log_id: str, payload: WaterLogUpdate) -> dict:
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT id FROM water_logs WHERE id = ?", (log_id,))
        if cursor.fetchone() is None:
            raise HTTPException(status_code=404, detail="Water log not found")
        
        cursor.execute(
            "UPDATE water_logs SET amount = ?, drink_type = ? WHERE id = ?",
            (payload.amount, payload.drink_type, log_id)
        )
        
        cursor.execute("SELECT * FROM water_logs WHERE id = ?", (log_id,))
        row = cursor.fetchone()
    
    return {"message": "Water log updated", "data": dict(row)}


@app.delete("/water-logs/{log_id}")
def delete_water_log(log_id: str) -> dict[str, str]:
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT id FROM water_logs WHERE id = ?", (log_id,))
        if cursor.fetchone() is None:
            raise HTTPException(status_code=404, detail="Water log not found")
        
        cursor.execute("DELETE FROM water_logs WHERE id = ?", (log_id,))
    
    return {"message": "Water log deleted"}


# =============================================================================
# FINANCIAL LOGS ENDPOINTS
# =============================================================================
@app.get("/financial-logs")
def get_financial_logs(user_id: str) -> dict[str, list[dict]]:
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, user_id, transaction_type, amount, category, note, timestamp, created_at FROM financial_logs WHERE user_id = ? ORDER BY timestamp DESC",
            (user_id,)
        )
        rows = cursor.fetchall()
    return {"data": rows_to_list(rows)}


@app.post("/financial-logs")
def create_financial_log(payload: FinancialLogIn) -> dict:
    log_id = str(uuid4())
    timestamp = int(datetime.now().timestamp() * 1000)
    created_at = datetime.now().isoformat()
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO financial_logs (id, user_id, transaction_type, amount, category, note, timestamp, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (log_id, payload.user_id, payload.transaction_type, payload.amount, payload.category, payload.note, timestamp, created_at)
        )
    
    return {
        "message": "Financial log received",
        "data": {
            "id": log_id,
            "user_id": payload.user_id,
            "transaction_type": payload.transaction_type,
            "amount": payload.amount,
            "category": payload.category,
            "note": payload.note,
            "timestamp": timestamp,
            "created_at": created_at,
        },
    }


# =============================================================================
# MOOD LOGS ENDPOINTS
# =============================================================================
@app.get("/mood-logs")
def get_mood_logs(user_id: str) -> dict[str, list[dict]]:
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, user_id, mood, emoji, note, timestamp, created_at FROM mood_logs WHERE user_id = ? ORDER BY timestamp DESC",
            (user_id,)
        )
        rows = cursor.fetchall()
    return {"data": rows_to_list(rows)}


@app.post("/mood-logs")
def create_mood_log(payload: MoodLogIn) -> dict:
    log_id = str(uuid4())
    timestamp = int(datetime.now().timestamp() * 1000)
    created_at = datetime.now().isoformat()
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO mood_logs (id, user_id, mood, emoji, note, timestamp, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (log_id, payload.user_id, payload.mood, payload.emoji, payload.note, timestamp, created_at)
        )
    
    return {
        "message": "Mood log received",
        "data": {
            "id": log_id,
            "user_id": payload.user_id,
            "mood": payload.mood,
            "emoji": payload.emoji,
            "note": payload.note,
            "timestamp": timestamp,
            "created_at": created_at,
        },
    }


# =============================================================================
# STEPS LOGS ENDPOINTS
# =============================================================================
@app.get("/steps-logs/today")
def get_today_steps_log(user_id: str, log_date: str | None = None) -> dict:
    requested_date = resolve_log_date(log_date).isoformat()
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT * FROM steps_logs WHERE user_id = ? AND log_date = ?",
            (user_id, requested_date)
        )
        row = cursor.fetchone()
    
    if row is None:
        now_iso = datetime.now().isoformat()
        return {
            "data": {
                "id": None,
                "user_id": user_id,
                "log_date": requested_date,
                "total_steps": 0,
                "session_steps": 0,
                "goal_steps": 10000,
                "distance_km": 0.0,
                "calories_kcal": 0.0,
                "source": "mobile_sensor",
                "created_at": now_iso,
                "updated_at": now_iso,
            }
        }
    
    return {"data": dict(row)}


@app.post("/steps-logs/sync")
def sync_steps_log(payload: StepsSyncIn) -> dict:
    requested_date = resolve_log_date(payload.log_date).isoformat()
    current_time = datetime.now().isoformat()
    
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute(
            "SELECT id, total_steps, session_steps FROM steps_logs WHERE user_id = ? AND log_date = ?",
            (payload.user_id, requested_date)
        )
        existing = cursor.fetchone()
        
        new_total = payload.total_steps
        new_session = payload.session_steps
        
        if existing:
            existing_dict = dict(existing)
            new_total = max(existing_dict.get("total_steps", 0), payload.total_steps)
            new_session = max(existing_dict.get("session_steps", 0), payload.session_steps)
            
            cursor.execute(
                """UPDATE steps_logs SET total_steps = ?, session_steps = ?, goal_steps = ?,
                   distance_km = ?, calories_kcal = ?, source = ?, updated_at = ?
                   WHERE id = ?""",
                (new_total, new_session, payload.goal_steps,
                 round(new_total * 0.00078, 4), round(new_total * 0.04, 2),
                 payload.source, current_time, existing_dict["id"])
            )
            
            cursor.execute("SELECT * FROM steps_logs WHERE id = ?", (existing_dict["id"],))
            row = cursor.fetchone()
        else:
            log_id = str(uuid4())
            cursor.execute(
                """INSERT INTO steps_logs 
                   (id, user_id, log_date, total_steps, session_steps, goal_steps,
                    distance_km, calories_kcal, source, created_at, updated_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (log_id, payload.user_id, requested_date, new_total, new_session,
                 payload.goal_steps, round(new_total * 0.00078, 4), round(new_total * 0.04, 2),
                 payload.source, current_time, current_time)
            )
            
            cursor.execute("SELECT * FROM steps_logs WHERE id = ?", (log_id,))
            row = cursor.fetchone()
    
    return {"message": "Steps synced", "data": dict(row)}


@app.get("/steps-logs/history")
def get_steps_history(user_id: str, days: int = 7) -> dict[str, list[dict]]:
    safe_days = max(1, min(days, 60))
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT * FROM steps_logs WHERE user_id = ? ORDER BY log_date DESC LIMIT ?",
            (user_id, safe_days)
        )
        rows = cursor.fetchall()
    
    return {"data": rows_to_list(rows)}

