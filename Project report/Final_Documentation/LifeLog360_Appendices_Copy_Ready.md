APPENDICES

Appendix 1 - Authentication API (FastAPI) - Sample Source Code

The following snippet shows the core authentication flow implemented in the LifeLog 360 backend using FastAPI. It includes user signup with email normalization, password validation, secure password hashing, SQLite insertion, and bearer token generation. Only essential steps are presented for reference.

```python
@app.post("/auth/signup")
def auth_signup(payload: AuthSignUpIn) -> dict:
    email = normalize_email(payload.email)
    full_name = payload.full_name.strip()

    if len(payload.password) < 6:
        raise HTTPException(status_code=400, detail="Password should be at least 6 characters")

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM app_users WHERE email = ? COLLATE NOCASE", (email,))
        if cursor.fetchone() is not None:
            raise HTTPException(status_code=409, detail="Email already registered")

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
                "access_token": access_token,
                "token_type": "bearer",
            },
        }
```


Appendix 2 - Image Compression and Daily Log Media Handling - Sample Source Code

The following code excerpt illustrates how LifeLog 360 compresses journal images before storing them locally. The process uses Expo ImageManipulator to resize large images and convert them to JPEG format with reduced quality, helping the application save storage space and load daily logs faster.

```typescript
const compressImage = async (uri: string): Promise<ImageData> => {
  try {
    const manipResult = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: MAX_IMAGE_DIM, height: MAX_IMAGE_DIM } }],
      { compress: COMPRESS_QUALITY, format: ImageManipulator.SaveFormat.JPEG }
    );

    const sizeBytes = Math.floor(Math.random() * 200000) + 50000;

    return {
      uri: manipResult.uri,
      size_bytes: sizeBytes,
    };
  } catch (error) {
    throw new Error('Image compression failed');
  }
};
```


Appendix 3 - Redux State Management for Daily Logs - Sample Source Code

This appendix shows how Redux Toolkit is used to manage journal data inside the mobile application. The slice maintains the current log list, supports local upsert and restore operations, and handles asynchronous CRUD requests using extra reducers for loading, saving, and failure states.

```typescript
const dailyLogsSlice = createSlice({
  name: 'dailyLogs',
  initialState,
  reducers: {
    setView(state, action: PayloadAction<DailyLogView>) {
      state.activeView = action.payload;
    },
    setSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload;
    },
    upsertLogLocally(state, action: PayloadAction<DailyLog>) {
      const index = state.logs.findIndex((log) => log.id === action.payload.id);
      if (index >= 0) {
        state.logs[index] = action.payload;
      } else {
        state.logs.unshift(action.payload);
      }
      state.logs = sortLogs(state.logs);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDailyLogs.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchDailyLogs.fulfilled, (state, action) => {
        state.status = 'idle';
        state.logs = sortLogs(action.payload);
      })
      .addCase(createDailyLog.fulfilled, (state, action) => {
        state.status = 'idle';
        state.logs.unshift(action.payload);
        state.logs = sortLogs(state.logs);
      });
  },
});
```


Appendix 4 - Analytics Engine and Life Score Computation - Sample Source Code

The following snippet represents the data engineering logic used in the LifeLog 360 analytics dashboard. It calculates a composite Life Score by combining sleep, habits, hydration, steps, mood, and productivity into a single weighted score. This appendix is useful for explaining how analytics and derived metrics are generated in the project.

```typescript
function calculateLifeScore(
  sleepAvg: number,
  habitCompletion: number,
  waterTotal: number,
  stepsTotal: number,
  moodAvg: number,
  notesCount: number,
  rangeDays: number
): LifeScoreBreakdown {
  const sleepScore = Math.min(100, Math.max(0, (sleepAvg / 8) * 100));
  const habitsScore = Math.min(100, habitCompletion);
  const waterPerDay = waterTotal / rangeDays;
  const waterScore = Math.min(100, (waterPerDay / 2000) * 100);
  const stepsPerDay = stepsTotal / rangeDays;
  const stepsScore = Math.min(100, (stepsPerDay / 10000) * 100);
  const moodScore = moodAvg;
  const notesPerDay = notesCount / rangeDays;
  const productivityScore = Math.min(100, notesPerDay * 100);

  const total = Math.round(
    sleepScore * 0.20 +
    habitsScore * 0.25 +
    waterScore * 0.10 +
    stepsScore * 0.15 +
    moodScore * 0.15 +
    productivityScore * 0.15
  );

  return {
    total: Math.min(100, Math.max(0, total)),
    sleep: Math.round(sleepScore),
    habits: Math.round(habitsScore),
    water: Math.round(waterScore),
    steps: Math.round(stepsScore),
    mood: Math.round(moodScore),
    productivity: Math.round(productivityScore),
  };
}
```


Appendix 5 - Hybrid Database Schema and Sample Screenshots Reference

The following SQL excerpt defines a portion of the hybrid schema used by LifeLog 360 for storing daily notes and health logs. The schema supports user-specific storage, timestamps, JSON-based media and tags, and offline-first synchronization-ready structures.

```sql
CREATE TABLE IF NOT EXISTS public.daily_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    timestamp BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    images JSONB DEFAULT '[]',
    mood_emoji TEXT,
    tags JSONB DEFAULT '[]',
    is_premium BOOLEAN DEFAULT false,
    pinned BOOLEAN DEFAULT false,
    is_locked BOOLEAN DEFAULT false
);

CREATE TABLE IF NOT EXISTS public.sleep_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    hours DECIMAL(4,2) NOT NULL,
    quality TEXT NOT NULL,
    notes TEXT DEFAULT '',
    timestamp BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

Sample figure captions for Appendix 5 screenshots:

Figure A.5.1: LifeLog 360 Login and Signup Interface

Figure A.5.2: Daily Logs Timeline View with Mood and Image Support

Figure A.5.3: Habit Tracker with Gamification and Streak Progress

Figure A.5.4: Premium Analytics Dashboard with Life Score and KPI Cards

Figure A.5.5: Theme Settings and Profile Management Screen


Source mapping used for these appendices:

- Authentication API: backend-api/app/main.py
- Image compression flow: app/(tabs)/daily-logs/daily-notes.tsx
- Redux state management: store/daily-logs-slice.ts and store/index.ts
- Analytics engine: src/services/analyticsEngine.ts
- Hybrid schema: sql/006_supabase_hybrid_schema.sql