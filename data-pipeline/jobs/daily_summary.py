from __future__ import annotations

import argparse
import os
import sqlite3
from dataclasses import dataclass
from datetime import datetime, timedelta
from pathlib import Path


@dataclass
class DailyMetric:
    user_id: str
    metric_date: str
    notes_count: int = 0
    water_total_ml: float = 0.0
    avg_sleep_hours: float | None = None
    mood_entries_count: int = 0
    mood_score_avg: float | None = None
    steps_total: int = 0
    income_total: float = 0.0
    expense_total: float = 0.0


def default_db_path() -> Path:
    root = Path(__file__).resolve().parents[2]
    return root / "backend-api" / "data" / "lifelog360.db"


def resolve_db_path() -> Path:
    env_path = os.getenv("L360_DB_PATH")
    if env_path:
        return Path(env_path).resolve()
    return default_db_path()


def connect_db(db_path: Path) -> sqlite3.Connection:
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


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
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS etl_job_runs (
            id TEXT PRIMARY KEY,
            job_name TEXT NOT NULL,
            started_at TEXT NOT NULL,
            finished_at TEXT,
            status TEXT NOT NULL,
            rows_processed INTEGER NOT NULL DEFAULT 0,
            error_message TEXT
        )
        """
    )
    conn.execute("CREATE INDEX IF NOT EXISTS idx_daily_metrics_date ON daily_metrics(metric_date)")
    conn.execute("CREATE INDEX IF NOT EXISTS idx_daily_metrics_user_date ON daily_metrics(user_id, metric_date)")


def fetch_note_aggregates(conn: sqlite3.Connection, start_date: str) -> dict[tuple[str, str], int]:
    rows = conn.execute(
        """
        SELECT user_id, date(timestamp / 1000, 'unixepoch') AS metric_date, COUNT(*) AS notes_count
        FROM daily_notes
        WHERE date(timestamp / 1000, 'unixepoch') >= ?
        GROUP BY user_id, metric_date
        """,
        (start_date,),
    ).fetchall()
    return {(r["user_id"], r["metric_date"]): int(r["notes_count"]) for r in rows}


def fetch_water_aggregates(conn: sqlite3.Connection, start_date: str) -> dict[tuple[str, str], float]:
    rows = conn.execute(
        """
        SELECT user_id, date(timestamp / 1000, 'unixepoch') AS metric_date, SUM(amount) AS water_total_ml
        FROM water_logs
        WHERE date(timestamp / 1000, 'unixepoch') >= ?
        GROUP BY user_id, metric_date
        """,
        (start_date,),
    ).fetchall()
    return {(r["user_id"], r["metric_date"]): float(r["water_total_ml"] or 0) for r in rows}


def fetch_sleep_aggregates(conn: sqlite3.Connection, start_date: str) -> dict[tuple[str, str], float]:
    rows = conn.execute(
        """
        SELECT user_id, date(timestamp / 1000, 'unixepoch') AS metric_date, AVG(hours) AS avg_sleep_hours
        FROM sleep_logs
        WHERE date(timestamp / 1000, 'unixepoch') >= ?
        GROUP BY user_id, metric_date
        """,
        (start_date,),
    ).fetchall()
    return {(r["user_id"], r["metric_date"]): float(r["avg_sleep_hours"]) for r in rows}


def fetch_mood_aggregates(conn: sqlite3.Connection, start_date: str) -> dict[tuple[str, str], tuple[int, float]]:
    rows = conn.execute(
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
    return {
        (r["user_id"], r["metric_date"]): (int(r["mood_entries_count"]), float(r["mood_score_avg"] or 0))
        for r in rows
    }


def fetch_steps_aggregates(conn: sqlite3.Connection, start_date: str) -> dict[tuple[str, str], int]:
    rows = conn.execute(
        """
        SELECT user_id, log_date AS metric_date, MAX(total_steps) AS steps_total
        FROM steps_logs
        WHERE log_date >= ?
        GROUP BY user_id, metric_date
        """,
        (start_date,),
    ).fetchall()
    return {(r["user_id"], r["metric_date"]): int(r["steps_total"] or 0) for r in rows}


def fetch_financial_aggregates(conn: sqlite3.Connection, start_date: str) -> dict[tuple[str, str], tuple[float, float]]:
    rows = conn.execute(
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
    return {
        (r["user_id"], r["metric_date"]): (float(r["income_total"] or 0), float(r["expense_total"] or 0))
        for r in rows
    }


def build_daily_metrics(conn: sqlite3.Connection, days: int) -> list[DailyMetric]:
    start_date = (datetime.utcnow().date() - timedelta(days=max(1, days) - 1)).isoformat()

    notes = fetch_note_aggregates(conn, start_date)
    water = fetch_water_aggregates(conn, start_date)
    sleep = fetch_sleep_aggregates(conn, start_date)
    mood = fetch_mood_aggregates(conn, start_date)
    steps = fetch_steps_aggregates(conn, start_date)
    finance = fetch_financial_aggregates(conn, start_date)

    all_keys: set[tuple[str, str]] = set()
    for src in (notes, water, sleep, mood, steps, finance):
        all_keys.update(src.keys())

    metrics: list[DailyMetric] = []
    for user_id, metric_date in sorted(all_keys, key=lambda k: (k[0], k[1])):
        mood_entries_count, mood_score_avg = mood.get((user_id, metric_date), (0, None))
        income_total, expense_total = finance.get((user_id, metric_date), (0.0, 0.0))
        metrics.append(
            DailyMetric(
                user_id=user_id,
                metric_date=metric_date,
                notes_count=notes.get((user_id, metric_date), 0),
                water_total_ml=water.get((user_id, metric_date), 0.0),
                avg_sleep_hours=sleep.get((user_id, metric_date)),
                mood_entries_count=mood_entries_count,
                mood_score_avg=mood_score_avg,
                steps_total=steps.get((user_id, metric_date), 0),
                income_total=income_total,
                expense_total=expense_total,
            )
        )
    return metrics


def upsert_daily_metrics(conn: sqlite3.Connection, metrics: list[DailyMetric]) -> int:
    now = datetime.utcnow().isoformat()
    for m in metrics:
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
                m.user_id,
                m.metric_date,
                m.notes_count,
                m.water_total_ml,
                m.avg_sleep_hours,
                m.mood_entries_count,
                m.mood_score_avg,
                m.steps_total,
                m.income_total,
                m.expense_total,
                now,
                now,
            ),
        )
    conn.commit()
    return len(metrics)


def run_daily_metrics_job(db_path: Path, days: int) -> int:
    conn = connect_db(db_path)
    try:
        ensure_analytics_tables(conn)
        metrics = build_daily_metrics(conn, days)
        rows = upsert_daily_metrics(conn, metrics)
        return rows
    finally:
        conn.close()


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Build daily analytics metrics from LifeLog360 raw logs")
    parser.add_argument("--db-path", type=str, default=None, help="Path to SQLite DB file")
    parser.add_argument("--days", type=int, default=30, help="How many recent days to process")
    return parser.parse_args()


if __name__ == "__main__":
    args = parse_args()
    db_path = Path(args.db_path).resolve() if args.db_path else resolve_db_path()

    if not db_path.exists():
        raise FileNotFoundError(f"Database not found: {db_path}")

    processed = run_daily_metrics_job(db_path=db_path, days=args.days)
    print(f"✅ Daily metrics ETL completed. Rows upserted: {processed}")
    print(f"📁 DB used: {db_path}")
