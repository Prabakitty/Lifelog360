"""
LifeLog360 Backend API
Uses local SQLite database for all operations.
No network dependencies - works offline.
"""

from datetime import date, datetime, timedelta
from uuid import uuid4
import base64
import hashlib
import hmac
import json
import os
import secrets
import sqlite3
import time
from contextlib import contextmanager
from typing import Any, Generator

from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="LifeLog360 API", version="2.0.0")
TOKEN_SECRET = os.getenv("LIFELOG360_TOKEN_SECRET", "lifelog360-dev-secret-change-me")
TOKEN_EXPIRES_SECONDS = int(os.getenv("LIFELOG360_TOKEN_EXPIRES_SECONDS", "604800"))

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

        # Habits table
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS habits (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                title TEXT NOT NULL,
                description TEXT,
                color TEXT,
                icon TEXT,
                category TEXT,
                frequency_type TEXT NOT NULL,
                frequency_data TEXT NOT NULL DEFAULT '{}',
                reminder_time TEXT,
                show_streaks INTEGER NOT NULL DEFAULT 1,
                is_archived INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES app_users(id)
            )
            """
        )
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_habits_user_created ON habits(user_id, created_at DESC)")

        # Habit logs table
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS habit_logs (
                id TEXT PRIMARY KEY,
                habit_id TEXT NOT NULL,
                completed_date TEXT NOT NULL,
                note TEXT,
                created_at TEXT NOT NULL,
                UNIQUE(habit_id, completed_date),
                FOREIGN KEY (habit_id) REFERENCES habits(id)
            )
            """
        )
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_habit_logs_habit_date ON habit_logs(habit_id, completed_date DESC)")

        # Habit achievements table
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS habit_achievements (
                id TEXT PRIMARY KEY,
                habit_id TEXT NOT NULL,
                type TEXT NOT NULL,
                achieved_at TEXT NOT NULL,
                UNIQUE(habit_id, type),
                FOREIGN KEY (habit_id) REFERENCES habits(id)
            )
            """
        )
        cursor.execute(
            "CREATE INDEX IF NOT EXISTS idx_habit_achievements_habit_date ON habit_achievements(habit_id, achieved_at DESC)"
        )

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

        # Analytics warehouse-like summary table
        ensure_analytics_tables(conn)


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


def _b64url_encode(payload: bytes) -> str:
    return base64.urlsafe_b64encode(payload).decode("utf-8").rstrip("=")


def _b64url_decode(value: str) -> bytes:
    padding = "=" * ((4 - len(value) % 4) % 4)
    return base64.urlsafe_b64decode((value + padding).encode("utf-8"))


def create_access_token(user_id: str, email: str) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {
        "sub": user_id,
        "email": email,
        "iat": int(time.time()),
        "exp": int(time.time()) + TOKEN_EXPIRES_SECONDS,
    }
    header_part = _b64url_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    payload_part = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header_part}.{payload_part}".encode("utf-8")
    signature = hmac.new(TOKEN_SECRET.encode("utf-8"), signing_input, hashlib.sha256).digest()
    signature_part = _b64url_encode(signature)
    return f"{header_part}.{payload_part}.{signature_part}"


def decode_access_token(token: str) -> dict[str, Any]:
    try:
        header_part, payload_part, signature_part = token.split(".")
    except ValueError as error:
        raise HTTPException(status_code=401, detail="Invalid token format") from error

    signing_input = f"{header_part}.{payload_part}".encode("utf-8")
    expected_signature = hmac.new(TOKEN_SECRET.encode("utf-8"), signing_input, hashlib.sha256).digest()
    provided_signature = _b64url_decode(signature_part)

    if not hmac.compare_digest(expected_signature, provided_signature):
        raise HTTPException(status_code=401, detail="Invalid token signature")

    try:
        payload = json.loads(_b64url_decode(payload_part).decode("utf-8"))
    except Exception as error:
        raise HTTPException(status_code=401, detail="Invalid token payload") from error

    exp = int(payload.get("exp", 0))
    if exp <= int(time.time()):
        raise HTTPException(status_code=401, detail="Token expired")

    return payload


def get_current_user(authorization: str | None = Header(None)) -> dict[str, str] | None:
    if not authorization or not authorization.startswith("Bearer "):
        return None

    token = authorization.split(" ", 1)[1].strip()
    try:
        payload = decode_access_token(token)
    except HTTPException:
        return None
    user_id = payload.get("sub")
    email = payload.get("email")

    if not user_id or not email:
        return None

    return {"id": str(user_id), "email": str(email)}


def require_current_user(current_user: dict[str, str] | None = Depends(get_current_user)) -> dict[str, str]:
    if current_user is None:
        raise HTTPException(status_code=401, detail="Missing or invalid bearer token")
    return current_user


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


def ensure_analytics_tables(conn: sqlite3.Connection) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS daily_metrics (
            user_id TEXT NOT NULL,
            metric_date TEXT NOT NULL,
            notes_count INTEGER NOT NULL DEFAULT 0,
            water_total_ml REAL NOT NULL DEFAULT 0,
            avg_sleep_hours REAL,
            mood_entries_count INTEGER NOT NULL DEFAULT 0,
            mood_score_avg REAL,
            steps_total INTEGER NOT NULL DEFAULT 0,
            income_total REAL NOT NULL DEFAULT 0,
            expense_total REAL NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            PRIMARY KEY (user_id, metric_date)
        )
        """
    )
    conn.execute("CREATE INDEX IF NOT EXISTS idx_daily_metrics_date ON daily_metrics(metric_date)")
    conn.execute("CREATE INDEX IF NOT EXISTS idx_daily_metrics_user_date ON daily_metrics(user_id, metric_date)")


def rebuild_daily_metrics(days: int = 30) -> int:
    safe_days = max(1, min(days, 365))

    with get_db() as conn:
        ensure_analytics_tables(conn)
        start_date = (date.today() - timedelta(days=safe_days - 1)).isoformat()

        notes = conn.execute(
            """
            SELECT user_id, date(timestamp / 1000, 'unixepoch') AS metric_date, COUNT(*) AS notes_count
            FROM daily_notes
            WHERE date(timestamp / 1000, 'unixepoch') >= ?
            GROUP BY user_id, metric_date
            """,
            (start_date,),
        ).fetchall()

        water = conn.execute(
            """
            SELECT user_id, date(timestamp / 1000, 'unixepoch') AS metric_date, SUM(amount) AS water_total_ml
            FROM water_logs
            WHERE date(timestamp / 1000, 'unixepoch') >= ?
            GROUP BY user_id, metric_date
            """,
            (start_date,),
        ).fetchall()

        sleep = conn.execute(
            """
            SELECT user_id, date(timestamp / 1000, 'unixepoch') AS metric_date, AVG(hours) AS avg_sleep_hours
            FROM sleep_logs
            WHERE date(timestamp / 1000, 'unixepoch') >= ?
            GROUP BY user_id, metric_date
            """,
            (start_date,),
        ).fetchall()

        mood = conn.execute(
            """
            SELECT
                user_id,
                date(timestamp / 1000, 'unixepoch') AS metric_date,
                COUNT(*) AS mood_entries_count,
                AVG(
                    CASE
                        WHEN lower(mood) IN ('excellent', 'great', 'very_happy') THEN 9
                        WHEN lower(mood) IN ('happy', 'good') THEN 8
                        WHEN lower(mood) IN ('neutral', 'okay') THEN 6
                        WHEN lower(mood) IN ('sad', 'stressed') THEN 4
                        WHEN lower(mood) IN ('angry', 'tired') THEN 3
                        ELSE 5
                    END
                ) AS mood_score_avg
            FROM mood_logs
            WHERE date(timestamp / 1000, 'unixepoch') >= ?
            GROUP BY user_id, metric_date
            """,
            (start_date,),
        ).fetchall()

        steps = conn.execute(
            """
            SELECT user_id, log_date AS metric_date, MAX(total_steps) AS steps_total
            FROM steps_logs
            WHERE log_date >= ?
            GROUP BY user_id, metric_date
            """,
            (start_date,),
        ).fetchall()

        finance = conn.execute(
            """
            SELECT
                user_id,
                date(timestamp / 1000, 'unixepoch') AS metric_date,
                SUM(CASE WHEN lower(transaction_type) = 'income' THEN amount ELSE 0 END) AS income_total,
                SUM(CASE WHEN lower(transaction_type) = 'expense' THEN amount ELSE 0 END) AS expense_total
            FROM financial_logs
            WHERE date(timestamp / 1000, 'unixepoch') >= ?
            GROUP BY user_id, metric_date
            """,
            (start_date,),
        ).fetchall()

        notes_map = {(r["user_id"], r["metric_date"]): int(r["notes_count"]) for r in notes}
        water_map = {(r["user_id"], r["metric_date"]): float(r["water_total_ml"] or 0) for r in water}
        sleep_map = {(r["user_id"], r["metric_date"]): float(r["avg_sleep_hours"]) for r in sleep}
        mood_map = {
            (r["user_id"], r["metric_date"]): (int(r["mood_entries_count"]), float(r["mood_score_avg"] or 0))
            for r in mood
        }
        steps_map = {(r["user_id"], r["metric_date"]): int(r["steps_total"] or 0) for r in steps}
        finance_map = {
            (r["user_id"], r["metric_date"]): (float(r["income_total"] or 0), float(r["expense_total"] or 0))
            for r in finance
        }

        keys: set[tuple[str, str]] = set()
        for source in (notes_map, water_map, sleep_map, mood_map, steps_map, finance_map):
            keys.update(source.keys())

        now_iso = datetime.now().isoformat()
        for user_id, metric_date in sorted(keys, key=lambda x: (x[0], x[1])):
            mood_entries_count, mood_score_avg = mood_map.get((user_id, metric_date), (0, None))
            income_total, expense_total = finance_map.get((user_id, metric_date), (0.0, 0.0))

            conn.execute(
                """
                INSERT INTO daily_metrics (
                    user_id, metric_date, notes_count, water_total_ml, avg_sleep_hours,
                    mood_entries_count, mood_score_avg, steps_total, income_total, expense_total,
                    created_at, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(user_id, metric_date) DO UPDATE SET
                    notes_count = excluded.notes_count,
                    water_total_ml = excluded.water_total_ml,
                    avg_sleep_hours = excluded.avg_sleep_hours,
                    mood_entries_count = excluded.mood_entries_count,
                    mood_score_avg = excluded.mood_score_avg,
                    steps_total = excluded.steps_total,
                    income_total = excluded.income_total,
                    expense_total = excluded.expense_total,
                    updated_at = excluded.updated_at
                """,
                (
                    user_id,
                    metric_date,
                    notes_map.get((user_id, metric_date), 0),
                    water_map.get((user_id, metric_date), 0.0),
                    sleep_map.get((user_id, metric_date)),
                    mood_entries_count,
                    mood_score_avg,
                    steps_map.get((user_id, metric_date), 0),
                    income_total,
                    expense_total,
                    now_iso,
                    now_iso,
                ),
            )

        return len(keys)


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
    user_id: str | None = None  # Ignored - user_id from JWT token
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
    user_id: str | None = None  # Ignored - user_id from JWT token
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
    user_id: str | None = None  # Ignored - user_id from JWT token
    transaction_type: str = Field(pattern="^(income|expense)$")
    amount: float = Field(gt=0)
    category: str = Field(min_length=1, max_length=64)
    note: str = ""


class FinancialLog(FinancialLogIn):
    id: str
    timestamp: int
    created_at: str


class MoodLogIn(BaseModel):
    user_id: str | None = None  # Ignored - user_id from JWT token
    mood: str = Field(min_length=1, max_length=32)
    emoji: str = Field(min_length=1, max_length=8)
    note: str = ""


class MoodLog(MoodLogIn):
    id: str
    timestamp: int
    created_at: str


class StepsSyncIn(BaseModel):
    user_id: str | None = None  # Ignored - user_id from JWT token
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


class HabitIn(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    description: str | None = None
    color: str | None = None
    icon: str | None = None
    category: str | None = None
    frequency_type: str = Field(min_length=1)
    frequency_data: dict[str, Any] = Field(default_factory=dict)
    reminder_time: str | None = None
    show_streaks: bool = True


class HabitLogUpsertIn(BaseModel):
    habit_id: str = Field(min_length=1)
    completed_date: str = Field(min_length=8)
    note: str | None = None


class HabitAchievementBulkIn(BaseModel):
    habit_id: str = Field(min_length=1)
    types: list[str] = Field(default_factory=list)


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

        access_token = create_access_token(user_id=user_id, email=email)
        
        return {
            "message": "Signup successful",
            "data": {
                "id": user_id,
                "full_name": full_name,
                "email": email,
                "created_at": created_at,
                "access_token": access_token,
                "token_type": "bearer",
                "expires_in": TOKEN_EXPIRES_SECONDS,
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
    
    access_token = create_access_token(user_id=user["id"], email=user["email"])

    return {
        "message": "Login successful",
        "data": {
            "id": user["id"],
            "full_name": user["full_name"],
            "email": user["email"],
            "created_at": user["created_at"],
            "access_token": access_token,
            "token_type": "bearer",
            "expires_in": TOKEN_EXPIRES_SECONDS,
        },
    }


@app.get("/auth/me")
def auth_me(current_user: dict = Depends(require_current_user)) -> dict:
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, full_name, email, created_at FROM app_users WHERE id = ?",
            (current_user["id"],),
        )
        row = cursor.fetchone()

    if row is None:
        raise HTTPException(status_code=404, detail="User not found")

    return {"data": dict(row)}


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
# HABIT TRACKER ENDPOINTS
# =============================================================================
@app.get("/habits")
def get_habits(
    offset: int = 0,
    limit: int = 12,
    current_user: dict = Depends(require_current_user),
) -> dict[str, list[dict]]:
    safe_offset = max(0, offset)
    safe_limit = max(1, min(limit, 100))

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT id, user_id, title, description, color, icon, category,
                   frequency_type, frequency_data, reminder_time, show_streaks,
                   is_archived, created_at
            FROM habits
            WHERE user_id = ? AND is_archived = 0
            ORDER BY created_at DESC
            LIMIT ? OFFSET ?
            """,
            (current_user["id"], safe_limit, safe_offset),
        )
        rows = cursor.fetchall()

    habits: list[dict] = []
    for row in rows:
        habit = dict(row)
        habit["frequency_data"] = parse_json_field(habit.get("frequency_data"), {})
        habit["show_streaks"] = bool(habit.get("show_streaks", 1))
        habit["is_archived"] = bool(habit.get("is_archived", 0))
        habits.append(habit)

    return {"data": habits}


@app.post("/habits")
def create_habit(payload: HabitIn, current_user: dict = Depends(require_current_user)) -> dict:
    habit_id = str(uuid4())
    created_at = datetime.now().isoformat()

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO habits (
                id, user_id, title, description, color, icon, category,
                frequency_type, frequency_data, reminder_time, show_streaks,
                is_archived, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                habit_id,
                current_user["id"],
                payload.title,
                payload.description,
                payload.color,
                payload.icon,
                payload.category,
                payload.frequency_type,
                json.dumps(payload.frequency_data),
                payload.reminder_time,
                int(payload.show_streaks),
                0,
                created_at,
            ),
        )

    return {
        "data": {
            "id": habit_id,
            "user_id": current_user["id"],
            "title": payload.title,
            "description": payload.description,
            "color": payload.color,
            "icon": payload.icon,
            "category": payload.category,
            "frequency_type": payload.frequency_type,
            "frequency_data": payload.frequency_data,
            "reminder_time": payload.reminder_time,
            "show_streaks": payload.show_streaks,
            "is_archived": False,
            "created_at": created_at,
        }
    }


@app.get("/habit-logs")
def get_habit_logs(
    habit_ids: str | None = None,
    since: str | None = None,
    current_user: dict = Depends(require_current_user),
) -> dict[str, list[dict]]:
    id_list = [item.strip() for item in (habit_ids or "").split(",") if item.strip()]

    with get_db() as conn:
        cursor = conn.cursor()

        if id_list:
            placeholders = ",".join(["?"] * len(id_list))
            params: list[Any] = [current_user["id"], *id_list]
            sql = f"""
                SELECT hl.id, hl.habit_id, hl.completed_date, hl.note, hl.created_at
                FROM habit_logs hl
                JOIN habits h ON h.id = hl.habit_id
                WHERE h.user_id = ? AND hl.habit_id IN ({placeholders})
            """
            if since:
                sql += " AND hl.completed_date >= ?"
                params.append(since)
            sql += " ORDER BY hl.completed_date DESC"
            cursor.execute(sql, tuple(params))
        else:
            params = [current_user["id"]]
            sql = """
                SELECT hl.id, hl.habit_id, hl.completed_date, hl.note, hl.created_at
                FROM habit_logs hl
                JOIN habits h ON h.id = hl.habit_id
                WHERE h.user_id = ?
            """
            if since:
                sql += " AND hl.completed_date >= ?"
                params.append(since)
            sql += " ORDER BY hl.completed_date DESC"
            cursor.execute(sql, tuple(params))

        rows = cursor.fetchall()

    return {"data": rows_to_list(rows)}


@app.post("/habit-logs/upsert")
def upsert_habit_log(payload: HabitLogUpsertIn, current_user: dict = Depends(require_current_user)) -> dict:
    created_at = datetime.now().isoformat()
    log_id = str(uuid4())

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id FROM habits WHERE id = ? AND user_id = ?",
            (payload.habit_id, current_user["id"]),
        )
        if cursor.fetchone() is None:
            raise HTTPException(status_code=404, detail="Habit not found")

        cursor.execute(
            """
            INSERT INTO habit_logs (id, habit_id, completed_date, note, created_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(habit_id, completed_date) DO UPDATE SET
                note = excluded.note
            """,
            (log_id, payload.habit_id, payload.completed_date, payload.note, created_at),
        )

        cursor.execute(
            """
            SELECT id, habit_id, completed_date, note, created_at
            FROM habit_logs
            WHERE habit_id = ? AND completed_date = ?
            """,
            (payload.habit_id, payload.completed_date),
        )
        row = cursor.fetchone()

    return {"data": dict(row)}


@app.delete("/habit-logs")
def delete_habit_log(
    habit_id: str,
    completed_date: str,
    current_user: dict = Depends(require_current_user),
) -> dict[str, str]:
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id FROM habits WHERE id = ? AND user_id = ?",
            (habit_id, current_user["id"]),
        )
        if cursor.fetchone() is None:
            raise HTTPException(status_code=404, detail="Habit not found")

        cursor.execute(
            "DELETE FROM habit_logs WHERE habit_id = ? AND completed_date = ?",
            (habit_id, completed_date),
        )

    return {"message": "Habit completion removed"}


@app.get("/habit-achievements")
def get_habit_achievements(
    habit_ids: str | None = None,
    current_user: dict = Depends(require_current_user),
) -> dict[str, list[dict]]:
    id_list = [item.strip() for item in (habit_ids or "").split(",") if item.strip()]

    with get_db() as conn:
        cursor = conn.cursor()
        if id_list:
            placeholders = ",".join(["?"] * len(id_list))
            cursor.execute(
                f"""
                SELECT ha.id, ha.habit_id, ha.type, ha.achieved_at
                FROM habit_achievements ha
                JOIN habits h ON h.id = ha.habit_id
                WHERE h.user_id = ? AND ha.habit_id IN ({placeholders})
                ORDER BY ha.achieved_at DESC
                """,
                (current_user["id"], *id_list),
            )
        else:
            cursor.execute(
                """
                SELECT ha.id, ha.habit_id, ha.type, ha.achieved_at
                FROM habit_achievements ha
                JOIN habits h ON h.id = ha.habit_id
                WHERE h.user_id = ?
                ORDER BY ha.achieved_at DESC
                """,
                (current_user["id"],),
            )
        rows = cursor.fetchall()

    return {"data": rows_to_list(rows)}


@app.post("/habit-achievements/bulk")
def create_habit_achievements(payload: HabitAchievementBulkIn, current_user: dict = Depends(require_current_user)) -> dict:
    if len(payload.types) == 0:
        return {"data": []}

    achieved_at = datetime.now().isoformat()
    created_rows: list[dict] = []

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id FROM habits WHERE id = ? AND user_id = ?",
            (payload.habit_id, current_user["id"]),
        )
        if cursor.fetchone() is None:
            raise HTTPException(status_code=404, detail="Habit not found")

        for achievement_type in payload.types:
            achievement_id = str(uuid4())
            cursor.execute(
                """
                INSERT INTO habit_achievements (id, habit_id, type, achieved_at)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(habit_id, type) DO NOTHING
                """,
                (achievement_id, payload.habit_id, achievement_type, achieved_at),
            )

        cursor.execute(
            """
            SELECT id, habit_id, type, achieved_at
            FROM habit_achievements
            WHERE habit_id = ?
            ORDER BY achieved_at DESC
            """,
            (payload.habit_id,),
        )
        created_rows = rows_to_list(cursor.fetchall())

    return {"data": created_rows}


# =============================================================================
# DAILY NOTES ENDPOINTS
# =============================================================================
@app.get("/daily-notes")
def get_daily_notes(current_user: dict = Depends(require_current_user)) -> dict[str, list[dict]]:
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """SELECT id, user_id, title, content, timestamp, created_at, 
                      images, mood_emoji, tags, is_premium, pinned, is_locked
               FROM daily_notes WHERE user_id = ? ORDER BY pinned DESC, timestamp DESC""",
            (current_user["id"],)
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
def create_daily_note(payload: DailyNoteIn, current_user: dict = Depends(require_current_user)) -> dict:
    note_id = str(uuid4())
    timestamp = int(datetime.now().timestamp() * 1000)
    created_at = datetime.now().isoformat()
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """INSERT INTO daily_notes 
               (id, user_id, title, content, timestamp, created_at, images, mood_emoji, tags, is_premium, pinned, is_locked)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (note_id, current_user["id"], payload.title, payload.content, timestamp, created_at,
             json.dumps([img.dict() for img in payload.images]), payload.mood_emoji,
             json.dumps(payload.tags), int(payload.is_premium), int(payload.pinned), int(payload.is_locked))
        )
    
    return {
        "message": "Daily note received",
        "data": {
            "id": note_id,
            "user_id": current_user["id"],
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
def update_daily_note(note_id: str, payload: DailyNoteIn, current_user: dict = Depends(require_current_user)) -> dict:
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT id FROM daily_notes WHERE id = ? AND user_id = ?", (note_id, current_user["id"]))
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
def delete_daily_note(note_id: str, current_user: dict = Depends(require_current_user)) -> dict[str, str]:
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT id FROM daily_notes WHERE id = ? AND user_id = ?", (note_id, current_user["id"]))
        if cursor.fetchone() is None:
            raise HTTPException(status_code=404, detail="Daily note not found")
        
        cursor.execute("DELETE FROM daily_notes WHERE id = ? AND user_id = ?", (note_id, current_user["id"]))
    
    return {"message": "Daily note deleted"}


# =============================================================================
# SLEEP LOGS ENDPOINTS
# =============================================================================
@app.get("/sleep-logs")
def get_sleep_logs(current_user: dict = Depends(require_current_user)) -> dict[str, list[dict]]:
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, user_id, hours, quality, notes, timestamp, created_at FROM sleep_logs WHERE user_id = ? ORDER BY timestamp DESC",
            (current_user["id"],)
        )
        rows = cursor.fetchall()
    return {"data": rows_to_list(rows)}


@app.post("/sleep-logs")
def create_sleep_log(payload: SleepLogIn, current_user: dict = Depends(require_current_user)) -> dict:
    log_id = str(uuid4())
    timestamp = int(datetime.now().timestamp() * 1000)
    created_at = datetime.now().isoformat()
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO sleep_logs (id, user_id, hours, quality, notes, timestamp, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (log_id, current_user["id"], payload.hours, payload.quality, payload.notes, timestamp, created_at)
        )
    
    return {
        "message": "Sleep log received",
        "data": {
            "id": log_id,
            "user_id": current_user["id"],
            "hours": payload.hours,
            "quality": payload.quality,
            "notes": payload.notes,
            "timestamp": timestamp,
            "created_at": created_at,
        },
    }


@app.put("/sleep-logs/{log_id}")
def update_sleep_log(log_id: str, payload: SleepLogUpdate, current_user: dict = Depends(require_current_user)) -> dict:
    with get_db() as conn:
        cursor = conn.cursor()

        cursor.execute("SELECT id FROM sleep_logs WHERE id = ? AND user_id = ?", (log_id, current_user["id"]))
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
def delete_sleep_log(log_id: str, current_user: dict = Depends(require_current_user)) -> dict[str, str]:
    with get_db() as conn:
        cursor = conn.cursor()

        cursor.execute("SELECT id FROM sleep_logs WHERE id = ? AND user_id = ?", (log_id, current_user["id"]))
        if cursor.fetchone() is None:
            raise HTTPException(status_code=404, detail="Sleep log not found")

        cursor.execute("DELETE FROM sleep_logs WHERE id = ? AND user_id = ?", (log_id, current_user["id"]))
    
    return {"message": "Sleep log deleted"}


# =============================================================================
# WATER LOGS ENDPOINTS
# =============================================================================
@app.get("/water-logs")
def get_water_logs(current_user: dict = Depends(require_current_user)) -> dict[str, list[dict]]:
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, user_id, amount, drink_type, timestamp, created_at FROM water_logs WHERE user_id = ? ORDER BY timestamp DESC",
            (current_user["id"],)
        )
        rows = cursor.fetchall()
    return {"data": rows_to_list(rows)}


@app.post("/water-logs")
def create_water_log(payload: WaterLogIn, current_user: dict = Depends(require_current_user)) -> dict:
    log_id = str(uuid4())
    timestamp = int(datetime.now().timestamp() * 1000)
    created_at = datetime.now().isoformat()
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO water_logs (id, user_id, amount, drink_type, timestamp, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (log_id, current_user["id"], payload.amount, payload.drink_type, timestamp, created_at)
        )
    
    return {
        "message": "Water log received",
        "data": {
            "id": log_id,
            "user_id": current_user["id"],
            "amount": payload.amount,
            "drink_type": payload.drink_type,
            "timestamp": timestamp,
            "created_at": created_at,
        },
    }


@app.put("/water-logs/{log_id}")
def update_water_log(log_id: str, payload: WaterLogUpdate, current_user: dict = Depends(require_current_user)) -> dict:
    with get_db() as conn:
        cursor = conn.cursor()

        cursor.execute("SELECT id FROM water_logs WHERE id = ? AND user_id = ?", (log_id, current_user["id"]))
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
def delete_water_log(log_id: str, current_user: dict = Depends(require_current_user)) -> dict[str, str]:
    with get_db() as conn:
        cursor = conn.cursor()

        cursor.execute("SELECT id FROM water_logs WHERE id = ? AND user_id = ?", (log_id, current_user["id"]))
        if cursor.fetchone() is None:
            raise HTTPException(status_code=404, detail="Water log not found")

        cursor.execute("DELETE FROM water_logs WHERE id = ? AND user_id = ?", (log_id, current_user["id"]))
    
    return {"message": "Water log deleted"}


# =============================================================================
# FINANCIAL LOGS ENDPOINTS
# =============================================================================
@app.get("/financial-logs")
def get_financial_logs(current_user: dict = Depends(require_current_user)) -> dict[str, list[dict]]:
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, user_id, transaction_type, amount, category, note, timestamp, created_at FROM financial_logs WHERE user_id = ? ORDER BY timestamp DESC",
            (current_user["id"],)
        )
        rows = cursor.fetchall()
    return {"data": rows_to_list(rows)}


@app.post("/financial-logs")
def create_financial_log(payload: FinancialLogIn, current_user: dict = Depends(require_current_user)) -> dict:
    log_id = str(uuid4())
    timestamp = int(datetime.now().timestamp() * 1000)
    created_at = datetime.now().isoformat()
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO financial_logs (id, user_id, transaction_type, amount, category, note, timestamp, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (log_id, current_user["id"], payload.transaction_type, payload.amount, payload.category, payload.note, timestamp, created_at)
        )
    
    return {
        "message": "Financial log received",
        "data": {
            "id": log_id,
            "user_id": current_user["id"],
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
def get_mood_logs(current_user: dict = Depends(require_current_user)) -> dict[str, list[dict]]:
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, user_id, mood, emoji, note, timestamp, created_at FROM mood_logs WHERE user_id = ? ORDER BY timestamp DESC",
            (current_user["id"],)
        )
        rows = cursor.fetchall()
    return {"data": rows_to_list(rows)}


@app.post("/mood-logs")
def create_mood_log(payload: MoodLogIn, current_user: dict = Depends(require_current_user)) -> dict:
    log_id = str(uuid4())
    timestamp = int(datetime.now().timestamp() * 1000)
    created_at = datetime.now().isoformat()
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO mood_logs (id, user_id, mood, emoji, note, timestamp, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (log_id, current_user["id"], payload.mood, payload.emoji, payload.note, timestamp, created_at)
        )
    
    return {
        "message": "Mood log received",
        "data": {
            "id": log_id,
            "user_id": current_user["id"],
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
def get_today_steps_log(
    log_date: str | None = None,
    current_user: dict = Depends(require_current_user),
) -> dict:
    requested_date = resolve_log_date(log_date).isoformat()
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT * FROM steps_logs WHERE user_id = ? AND log_date = ?",
            (current_user["id"], requested_date)
        )
        row = cursor.fetchone()
    
    if row is None:
        now_iso = datetime.now().isoformat()
        return {
            "data": {
                "id": None,
                "user_id": current_user["id"],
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
def sync_steps_log(payload: StepsSyncIn, current_user: dict = Depends(require_current_user)) -> dict:
    requested_date = resolve_log_date(payload.log_date).isoformat()
    current_time = datetime.now().isoformat()
    
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute(
            "SELECT id, total_steps, session_steps FROM steps_logs WHERE user_id = ? AND log_date = ?",
            (current_user["id"], requested_date)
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
                     (log_id, current_user["id"], requested_date, new_total, new_session,
                 payload.goal_steps, round(new_total * 0.00078, 4), round(new_total * 0.04, 2),
                 payload.source, current_time, current_time)
            )
            
            cursor.execute("SELECT * FROM steps_logs WHERE id = ?", (log_id,))
            row = cursor.fetchone()
    
    return {"message": "Steps synced", "data": dict(row)}


@app.get("/steps-logs/history")
def get_steps_history(
    days: int = 7,
    current_user: dict = Depends(require_current_user),
) -> dict[str, list[dict]]:
    safe_days = max(1, min(days, 60))
    
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT * FROM steps_logs WHERE user_id = ? ORDER BY log_date DESC LIMIT ?",
            (current_user["id"], safe_days)
        )
        rows = cursor.fetchall()
    
    return {"data": rows_to_list(rows)}


# =============================================================================
# ANALYTICS (DATA ENGINEERING LAYER)
# =============================================================================
@app.post("/analytics/rebuild-daily-metrics")
def rebuild_daily_metrics_endpoint(days: int = 30, current_user: dict = Depends(require_current_user)) -> dict:
    rows = rebuild_daily_metrics(days=days)
    return {
        "message": "Daily metrics rebuild completed",
        "data": {
            "days_processed": max(1, min(days, 365)),
            "rows_upserted": rows,
        },
    }


@app.get("/analytics/daily-metrics")
def get_daily_metrics(
    start_date: str | None = None,
    end_date: str | None = None,
    current_user: dict = Depends(require_current_user),
) -> dict:
    if end_date is None:
        end_date = date.today().isoformat()
    if start_date is None:
        start_date = (date.today() - timedelta(days=29)).isoformat()

    with get_db() as conn:
        ensure_analytics_tables(conn)
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT user_id, metric_date, notes_count, water_total_ml, avg_sleep_hours,
                   mood_entries_count, mood_score_avg, steps_total, income_total, expense_total,
                   created_at, updated_at
            FROM daily_metrics
            WHERE user_id = ? AND metric_date BETWEEN ? AND ?
            ORDER BY metric_date ASC
            """,
                 (current_user["id"], start_date, end_date),
        )
        rows = cursor.fetchall()

    return {
        "data": {
            "user_id": current_user["id"],
            "start_date": start_date,
            "end_date": end_date,
            "metrics": rows_to_list(rows),
        }
    }

