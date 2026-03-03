# LIFELOG 360 - MERMAID DIAGRAMS

## Instructions for Converting Mermaid to Images

1. **Online Tool**: Visit https://mermaid.live
2. **Paste the code** from each section below
3. **Download as PNG** (recommended resolution: 2000x1500 for print quality)
4. **Insert into Word document** using Insert > Pictures

---

## Fig 3.1 - System Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["📱 Client Layer (Mobile Application)"]
        direction TB
        RN["React Native + Expo"]
        Redux["Redux Toolkit<br/>State Management"]
        UI["UI Components<br/>• HabitCard<br/>• AddHabitModal<br/>• DailyLogs<br/>• Analytics"]
        Theme["Theme System<br/>Dark/Light Mode"]
        
        RN --> Redux
        Redux --> UI
        Theme --> UI
    end

    subgraph Backend["⚙️ Backend Layer (Python FastAPI)"]
        direction TB
        API["FastAPI REST API<br/>Port: 8000"]
        Auth["Authentication<br/>Module"]
        Routes["API Endpoints<br/>• /users<br/>• /daily-notes<br/>• /habits<br/>• /sleep-logs<br/>• /water-logs"]
        
        API --> Auth
        API --> Routes
    end

    subgraph Storage["💾 Data Layer"]
        direction LR
        SQLite["SQLite Database<br/>Local Storage"]
        AsyncStorage["AsyncStorage<br/>Theme Preferences"]
        ImageStore["Image Storage<br/>Compressed Media"]
    end

    subgraph External["🌐 External Services"]
        direction LR
        Supabase["Supabase<br/>(Optional Cloud)"]
        ImagePicker["Expo ImagePicker<br/>Camera/Gallery"]
    end

    Client <-->|"HTTP/JSON"| Backend
    Backend <--> SQLite
    Client --> AsyncStorage
    Client --> ImageStore
    Client --> ImagePicker
    Backend -.->|"Optional"| Supabase

    style Client fill:#e1f5fe,stroke:#01579b
    style Backend fill:#fff3e0,stroke:#e65100
    style Storage fill:#e8f5e9,stroke:#1b5e20
    style External fill:#fce4ec,stroke:#880e4f
```

---

## Fig 3.2 - Use Case Diagram

```mermaid
flowchart LR
    subgraph Actors
        User((👤 User))
        Premium((⭐ Premium<br/>User))
        System((🖥️ System))
    end

    subgraph AuthModule["Authentication"]
        UC1[Register Account]
        UC2[Login]
        UC3[Logout]
        UC4[Manage Profile]
    end

    subgraph HabitModule["Habit Tracker"]
        UC5[Create Habit]
        UC6[Mark Habit Complete]
        UC7[View Habit Calendar]
        UC8[Track Streaks]
        UC9[Earn XP & Level Up]
        UC10[Use Streak Freeze]
    end

    subgraph DailyLogsModule["Daily Logs"]
        UC11[Create Daily Log]
        UC12[Add Images to Log]
        UC13[Set Mood Emoji]
        UC14[Add Tags to Log]
        UC15[View Timeline]
        UC16[View Calendar Mode]
        UC17[View Stories Mode]
        UC18[Pin/Lock Entry]
    end

    subgraph HealthModule["Health Tracking"]
        UC19[Log Sleep]
        UC20[Log Water Intake]
        UC21[Log Mood]
        UC22[View Analytics]
    end

    subgraph SettingsModule["Settings"]
        UC23[Toggle Dark/Light Theme]
        UC24[Manage Subscription]
        UC25[Export Data]
    end

    User --> UC1
    User --> UC2
    User --> UC3
    User --> UC4
    User --> UC5
    User --> UC6
    User --> UC7
    User --> UC8
    User --> UC11
    User --> UC15
    User --> UC19
    User --> UC20
    User --> UC21
    User --> UC22
    User --> UC23

    Premium --> UC12
    Premium --> UC16
    Premium --> UC17
    Premium --> UC18
    Premium --> UC24
    Premium --> UC25

    System --> UC9
    System --> UC10

    style User fill:#bbdefb,stroke:#1565c0
    style Premium fill:#fff59d,stroke:#f9a825
    style System fill:#c8e6c9,stroke:#2e7d32
```

---

## Fig 3.3 - Data Flow Diagram (Level 0 - Context Diagram)

```mermaid
flowchart LR
    User((👤 User))
    
    subgraph System["LifeLog 360 System"]
        LL["📱 LifeLog 360<br/>Mobile Application"]
    end

    User -->|"User Registration Data"| LL
    User -->|"Login Credentials"| LL
    User -->|"Habit Information"| LL
    User -->|"Daily Log Entries"| LL
    User -->|"Health Metrics"| LL
    User -->|"Theme Preferences"| LL
    User -->|"Images (Camera/Gallery)"| LL
    
    LL -->|"Authentication Status"| User
    LL -->|"Habit Progress & Streaks"| User
    LL -->|"Daily Log Timeline"| User
    LL -->|"Analytics Dashboard"| User
    LL -->|"Notifications & Reminders"| User
    LL -->|"Gamification Rewards (XP/Level)"| User

    style LL fill:#4fc3f7,stroke:#0277bd,stroke-width:3px
    style User fill:#ffcc80,stroke:#ef6c00,stroke-width:2px
```

---

## Fig 3.4 - Data Flow Diagram (Level 1)

```mermaid
flowchart TB
    User((👤 User))

    subgraph Process1["1.0 Authentication Manager"]
        P1["Process<br/>User Authentication"]
    end

    subgraph Process2["2.0 Habit Manager"]
        P2["Process<br/>Habit Operations"]
    end

    subgraph Process3["3.0 Daily Logs Manager"]
        P3["Process<br/>Daily Entries"]
    end

    subgraph Process4["4.0 Health Manager"]
        P4["Process<br/>Health Tracking"]
    end

    subgraph Process5["5.0 Analytics Engine"]
        P5["Process<br/>Data Analysis"]
    end

    subgraph Process6["6.0 Theme Manager"]
        P6["Process<br/>Theme Settings"]
    end

    DS1[(D1: Users)]
    DS2[(D2: Habits)]
    DS3[(D3: Habit Logs)]
    DS4[(D4: Daily Notes)]
    DS5[(D5: Sleep Logs)]
    DS6[(D6: Water Logs)]
    DS7[(D7: Mood Logs)]
    DS8[(D8: Gamification)]
    DS9[(D9: Preferences)]

    User -->|"Registration/Login"| P1
    P1 -->|"User Record"| DS1
    DS1 -->|"Auth Status"| P1
    P1 -->|"Auth Response"| User

    User -->|"Habit Data"| P2
    P2 -->|"Store Habit"| DS2
    P2 -->|"Log Completion"| DS3
    DS3 -->|"Completion Data"| P2
    P2 -->|"Update XP/Streak"| DS8
    P2 -->|"Habit Status"| User

    User -->|"Log Entry + Images"| P3
    P3 -->|"Store Entry"| DS4
    DS4 -->|"Entries"| P3
    P3 -->|"Timeline/Calendar"| User

    User -->|"Health Metrics"| P4
    P4 -->|"Sleep Data"| DS5
    P4 -->|"Water Data"| DS6
    P4 -->|"Mood Data"| DS7
    P4 -->|"Health Summary"| User

    DS2 --> P5
    DS3 --> P5
    DS4 --> P5
    DS5 --> P5
    DS6 --> P5
    DS7 --> P5
    P5 -->|"Analytics Report"| User

    User -->|"Theme Toggle"| P6
    P6 -->|"Save Preference"| DS9
    DS9 -->|"Theme Setting"| P6
    P6 -->|"Apply Theme"| User

    style Process1 fill:#e3f2fd,stroke:#1565c0
    style Process2 fill:#fff8e1,stroke:#ff8f00
    style Process3 fill:#f3e5f5,stroke:#7b1fa2
    style Process4 fill:#e8f5e9,stroke:#2e7d32
    style Process5 fill:#fce4ec,stroke:#c2185b
    style Process6 fill:#eceff1,stroke:#455a64
```

---

## Fig 4.1 - Entity Relationship Diagram (ER Diagram)

```mermaid
erDiagram
    APP_USERS {
        TEXT id PK "UUID Primary Key"
        TEXT full_name "User's Full Name"
        TEXT email UK "Unique Email"
        TEXT password_hash "Hashed Password"
        TEXT created_at "Account Creation Date"
    }

    HABITS {
        UUID id PK "Habit ID"
        UUID user_id FK "References APP_USERS"
        TEXT title "Habit Name"
        TEXT description "Habit Description"
        TEXT icon "Icon Identifier"
        TEXT color "Hex Color Code"
        TEXT frequency_type "everyday/specific_days"
        INT[] frequency_days "Days of Week"
        TIME reminder_time "Reminder Time"
        BOOLEAN is_archived "Archive Status"
        TIMESTAMP created_at "Creation Date"
        TIMESTAMP updated_at "Last Update"
    }

    HABIT_LOGS {
        UUID id PK "Log ID"
        UUID habit_id FK "References HABITS"
        DATE date "Completion Date"
        TEXT status "completed/skipped/frozen"
        TEXT notes "Optional Notes"
        TIMESTAMP created_at "Creation Date"
        TIMESTAMP updated_at "Last Update"
    }

    USER_GAMIFICATION {
        UUID user_id PK "References APP_USERS"
        INT total_xp "Total Experience Points"
        INT current_level "User Level"
        INT current_streak "Current Streak Days"
        INT best_streak "Best Streak Record"
        INT streak_freeze_inventory "Freeze Count"
        TIMESTAMP updated_at "Last Update"
    }

    DAILY_NOTES {
        TEXT id PK "Note ID"
        TEXT user_id FK "References APP_USERS"
        TEXT title "Note Title"
        TEXT content "Note Content"
        INTEGER timestamp "Unix Timestamp"
        TEXT created_at "Creation Date"
        TEXT images "JSON Array of Images"
        TEXT mood_emoji "Mood Emoji"
        TEXT tags "JSON Array of Tags"
        INTEGER is_premium "Premium Flag"
        INTEGER pinned "Pinned Flag"
        INTEGER is_locked "Lock Flag"
    }

    SLEEP_LOGS {
        TEXT id PK "Log ID"
        TEXT user_id FK "References APP_USERS"
        REAL hours "Sleep Duration"
        TEXT quality "Quality Rating"
        TEXT notes "Optional Notes"
        INTEGER timestamp "Unix Timestamp"
        TEXT created_at "Creation Date"
    }

    WATER_LOGS {
        TEXT id PK "Log ID"
        TEXT user_id FK "References APP_USERS"
        REAL amount "Amount in ml"
        TEXT drink_type "Type of Drink"
        INTEGER timestamp "Unix Timestamp"
        TEXT created_at "Creation Date"
    }

    MOOD_LOGS {
        TEXT id PK "Log ID"
        TEXT user_id FK "References APP_USERS"
        DATE log_date "Log Date"
        TEXT mood_label "Mood Description"
        SMALLINT mood_score "Score 1-10"
        TEXT notes "Optional Notes"
        TEXT created_at "Creation Date"
    }

    APP_USERS ||--o{ HABITS : "creates"
    APP_USERS ||--o| USER_GAMIFICATION : "has"
    APP_USERS ||--o{ DAILY_NOTES : "writes"
    APP_USERS ||--o{ SLEEP_LOGS : "records"
    APP_USERS ||--o{ WATER_LOGS : "tracks"
    APP_USERS ||--o{ MOOD_LOGS : "logs"
    HABITS ||--o{ HABIT_LOGS : "has"
```

---

## Fig 4.2 - Component Architecture Diagram

```mermaid
flowchart TB
    subgraph AppRoot["📱 App Root (_layout.tsx)"]
        ThemeProvider["ThemePreferenceProvider"]
        AuthProvider["AuthProvider"]
        StoreProvider["Redux StoreProvider"]
    end

    subgraph Navigation["🧭 Tab Navigation"]
        DailyLogs["📝 Daily Logs Tab"]
        HabitTracker["✅ Habit Tracker Tab"]
        Analytics["📊 Analytics Tab"]
        Profile["👤 Profile Tab"]
        Reminders["⏰ Reminders Tab"]
    end

    subgraph Components["🧩 Reusable Components"]
        HabitCard["HabitCard"]
        AddHabitModal["AddHabitModal"]
        CalendarView["CalendarArchiveView"]
        DateCircle["DateCircle"]
        ThemedView["ThemedView"]
        ThemedText["ThemedText"]
    end

    subgraph Hooks["🪝 Custom Hooks"]
        useAuth["useAuthUser"]
        useTheme["useColorScheme"]
        useHabits["useHabits"]
        useHabitTracker["useHabitTracker"]
        useThemePref["useThemePreference"]
    end

    subgraph Store["📦 Redux Store"]
        DailyLogsSlice["dailyLogsSlice"]
        HabitsSlice["habitsSlice"]
        UserSlice["userSlice"]
    end

    subgraph API["🔌 API Layer"]
        BackendAuth["backend-auth.ts"]
        SupabaseClient["supabase.ts"]
        APIConstants["constants/api.ts"]
    end

    AppRoot --> Navigation
    Navigation --> Components
    Components --> Hooks
    Hooks --> Store
    Store --> API

    style AppRoot fill:#e1f5fe,stroke:#0288d1
    style Navigation fill:#fff3e0,stroke:#f57c00
    style Components fill:#f3e5f5,stroke:#8e24aa
    style Hooks fill:#e8f5e9,stroke:#43a047
    style Store fill:#ffebee,stroke:#e53935
    style API fill:#eceff1,stroke:#546e7a
```

---

## Fig 4.3 - Redux State Flow Diagram

```mermaid
flowchart LR
    subgraph UI["👁️ UI Layer"]
        Component["React Component"]
        Dispatch["dispatch(action)"]
        Selector["useSelector(state)"]
    end

    subgraph Actions["📤 Actions"]
        AddLog["addDailyLog"]
        UpdateLog["updateDailyLog"]
        DeleteLog["deleteDailyLog"]
        TogglePin["togglePin"]
        SetFilter["setFilter"]
    end

    subgraph Store["📦 Redux Store"]
        Reducer["dailyLogsSlice<br/>Reducer"]
        State["State<br/>• logs[]<br/>• filter<br/>• viewMode<br/>• isLoading"]
    end

    subgraph Middleware["⚙️ Middleware"]
        Thunk["Redux Thunk<br/>(Async Operations)"]
        Logger["Logger<br/>(Dev Only)"]
    end

    subgraph API["🌐 Backend"]
        APICall["FastAPI<br/>Endpoints"]
        Database["SQLite<br/>Database"]
    end

    Component -->|"User Action"| Dispatch
    Dispatch --> Actions
    Actions --> Middleware
    Middleware --> Reducer
    Middleware <-->|"HTTP"| API
    API --> Database
    Reducer --> State
    State --> Selector
    Selector -->|"Re-render"| Component

    style UI fill:#e3f2fd,stroke:#1565c0
    style Actions fill:#fff8e1,stroke:#ffa000
    style Store fill:#f3e5f5,stroke:#7b1fa2
    style Middleware fill:#e8f5e9,stroke:#388e3c
    style API fill:#ffebee,stroke:#d32f2f
```

---

## Fig 4.4 - Theme System Flow Diagram

```mermaid
flowchart TB
    subgraph Profile["Profile Screen"]
        Toggle["🌓 Dark Mode Toggle<br/>(Pressable)"]
    end

    subgraph Provider["ThemePreferenceProvider"]
        Context["ThemeContext"]
        AsyncStore["AsyncStorage<br/>'theme-mode'"]
    end

    subgraph Hook["useColorScheme Hook"]
        ThemePref["useThemePreference()"]
        SystemTheme["RN useColorScheme()"]
        IsDark["isDark = scheme === 'dark'"]
    end

    subgraph Components["All Components"]
        HabitScreen["HabitScreen"]
        HabitCard2["HabitCard"]
        AddModal["AddHabitModal"]
        Chatbot["Chatbot"]
        Analytics2["Analytics"]
    end

    subgraph Styles["StyleSheet Variants"]
        LightStyle["Light Theme<br/>backgroundColor: #F8F9FA"]
        DarkStyle["Dark Theme<br/>backgroundColor: #0F1115"]
    end

    Toggle -->|"setThemeMode('dark')"| Context
    Context <-->|"Persist"| AsyncStore
    Context --> ThemePref
    SystemTheme --> Hook
    ThemePref --> IsDark
    
    IsDark -->|"isDark prop"| Components
    Components --> Styles

    style Profile fill:#e1f5fe,stroke:#0288d1
    style Provider fill:#fff3e0,stroke:#ef6c00
    style Hook fill:#e8f5e9,stroke:#2e7d32
    style Components fill:#f3e5f5,stroke:#7b1fa2
    style Styles fill:#eceff1,stroke:#455a64
```

---

## Fig 4.5 - Habit Tracking Sequence Diagram

```mermaid
sequenceDiagram
    participant U as 👤 User
    participant UI as 📱 HabitScreen
    participant R as 📦 Redux Store
    participant API as ⚙️ FastAPI
    participant DB as 💾 SQLite

    U->>UI: Opens Habit Tracker Tab
    UI->>R: dispatch(fetchHabits)
    R->>API: GET /habits?user_id=xxx
    API->>DB: SELECT * FROM habits
    DB-->>API: Habits Data
    API-->>R: JSON Response
    R-->>UI: Update habits state
    UI-->>U: Display Habit List

    U->>UI: Taps "Complete" on Habit
    UI->>R: dispatch(markHabitComplete)
    R->>API: POST /habit-logs
    API->>DB: INSERT INTO habit_logs
    DB-->>API: Success
    API->>DB: UPDATE user_gamification SET xp = xp + 10
    DB-->>API: Success
    API-->>R: Updated Stats
    R-->>UI: Update UI State
    UI-->>U: Show XP Animation ✨
    UI-->>U: Update Streak Counter 🔥
```

---

## Fig 4.6 - Daily Log Creation Sequence Diagram

```mermaid
sequenceDiagram
    participant U as 👤 User
    participant UI as 📱 DailyLogs Screen
    participant IP as 📷 ImagePicker
    participant C as 🗜️ Compressor
    participant R as 📦 Redux Store
    participant API as ⚙️ FastAPI
    participant DB as 💾 SQLite

    U->>UI: Tap "Add Log" FAB
    UI->>UI: Open BottomSheet Modal
    U->>UI: Enter Title & Content
    U->>UI: Select Mood Emoji 😊
    U->>UI: Select Tags [Work, Health]
    
    opt Premium User - Add Image
        U->>IP: Tap Camera/Gallery
        IP->>IP: Launch ImagePicker
        IP-->>UI: Selected Image URI
        UI->>C: Compress Image (900px, 82%)
        C-->>UI: Compressed Base64
    end

    U->>UI: Tap "Save"
    UI->>R: dispatch(createDailyLog)
    R->>API: POST /daily-notes
    API->>DB: INSERT INTO daily_notes
    DB-->>API: Created Log
    API-->>R: JSON Response
    R-->>UI: Update logs state
    UI->>UI: Close BottomSheet
    UI-->>U: Show Success Toast ✅
```

---

## INSTRUCTIONS FOR USE

### Step 1: Copy Mermaid Code
- Select the code block between the triple backticks (```)
- Copy the entire Mermaid code

### Step 2: Generate Image
1. Go to **https://mermaid.live**
2. Paste the code in the left panel
3. Wait for the diagram to render on the right
4. Click **"Download PNG"** or **"Download SVG"**
5. For print quality, select PNG with 2x or 3x resolution

### Alternative Tools:
- **VS Code**: Install "Markdown Preview Mermaid Support" extension
- **Draw.io**: Import Mermaid code directly
- **PlantUML**: Convert Mermaid to PlantUML syntax

### Step 3: Insert in Word Document
1. Open MS Word document
2. Position cursor where diagram should appear
3. Go to **Insert > Pictures > This Device**
4. Select the downloaded PNG file
5. Right-click image > **Wrap Text > In Line with Text**
6. Add caption: Right-click > **Insert Caption**
7. Select "Figure" label and enter description

### Figure Caption Format:
```
Fig [Chapter].[Number] – [Description]
Example: Fig 4.1 – Entity Relationship Diagram
```

---

*All diagrams are designed following academic documentation standards and match the LifeLog 360 system architecture.*
