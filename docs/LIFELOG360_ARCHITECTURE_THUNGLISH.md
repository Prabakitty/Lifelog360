# LifeLog360 Architecture - Final Clean Architecture (Thunglish)

> Last Updated: March 4, 2026

---

## 1. Architecture Overview (Enna Irudhu?)

```
┌─────────────────────────────────────────────────────────────────────┐
│  Frontend (React Native + Expo)                                     │
│  - AuthScreen.tsx → Login/Signup                                    │
│  - Habit tabs, Daily Notes, Analytics screens                       │
│  - AsyncStorage la JWT token store panrom                           │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
                                │  HTTP + Authorization: Bearer <token>
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│  Backend (FastAPI Python)                                           │
│  - POST /auth/signup, POST /auth/login, GET /auth/me               │
│  - All endpoints require JWT token                                  │
│  - Current user from token automatically resolved                   │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
                                │  SQLite connection (local file)
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│  Database (SQLite) - backend-api/data/lifelog360.db                 │
│  - app_users (login info)                                           │
│  - habits, habit_logs, habit_achievements                           │
│  - daily_notes, sleep_logs, water_logs, mood_logs, steps_logs       │
│  - financial_logs, daily_metrics (Analytics warehouse)              │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 2. Request Flow (Login → API → DB → Response)

### Step 1: User Login/Signup

```
Frontend (AuthScreen.tsx)
    │
    │  POST /auth/login
    │  Body: { email, password }
    ▼
Backend (main.py)
    │
    │  verify_password() check
    │  create_access_token(user_id, email)
    │  return { access_token, user_info }
    ▼
Frontend stores token in AsyncStorage
    │
    │  getAuthorizationHeader() → "Bearer <token>"
```

### Step 2: Protected API Call (Example: Get Habits)

```
Frontend (useHabits.ts)
    │
    │  GET /habits
    │  Headers: { Authorization: "Bearer <token>" }
    ▼
Backend (main.py)
    │
    │  require_current_user() dependency
    │  decode_access_token(token) → { sub: user_id, email }
    │  Query: SELECT * FROM habits WHERE user_id = ?
    │  return { data: [...habits] }
    ▼
Frontend updates state
```

### Step 3: Create New Record (Example: Create Habit)

```
Frontend (useHabits.ts)
    │
    │  POST /habits
    │  Headers: { Authorization: "Bearer <token>" }
    │  Body: { title, frequency_type, ... }
    ▼
Backend (main.py)
    │
    │  require_current_user() → current_user["id"]
    │  INSERT INTO habits (id, user_id, ...) VALUES (...)
    │  return { data: { id, title, ... } }
    ▼
Frontend updates local state
```

---

## 3. Database Structure (DE Viewpoint)

### Raw Tables (OLTP Layer)
```sql
-- User management
app_users (id, email, password_hash, full_name, created_at)

-- Habit tracking  
habits (id, user_id, title, frequency_type, frequency_data, ...)
habit_logs (id, habit_id, completed_date, note, created_at)
habit_achievements (id, habit_id, type, achieved_at)

-- Daily tracking
daily_notes (id, user_id, title, content, timestamp, mood_emoji, tags, ...)
sleep_logs (id, user_id, hours, quality, notes, timestamp, created_at)
water_logs (id, user_id, amount, drink_type, timestamp, created_at)
mood_logs (id, user_id, mood, emoji, note, timestamp, created_at)
steps_logs (id, user_id, log_date, total_steps, session_steps, ...)
financial_logs (id, user_id, transaction_type, amount, category, note, ...)
```

### Analytics Table (OLAP Layer - Data Warehouse)
```sql
daily_metrics (
    user_id TEXT,
    metric_date TEXT,
    notes_count INTEGER,
    water_total_ml REAL,
    avg_sleep_hours REAL,
    mood_entries_count INTEGER,
    mood_score_avg REAL,
    steps_total INTEGER,
    income_total REAL,
    expense_total REAL,
    created_at TEXT,
    updated_at TEXT,
    PRIMARY KEY (user_id, metric_date)
)
```

### ETL Pipeline (Data Engineering)
```python
# rebuild_daily_metrics() function
# Step 1: Extract - Query raw tables with GROUP BY
# Step 2: Transform - Calculate aggregates, handle NULLs
# Step 3: Load - UPSERT into daily_metrics (ON CONFLICT DO UPDATE)

@app.post("/analytics/rebuild-daily-metrics")
def rebuild_daily_metrics_endpoint(days: int = 30):
    # Triggers ETL for last N days
    rows = rebuild_daily_metrics(days=days)
    return {"rows_upserted": rows}

@app.get("/analytics/daily-metrics")
def get_daily_metrics(start_date, end_date):
    # Query the pre-aggregated warehouse table
    # Fast reads for dashboard charts
```

---

## 4. JWT Authentication (Interview Topic)

### Token Structure
```json
{
  "header": {"alg": "HS256", "typ": "JWT"},
  "payload": {
    "sub": "user-uuid",
    "email": "user@example.com",
    "iat": 1709539200,
    "exp": 1710144000
  },
  "signature": "HMAC-SHA256(header.payload, secret)"
}
```

### Security Flow
```python
# Token creation (signup/login)
token = create_access_token(user_id, email)
# → base64(header).base64(payload).base64(signature)

# Token verification (protected endpoints)
payload = decode_access_token(token)
# ← Check signature, check expiry, return payload

# User resolution
current_user = require_current_user()
# ← Returns {"id": user_id, "email": email}
# ← Raises 401 if token invalid/missing
```

### Interview Points
- **What is JWT?** - JSON Web Token, self-contained token with user claims
- **Why JWT over sessions?** - Stateless, no server-side session storage, scales horizontally
- **HS256?** - HMAC-SHA256 symmetric signing algorithm
- **Token expiry?** - 7 days (604800 seconds), configurable via env var
- **Where stored?** - Frontend AsyncStorage, sent via Authorization header

---

## 5. Data Engineering Concepts (Interview Talking Points)

### 1. Database Design
```
Q: What database did you use?
A: SQLite for development/demo, designed for easy PostgreSQL migration.
   All queries use standard SQL, no SQLite-specific features.

Q: What indexes did you create?
A: Composite indexes for common query patterns:
   - idx_habits_user_created (user_id, created_at DESC)
   - idx_habit_logs_habit_date (habit_id, completed_date DESC)
   - idx_daily_metrics_user_date (user_id, metric_date)
```

### 2. ETL Pipeline
```
Q: How does your ETL work?
A: Extract from 6 raw tables (notes, water, sleep, mood, steps, finance)
   Transform with SQL aggregations (COUNT, SUM, AVG)
   Load via UPSERT (INSERT ON CONFLICT DO UPDATE) for idempotency

Q: Why upsert pattern?
A: Idempotent - running ETL multiple times gives same result
   No duplicate rows, handles late-arriving data correctly
```

### 3. Data Warehouse Concepts
```
Q: What's the difference between your raw tables and daily_metrics?
A: Raw tables = OLTP (Online Transaction Processing)
   - Normalized, many rows, optimized for INSERTs
   daily_metrics = OLAP (Online Analytical Processing)  
   - Denormalized, pre-aggregated, optimized for reads

Q: Why pre-aggregate?
A: Dashboard queries run faster on pre-computed aggregates
   Instead of: SELECT COUNT(*) FROM notes WHERE date = X (every load)
   We do: SELECT notes_count FROM daily_metrics WHERE date = X
```

### 4. SQL Skills
```
Q: Show complex SQL query?
A: GROUP BY with multiple aggregates:
   SELECT user_id, date(timestamp), 
          COUNT(*) as count, 
          AVG(value) as avg_value
   FROM raw_table
   GROUP BY user_id, date(timestamp)

Q: Window functions?
A: Streak calculation uses LAG:
   SELECT date, 
          date - LAG(date) OVER (ORDER BY date) as gap
   FROM logs
```

---

## 6. Cloud Deployment Guide

### Option A: Railway.app (Recommended)
```bash
# 1. Push code to GitHub
# 2. Connect Railway to repo
# 3. Set environment variables:
LIFELOG360_TOKEN_SECRET=your-production-secret
DATABASE_URL=postgresql://... (if using Postgres)

# 4. Railway auto-detects FastAPI, deploys
# 5. Update frontend API_BASE_URL to Railway URL
```

### Option B: Render.com
```bash
# 1. Create Web Service
# 2. Connect GitHub repo
# 3. Build command: pip install -r requirements.txt
# 4. Start command: uvicorn backend-api.app.main:app --host 0.0.0.0 --port $PORT
```

### Option C: VPS (DigitalOcean/Linode)
```bash
# 1. SSH into server
# 2. Clone repo
# 3. Create virtualenv, install deps
# 4. Use systemd service + nginx reverse proxy
# 5. Enable HTTPS with certbot
```

### PostgreSQL Migration (When Ready)
```python
# Change in main.py:
# Old: DB_PATH = os.path.join(DB_DIR, "lifelog360.db")
# New: DATABASE_URL = os.getenv("DATABASE_URL")

# Use psycopg2 instead of sqlite3
# SQL queries remain same (standard SQL)
```

---

## 7. Run Commands

### Start Backend
```powershell
cd "c:\Users\Praba\Desktop\LIfelog 360\old\main"
.\.venv\Scripts\Activate.ps1
cd backend-api
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Start Expo App
```powershell
cd "c:\Users\Praba\Desktop\LIfelog 360\old\main"
npx expo start
```

### Test Auth Flow
```powershell
# Signup
curl -X POST http://localhost:8000/auth/signup `
  -H "Content-Type: application/json" `
  -d '{"full_name":"Test","email":"test@x.com","password":"123456"}'

# Login
curl -X POST http://localhost:8000/auth/login `
  -H "Content-Type: application/json" `
  -d '{"email":"test@x.com","password":"123456"}'

# Use token
$token = "your-jwt-token"
curl http://localhost:8000/habits -H "Authorization: Bearer $token"
```

### Test ETL
```powershell
curl -X POST "http://localhost:8000/analytics/rebuild-daily-metrics?days=30" `
  -H "Authorization: Bearer $token"
```

---

## 8. Files Changed Summary

| File | Change |
|------|--------|
| backend-api/app/main.py | All endpoints use strict JWT auth (`require_current_user`) |
| lib/backend-auth.ts | JWT token storage, `getAuthorizationHeader()` helper |
| hooks/useHabits.ts | API calls with Authorization header |
| store/daily-logs-slice.ts | Authorization header in all thunks |
| DELETED: lib/supabase.ts | Removed unused Supabase client |
| DELETED: hooks/use-habit-tracker.ts | Removed old Supabase hook |

---

## 9. Final Architecture Checkpoints

✅ **Single Auth System** - JWT only, no Supabase auth  
✅ **Single Database** - SQLite via backend, no direct Supabase  
✅ **All Endpoints Protected** - `require_current_user` dependency  
✅ **User Scoping** - All queries filter by `current_user["id"]`  
✅ **ETL Pipeline** - `rebuild_daily_metrics()` with upsert  
✅ **Analytics Layer** - `daily_metrics` warehouse table  
✅ **Standalone Ready** - Deploy backend, friends can use  

---

## 10. Interview Prep Summary

| Concept | Your Project Example |
|---------|---------------------|
| **Python** | FastAPI backend, Pydantic validation, context managers |
| **SQL** | Complex JOINs, GROUP BY, UPSERT, indexes |
| **ETL** | `rebuild_daily_metrics()` - Extract/Transform/Load |
| **JWT Auth** | HS256 tokens, secure password hashing (PBKDF2) |
| **Data Modeling** | Raw tables (OLTP) vs Metrics table (OLAP) |
| **API Design** | RESTful endpoints, proper HTTP status codes |
| **Database** | SQLite for dev, PostgreSQL-ready queries |

---

> **Remember**: Indha project la nee actual production-ready backend build panniruka. Interview la confidently explain pannu - "I built a full-stack mobile app with JWT auth, ETL pipeline, and analytics warehouse layer."
