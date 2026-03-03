from datetime import date, datetime
from uuid import uuid4
from contextlib import contextmanager
from typing import Generator
import hashlib
import hmac
import json
import os
import secrets

import psycopg
from psycopg.rows import dict_row
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="LifeLog360 API", version="1.0.0")

# Database connection string - password is URL encoded for special characters
# Original password: Praba@261300
DATABASE_URL = "postgresql://postgres:Praba%40261300@db.wqwsnshzqtggiaxqtfor.supabase.co:5432/postgres"
LOCAL_USERS_FILE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "users_local.json"))


# Database connection pool helper
@contextmanager
def get_db_connection() -> Generator[psycopg.Connection, None, None]:
    """Context manager for database connections."""
    conn = psycopg.connect(DATABASE_URL, connect_timeout=5)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Initialize database tables if they don't exist."""
    with get_db_connection() as conn:
        cursor = conn.cursor()
        
        # Create daily_notes table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS app_users (
                id VARCHAR(255) PRIMARY KEY,
                full_name VARCHAR(120) NOT NULL,
                email VARCHAR(255) NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TIMESTAMP NOT NULL
            )
        """)

        cursor.execute(
            "CREATE INDEX IF NOT EXISTS idx_app_users_email ON app_users(email)"
        )

        # Create daily_notes table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS daily_notes (
                id VARCHAR(255) PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                title VARCHAR(120) NOT NULL,
                content TEXT NOT NULL,
                timestamp BIGINT NOT NULL,
                created_at TIMESTAMP NOT NULL,
                images JSONB DEFAULT '[]'::jsonb,
                mood_emoji VARCHAR(10),
                tags TEXT[],
                is_premium BOOLEAN DEFAULT FALSE,
                pinned BOOLEAN DEFAULT FALSE,
                is_locked BOOLEAN DEFAULT FALSE
            )
        """)
        
        # Create indexes for better performance
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_daily_notes_user_timestamp 
            ON daily_notes(user_id, timestamp DESC)
        """)
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_daily_notes_tags 
            ON daily_notes USING GIN(tags)
        """)
        
        # Create sleep_logs table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS sleep_logs (
                id VARCHAR(255) PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                hours FLOAT NOT NULL,
                quality VARCHAR(50) NOT NULL,
                notes TEXT,
                timestamp BIGINT NOT NULL,
                created_at TIMESTAMP NOT NULL
            )
        """)
        
        # Create water_logs table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS water_logs (
                id VARCHAR(255) PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                amount FLOAT NOT NULL,
                drink_type VARCHAR(50) NOT NULL,
                timestamp BIGINT NOT NULL,
                created_at TIMESTAMP NOT NULL
            )
        """)
        
        # Create financial_logs table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS financial_logs (
                id VARCHAR(255) PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                transaction_type VARCHAR(50) NOT NULL,
                amount FLOAT NOT NULL,
                category VARCHAR(64) NOT NULL,
                note TEXT,
                timestamp BIGINT NOT NULL,
                created_at TIMESTAMP NOT NULL
            )
        """)
        
        # Create mood_logs table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS mood_logs (
                id VARCHAR(255) PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                mood VARCHAR(32) NOT NULL,
                emoji VARCHAR(8) NOT NULL,
                note TEXT,
                timestamp BIGINT NOT NULL,
                created_at TIMESTAMP NOT NULL
            )
        """)

        # Create steps_logs table (daily aggregate per user)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS steps_logs (
                id VARCHAR(255) PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                log_date DATE NOT NULL,
                total_steps INTEGER NOT NULL DEFAULT 0,
                session_steps INTEGER NOT NULL DEFAULT 0,
                goal_steps INTEGER NOT NULL DEFAULT 10000,
                distance_km DOUBLE PRECISION NOT NULL DEFAULT 0,
                calories_kcal DOUBLE PRECISION NOT NULL DEFAULT 0,
                source VARCHAR(32) NOT NULL DEFAULT 'mobile_sensor',
                created_at TIMESTAMP NOT NULL,
                updated_at TIMESTAMP NOT NULL,
                UNIQUE (user_id, log_date)
            )
        """)

        cursor.execute(
            "CREATE INDEX IF NOT EXISTS idx_steps_logs_user_date ON steps_logs (user_id, log_date DESC)"
        )
        
        cursor.close()


def normalize_email(email: str) -> str:
    return email.strip().lower()


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 200000)
    return f"{salt}${digest.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt, expected_hex = stored_hash.split("$", 1)
    except ValueError:
        return False

    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 200000)
    return hmac.compare_digest(digest.hex(), expected_hex)


def load_local_users() -> list[dict]:
    if not os.path.exists(LOCAL_USERS_FILE):
        return []

    with open(LOCAL_USERS_FILE, "r", encoding="utf-8") as file:
        try:
            payload = json.load(file)
            return payload if isinstance(payload, list) else []
        except json.JSONDecodeError:
            return []


def find_local_user_by_email(email: str) -> dict | None:
    normalized = normalize_email(email)
    users = load_local_users()
    return next(
        (row for row in users if normalize_email(str(row.get("email", ""))) == normalized),
        None,
    )


def upsert_local_user(*, user_id: str, full_name: str, email: str, password_hash: str, created_at: str) -> None:
    normalized = normalize_email(email)
    users = load_local_users()
    users = [row for row in users if normalize_email(str(row.get("email", ""))) != normalized]
    users.append(
        {
            "id": user_id,
            "full_name": full_name.strip(),
            "email": normalized,
            "password_hash": password_hash,
            "created_at": created_at,
        }
    )
    save_local_users(users)


def get_db_user_by_email(email: str) -> dict | None:
    with get_db_connection() as conn:
        cursor = conn.cursor(row_factory=dict_row)
        cursor.execute(
            """
            SELECT id, full_name, email, password_hash,
                   to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') as created_at
            FROM app_users
            WHERE email = %s
            LIMIT 1
            """,
            (normalize_email(email),),
        )
        user = cursor.fetchone()
        cursor.close()
        return dict(user) if user else None


def save_local_users(users: list[dict]) -> None:
    os.makedirs(os.path.dirname(LOCAL_USERS_FILE), exist_ok=True)
    with open(LOCAL_USERS_FILE, "w", encoding="utf-8") as file:
        json.dump(users, file, ensure_ascii=False, indent=2)


def to_public_user(user_row: dict) -> dict:
    return {
        "id": user_row["id"],
        "full_name": user_row["full_name"],
        "email": user_row["email"],
        "created_at": user_row["created_at"],
    }


# Initialize database on startup
@app.on_event("startup")
async def startup_event():
    try:
        init_db()
        print("✓ Database initialized successfully")
    except Exception as e:
        print(f"⚠ Warning: Could not initialize database: {e}")
        print("⚠ API will continue but database operations may fail")


# Pydantic Models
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


# Health check endpoint
@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/auth/signup")
def auth_signup(payload: AuthSignUpIn) -> dict:
    email = normalize_email(payload.email)
    full_name = payload.full_name.strip()
    if len(payload.password) < 6:
        raise HTTPException(status_code=400, detail="Password should be at least 6 characters")

    user_id = str(uuid4())
    created_at = datetime.now()
    created_iso = created_at.isoformat()
    hashed = hash_password(payload.password)

    try:
        existing_db_user = get_db_user_by_email(email)
        if existing_db_user is not None:
            raise HTTPException(status_code=409, detail="Email already registered")

        with get_db_connection() as conn:
            cursor = conn.cursor(row_factory=dict_row)
            cursor.execute(
                """
                INSERT INTO app_users (id, full_name, email, password_hash, created_at)
                VALUES (%s, %s, %s, %s, %s)
                RETURNING id, full_name, email,
                          to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') as created_at
                """,
                (user_id, full_name, email, hashed, created_at),
            )
            created_user = cursor.fetchone()
            cursor.close()

        return {"message": "Signup successful", "data": dict(created_user)}
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=503, detail="Database unavailable")


@app.post("/auth/login")
def auth_login(payload: AuthLoginIn) -> dict:
    email = normalize_email(payload.email)
    try:
        db_user = get_db_user_by_email(email)
    except Exception:
        raise HTTPException(status_code=503, detail="Database unavailable")

    if db_user is not None:
        if not verify_password(payload.password, str(db_user.get("password_hash", ""))):
            raise HTTPException(status_code=401, detail="Invalid email or password")

        return {
            "message": "Login successful",
            "data": {
                "id": db_user["id"],
                "full_name": db_user["full_name"],
                "email": db_user["email"],
                "created_at": db_user["created_at"],
            },
        }

    raise HTTPException(status_code=401, detail="Invalid email or password")


@app.get("/auth/users")
def auth_users() -> dict:
    db_users: list[dict] = []
    db_connected = True

    try:
        with get_db_connection() as conn:
            cursor = conn.cursor(row_factory=dict_row)
            cursor.execute(
                """
                SELECT id, full_name, email,
                       to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') as created_at
                FROM app_users
                ORDER BY created_at DESC
                """
            )
            rows = cursor.fetchall()
            cursor.close()
            db_users = [dict(row) for row in rows]
    except Exception:
        db_connected = False

    return {
        "data": {
            "db_connected": db_connected,
            "db_users": db_users,
        }
    }


# ============= DAILY NOTES ENDPOINTS =============
@app.get("/daily-notes")
def get_daily_notes(user_id: str) -> dict[str, list[dict]]:
    with get_db_connection() as conn:
        cursor = conn.cursor(row_factory=dict_row)
        cursor.execute(
            """
            SELECT id, user_id, title, content, timestamp, 
                   to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') as created_at,
                   images, mood_emoji, tags, is_premium, pinned, is_locked
            FROM daily_notes 
            WHERE user_id = %s 
            ORDER BY pinned DESC, timestamp DESC
            """,
            (user_id,)
        )
        notes = cursor.fetchall()
        cursor.close()
        return {"data": [dict(note) for note in notes]}


@app.post("/daily-notes")
def create_daily_note(payload: DailyNoteIn) -> dict:
    import json
    
    note_id = str(uuid4())
    timestamp = int(datetime.now().timestamp() * 1000)
    created_at = datetime.now()
    
    # Convert images to JSON
    images_json = json.dumps([img.dict() for img in payload.images])
    
    with get_db_connection() as conn:
        cursor = conn.cursor(row_factory=dict_row)
        cursor.execute(
            """
            INSERT INTO daily_notes 
            (id, user_id, title, content, timestamp, created_at, images, mood_emoji, tags, is_premium, pinned, is_locked)
            VALUES (%s, %s, %s, %s, %s, %s, %s::jsonb, %s, %s, %s, %s, %s)
            RETURNING id, user_id, title, content, timestamp, 
                      to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') as created_at,
                      images, mood_emoji, tags, is_premium, pinned, is_locked
            """,
            (note_id, payload.user_id, payload.title, payload.content, timestamp, created_at,
             images_json, payload.mood_emoji, payload.tags, payload.is_premium, payload.pinned, payload.is_locked)
        )
        created_note = cursor.fetchone()
        cursor.close()
        
        return {
            "message": "Daily note received",
            "data": dict(created_note),
        }


@app.put("/daily-notes/{note_id}")
def update_daily_note(note_id: str, payload: DailyNoteIn) -> dict:
    import json
    
    with get_db_connection() as conn:
        cursor = conn.cursor(row_factory=dict_row)
        
        # Check if note exists
        cursor.execute("SELECT id FROM daily_notes WHERE id = %s", (note_id,))
        if cursor.fetchone() is None:
            cursor.close()
            raise HTTPException(status_code=404, detail="Daily note not found")
        
        # Convert images to JSON
        images_json = json.dumps([img.dict() for img in payload.images])
        
        # Update the note
        cursor.execute(
            """
            UPDATE daily_notes 
            SET title = %s, content = %s, images = %s::jsonb, mood_emoji = %s, tags = %s, is_premium = %s, pinned = %s, is_locked = %s
            WHERE id = %s
            RETURNING id, user_id, title, content, timestamp, 
                      to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') as created_at,
                      images, mood_emoji, tags, is_premium, pinned, is_locked
            """,
            (payload.title, payload.content, images_json, payload.mood_emoji, payload.tags, 
             payload.is_premium, payload.pinned, payload.is_locked, note_id)
        )
        updated_note = cursor.fetchone()
        cursor.close()
        
        return {
            "message": "Daily note updated",
            "data": dict(updated_note),
        }


@app.delete("/daily-notes/{note_id}")
def delete_daily_note(note_id: str) -> dict[str, str]:
    with get_db_connection() as conn:
        cursor = conn.cursor()
        
        # Check if note exists
        cursor.execute("SELECT id FROM daily_notes WHERE id = %s", (note_id,))
        if cursor.fetchone() is None:
            cursor.close()
            raise HTTPException(status_code=404, detail="Daily note not found")
        
        # Delete the note
        cursor.execute("DELETE FROM daily_notes WHERE id = %s", (note_id,))
        cursor.close()
        
        return {"message": "Daily note deleted"}


# ============= SLEEP LOGS ENDPOINTS =============
@app.get("/sleep-logs")
def get_sleep_logs(user_id: str) -> dict[str, list[dict]]:
    with get_db_connection() as conn:
        cursor = conn.cursor(row_factory=dict_row)
        cursor.execute(
            """
            SELECT id, user_id, hours, quality, notes, timestamp, 
                   to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') as created_at
            FROM sleep_logs 
            WHERE user_id = %s 
            ORDER BY timestamp DESC
            """,
            (user_id,)
        )
        logs = cursor.fetchall()
        cursor.close()
        return {"data": [dict(log) for log in logs]}


@app.post("/sleep-logs")
def create_sleep_log(payload: SleepLogIn) -> dict:
    log_id = str(uuid4())
    timestamp = int(datetime.now().timestamp() * 1000)
    created_at = datetime.now()
    
    with get_db_connection() as conn:
        cursor = conn.cursor(row_factory=dict_row)
        cursor.execute(
            """
            INSERT INTO sleep_logs (id, user_id, hours, quality, notes, timestamp, created_at)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            RETURNING id, user_id, hours, quality, notes, timestamp, 
                      to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') as created_at
            """,
            (log_id, payload.user_id, payload.hours, payload.quality, payload.notes, timestamp, created_at)
        )
        created_log = cursor.fetchone()
        cursor.close()
        
        return {
            "message": "Sleep log received",
            "data": dict(created_log),
        }


@app.put("/sleep-logs/{log_id}")
def update_sleep_log(log_id: str, payload: SleepLogUpdate) -> dict:
    with get_db_connection() as conn:
        cursor = conn.cursor(row_factory=dict_row)
        
        # Check if log exists
        cursor.execute("SELECT id FROM sleep_logs WHERE id = %s", (log_id,))
        if cursor.fetchone() is None:
            cursor.close()
            raise HTTPException(status_code=404, detail="Sleep log not found")
        
        # Update the log
        cursor.execute(
            """
            UPDATE sleep_logs 
            SET hours = %s, quality = %s, notes = %s
            WHERE id = %s
            RETURNING id, user_id, hours, quality, notes, timestamp, 
                      to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') as created_at
            """,
            (payload.hours, payload.quality, payload.notes, log_id)
        )
        updated_log = cursor.fetchone()
        cursor.close()
        
        return {
            "message": "Sleep log updated",
            "data": dict(updated_log),
        }


@app.delete("/sleep-logs/{log_id}")
def delete_sleep_log(log_id: str) -> dict[str, str]:
    with get_db_connection() as conn:
        cursor = conn.cursor()
        
        # Check if log exists
        cursor.execute("SELECT id FROM sleep_logs WHERE id = %s", (log_id,))
        if cursor.fetchone() is None:
            cursor.close()
            raise HTTPException(status_code=404, detail="Sleep log not found")
        
        # Delete the log
        cursor.execute("DELETE FROM sleep_logs WHERE id = %s", (log_id,))
        cursor.close()
        
        return {"message": "Sleep log deleted"}


# ============= WATER LOGS ENDPOINTS =============
@app.get("/water-logs")
def get_water_logs(user_id: str) -> dict[str, list[dict]]:
    with get_db_connection() as conn:
        cursor = conn.cursor(row_factory=dict_row)
        cursor.execute(
            """
            SELECT id, user_id, amount, drink_type, timestamp, 
                   to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') as created_at
            FROM water_logs 
            WHERE user_id = %s 
            ORDER BY timestamp DESC
            """,
            (user_id,)
        )
        logs = cursor.fetchall()
        cursor.close()
        return {"data": [dict(log) for log in logs]}


@app.post("/water-logs")
def create_water_log(payload: WaterLogIn) -> dict:
    log_id = str(uuid4())
    timestamp = int(datetime.now().timestamp() * 1000)
    created_at = datetime.now()
    
    with get_db_connection() as conn:
        cursor = conn.cursor(row_factory=dict_row)
        cursor.execute(
            """
            INSERT INTO water_logs (id, user_id, amount, drink_type, timestamp, created_at)
            VALUES (%s, %s, %s, %s, %s, %s)
            RETURNING id, user_id, amount, drink_type, timestamp, 
                      to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') as created_at
            """,
            (log_id, payload.user_id, payload.amount, payload.drink_type, timestamp, created_at)
        )
        created_log = cursor.fetchone()
        cursor.close()
        
        return {
            "message": "Water log received",
            "data": dict(created_log),
        }


@app.put("/water-logs/{log_id}")
def update_water_log(log_id: str, payload: WaterLogUpdate) -> dict:
    with get_db_connection() as conn:
        cursor = conn.cursor(row_factory=dict_row)
        
        # Check if log exists
        cursor.execute("SELECT id FROM water_logs WHERE id = %s", (log_id,))
        if cursor.fetchone() is None:
            cursor.close()
            raise HTTPException(status_code=404, detail="Water log not found")
        
        # Update the log
        cursor.execute(
            """
            UPDATE water_logs 
            SET amount = %s, drink_type = %s
            WHERE id = %s
            RETURNING id, user_id, amount, drink_type, timestamp, 
                      to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') as created_at
            """,
            (payload.amount, payload.drink_type, log_id)
        )
        updated_log = cursor.fetchone()
        cursor.close()
        
        return {
            "message": "Water log updated",
            "data": dict(updated_log),
        }


@app.delete("/water-logs/{log_id}")
def delete_water_log(log_id: str) -> dict[str, str]:
    with get_db_connection() as conn:
        cursor = conn.cursor()
        
        # Check if log exists
        cursor.execute("SELECT id FROM water_logs WHERE id = %s", (log_id,))
        if cursor.fetchone() is None:
            cursor.close()
            raise HTTPException(status_code=404, detail="Water log not found")
        
        # Delete the log
        cursor.execute("DELETE FROM water_logs WHERE id = %s", (log_id,))
        cursor.close()
        
        return {"message": "Water log deleted"}


# ============= FINANCIAL LOGS ENDPOINTS =============
@app.get("/financial-logs")
def get_financial_logs(user_id: str) -> dict[str, list[dict]]:
    with get_db_connection() as conn:
        cursor = conn.cursor(row_factory=dict_row)
        cursor.execute(
            """
            SELECT id, user_id, transaction_type, amount, category, note, timestamp, 
                   to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') as created_at
            FROM financial_logs 
            WHERE user_id = %s 
            ORDER BY timestamp DESC
            """,
            (user_id,)
        )
        logs = cursor.fetchall()
        cursor.close()
        return {"data": [dict(log) for log in logs]}


@app.post("/financial-logs")
def create_financial_log(payload: FinancialLogIn) -> dict:
    log_id = str(uuid4())
    timestamp = int(datetime.now().timestamp() * 1000)
    created_at = datetime.now()
    
    with get_db_connection() as conn:
        cursor = conn.cursor(row_factory=dict_row)
        cursor.execute(
            """
            INSERT INTO financial_logs (id, user_id, transaction_type, amount, category, note, timestamp, created_at)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            RETURNING id, user_id, transaction_type, amount, category, note, timestamp, 
                      to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') as created_at
            """,
            (log_id, payload.user_id, payload.transaction_type, payload.amount, payload.category, payload.note, timestamp, created_at)
        )
        created_log = cursor.fetchone()
        cursor.close()
        
        return {
            "message": "Financial log received",
            "data": dict(created_log),
        }


# ============= MOOD LOGS ENDPOINTS =============
@app.get("/mood-logs")
def get_mood_logs(user_id: str) -> dict[str, list[dict]]:
    with get_db_connection() as conn:
        cursor = conn.cursor(row_factory=dict_row)
        cursor.execute(
            """
            SELECT id, user_id, mood, emoji, note, timestamp, 
                   to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') as created_at
            FROM mood_logs 
            WHERE user_id = %s 
            ORDER BY timestamp DESC
            """,
            (user_id,)
        )
        logs = cursor.fetchall()
        cursor.close()
        return {"data": [dict(log) for log in logs]}


@app.post("/mood-logs")
def create_mood_log(payload: MoodLogIn) -> dict:
    log_id = str(uuid4())
    timestamp = int(datetime.now().timestamp() * 1000)
    created_at = datetime.now()
    
    with get_db_connection() as conn:
        cursor = conn.cursor(row_factory=dict_row)
        cursor.execute(
            """
            INSERT INTO mood_logs (id, user_id, mood, emoji, note, timestamp, created_at)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            RETURNING id, user_id, mood, emoji, note, timestamp, 
                      to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') as created_at
            """,
            (log_id, payload.user_id, payload.mood, payload.emoji, payload.note, timestamp, created_at)
        )
        created_log = cursor.fetchone()
        cursor.close()
        
        return {
            "message": "Mood log received",
            "data": dict(created_log),
        }


# ============= STEPS LOGS ENDPOINTS =============
@app.get("/steps-logs/today")
def get_today_steps_log(user_id: str, log_date: str | None = None) -> dict:
    requested_date = resolve_log_date(log_date)

    with get_db_connection() as conn:
        cursor = conn.cursor(row_factory=dict_row)
        cursor.execute(
            """
            SELECT id, user_id, to_char(log_date, 'YYYY-MM-DD') AS log_date,
                   total_steps, session_steps, goal_steps, distance_km, calories_kcal,
                   source,
                   to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') AS created_at,
                   to_char(updated_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') AS updated_at
            FROM steps_logs
            WHERE user_id = %s AND log_date = %s
            LIMIT 1
            """,
            (user_id, requested_date),
        )
        row = cursor.fetchone()
        cursor.close()

    if row is None:
        now_iso = datetime.now().isoformat()
        return {
            "data": {
                "id": None,
                "user_id": user_id,
                "log_date": requested_date.isoformat(),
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
    requested_date = resolve_log_date(payload.log_date)
    current_time = datetime.now()

    with get_db_connection() as conn:
        cursor = conn.cursor(row_factory=dict_row)
        cursor.execute(
            """
            INSERT INTO steps_logs (
                id, user_id, log_date, total_steps, session_steps, goal_steps,
                distance_km, calories_kcal, source, created_at, updated_at
            )
            VALUES (
                %s, %s, %s, %s, %s, %s,
                %s, %s, %s, %s, %s
            )
            ON CONFLICT (user_id, log_date)
            DO UPDATE SET
                total_steps = GREATEST(steps_logs.total_steps, EXCLUDED.total_steps),
                session_steps = GREATEST(steps_logs.session_steps, EXCLUDED.session_steps),
                goal_steps = EXCLUDED.goal_steps,
                source = EXCLUDED.source,
                updated_at = EXCLUDED.updated_at,
                distance_km = (GREATEST(steps_logs.total_steps, EXCLUDED.total_steps) * 0.00078)::double precision,
                calories_kcal = (GREATEST(steps_logs.total_steps, EXCLUDED.total_steps) * 0.04)::double precision
            RETURNING
                id, user_id, to_char(log_date, 'YYYY-MM-DD') AS log_date,
                total_steps, session_steps, goal_steps, distance_km, calories_kcal,
                source,
                to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') AS created_at,
                to_char(updated_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') AS updated_at
            """,
            (
                str(uuid4()),
                payload.user_id,
                requested_date,
                payload.total_steps,
                payload.session_steps,
                payload.goal_steps,
                payload.total_steps * 0.00078,
                payload.total_steps * 0.04,
                payload.source,
                current_time,
                current_time,
            ),
        )
        synced_row = cursor.fetchone()
        cursor.close()

    return {
        "message": "Steps synced",
        "data": dict(synced_row),
    }


@app.get("/steps-logs/history")
def get_steps_history(user_id: str, days: int = 7) -> dict[str, list[dict]]:
    safe_days = max(1, min(days, 60))

    with get_db_connection() as conn:
        cursor = conn.cursor(row_factory=dict_row)
        cursor.execute(
            """
            SELECT id, user_id, to_char(log_date, 'YYYY-MM-DD') AS log_date,
                   total_steps, session_steps, goal_steps, distance_km, calories_kcal,
                   source,
                   to_char(created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') AS created_at,
                   to_char(updated_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') AS updated_at
            FROM steps_logs
            WHERE user_id = %s
            ORDER BY log_date DESC
            LIMIT %s
            """,
            (user_id, safe_days),
        )
        rows = cursor.fetchall()
        cursor.close()

    return {"data": [dict(row) for row in rows]}

