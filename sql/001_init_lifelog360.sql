
CREATE TABLE IF NOT EXISTS daily_notes (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    title VARCHAR(120) NOT NULL,
    content TEXT NOT NULL,
    log_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sleep_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    sleep_start TIMESTAMP NOT NULL,
    sleep_end TIMESTAMP NOT NULL,
    total_minutes INTEGER NOT NULL CHECK (total_minutes >= 0),
    quality_score SMALLINT CHECK (quality_score BETWEEN 1 AND 10),
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS water_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    log_date DATE NOT NULL DEFAULT CURRENT_DATE,
    quantity_ml INTEGER NOT NULL CHECK (quantity_ml > 0),
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mood_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    log_date DATE NOT NULL DEFAULT CURRENT_DATE,
    mood_label VARCHAR(32) NOT NULL,
    mood_score SMALLINT CHECK (mood_score BETWEEN 1 AND 10),
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
