from __future__ import annotations

from dataclasses import dataclass
from datetime import date


@dataclass
class DailySummary:
    user_id: str
    log_date: date
    notes_count: int
    total_water_ml: int
    average_mood_score: float | None


def build_daily_summary(
    user_id: str,
    log_date: date,
    notes_count: int,
    total_water_ml: int,
    average_mood_score: float | None,
) -> DailySummary:
    return DailySummary(
        user_id=user_id,
        log_date=log_date,
        notes_count=notes_count,
        total_water_ml=total_water_ml,
        average_mood_score=average_mood_score,
    )


if __name__ == "__main__":
    sample = build_daily_summary(
        user_id="demo-user",
        log_date=date.today(),
        notes_count=3,
        total_water_ml=2400,
        average_mood_score=7.5,
    )
    print(sample)
