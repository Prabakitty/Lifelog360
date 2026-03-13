# LifeLog 360 - Print-Ready Diagrams (Black & White)

> **Instructions:** Go to https://mermaid.live → paste any code block → click **Actions → PNG** → save → insert into Word.
> All diagrams are designed for B&W printing on A4.

---

## Fig 3.1 - System Architecture Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        A[React Native + Expo App]
        A1[UI Components]
        A2[Navigation]
        A3[Redux Toolkit Store]
        A4[Theme System]
        A --> A1
        A --> A2
        A --> A3
        A --> A4
    end

    subgraph "Backend Layer"
        B[Python FastAPI Server]
        B1[Auth Module]
        B2[REST API Endpoints]
        B3[Business Logic]
        B --> B1
        B --> B2
        B --> B3
    end

    subgraph "Data Layer"
        C[(SQLite Database)]
        C1[Users Table]
        C2[Habits Table]
        C3[Daily Notes Table]
        C4[Gamification Table]
        C --> C1
        C --> C2
        C --> C3
        C --> C4
    end

    subgraph "Storage Layer"
        D[AsyncStorage]
        E[Image Storage]
    end

    A <-->|HTTP / JSON| B
    B <--> C
    A <--> D
    A <--> E

    style A fill:#d9d9d9,stroke:#000000,color:#000000
    style B fill:#bfbfbf,stroke:#000000,color:#000000
    style C fill:#a6a6a6,stroke:#000000,color:#000000
    style D fill:#f2f2f2,stroke:#000000,color:#000000
    style E fill:#f2f2f2,stroke:#000000,color:#000000
```

---

## Fig 3.2 - Use Case Diagram

```mermaid
graph LR
    User((User))

    subgraph "LifeLog 360 System"
        UC1[Register Account]
        UC2[Login / Logout]
        UC3[Create Habit]
        UC4[Complete Habit]
        UC5[View Streak and XP]
        UC6[Create Daily Log]
        UC7[Attach Images]
        UC8[Set Mood]
        UC9[Log Sleep]
        UC10[Log Water Intake]
        UC11[View Analytics]
        UC12[Toggle Theme]
        UC13[Search Logs]
    end

    User --> UC1
    User --> UC2
    User --> UC3
    User --> UC4
    User --> UC5
    User --> UC6
    User --> UC7
    User --> UC8
    User --> UC9
    User --> UC10
    User --> UC11
    User --> UC12
    User --> UC13

    style User fill:#d9d9d9,stroke:#000000,color:#000000
```

---

## Fig 3.3 - Data Flow Diagram Level 0 (Context Diagram)

```mermaid
graph LR
    User((User))
    System[LifeLog 360 System]

    User -->|Registration Data| System
    User -->|Login Credentials| System
    User -->|Habit Data| System
    User -->|Daily Log Entries| System
    User -->|Health Data| System

    System -->|User Profile| User
    System -->|Habit List and Progress| User
    System -->|Daily Logs| User
    System -->|Analytics Dashboard| User
    System -->|XP and Level Info| User

    style User fill:#d9d9d9,stroke:#000000,color:#000000
    style System fill:#bfbfbf,stroke:#000000,color:#000000
```

---

## Fig 3.4 - Data Flow Diagram Level 1

```mermaid
graph TB
    User((User))

    P1[1.0 Authentication Process]
    P2[2.0 Habit Management Process]
    P3[3.0 Daily Log Process]
    P4[4.0 Health Tracking Process]
    P5[5.0 Analytics Process]

    D1[(User Data Store)]
    D2[(Habit Data Store)]
    D3[(Daily Notes Store)]
    D4[(Health Logs Store)]
    D5[(Gamification Store)]

    User -->|Login / Register| P1
    P1 -->|User Info| D1
    P1 -->|Session Token| User

    User -->|Create / Complete Habit| P2
    P2 <-->|Habit Records| D2
    P2 -->|XP Updates| D5
    P2 -->|Progress| User

    User -->|Create Entry| P3
    P3 <-->|Log Records| D3
    P3 -->|Entry Display| User

    User -->|Log Health Data| P4
    P4 <-->|Health Records| D4
    P4 -->|Confirmation| User

    User -->|Request Stats| P5
    P5 <-->|All Data| D2
    P5 <-->|All Data| D3
    P5 <-->|All Data| D4
    P5 <-->|All Data| D5
    P5 -->|Analytics Dashboard| User

    style User fill:#d9d9d9,stroke:#000000,color:#000000
    style P1 fill:#f2f2f2,stroke:#000000,color:#000000
    style P2 fill:#f2f2f2,stroke:#000000,color:#000000
    style P3 fill:#f2f2f2,stroke:#000000,color:#000000
    style P4 fill:#f2f2f2,stroke:#000000,color:#000000
    style P5 fill:#bfbfbf,stroke:#000000,color:#000000
```

---

## Fig 4.1 - Entity Relationship Diagram

```mermaid
erDiagram
    APP_USERS ||--o{ HABITS : creates
    APP_USERS ||--o{ DAILY_NOTES : writes
    APP_USERS ||--o{ SLEEP_LOGS : records
    APP_USERS ||--o{ WATER_LOGS : tracks
    APP_USERS ||--|| USER_GAMIFICATION : has
    HABITS ||--o{ HABIT_LOGS : generates

    APP_USERS {
        TEXT id PK
        TEXT full_name
        TEXT email UK
        TEXT password_hash
        TEXT created_at
    }

    HABITS {
        TEXT id PK
        TEXT user_id FK
        TEXT title
        TEXT description
        TEXT frequency_type
        TEXT frequency_days
        TEXT reminder_time
        INT is_archived
        TEXT created_at
    }

    HABIT_LOGS {
        TEXT id PK
        TEXT habit_id FK
        TEXT date
        TEXT status
        TEXT notes
        TEXT created_at
    }

    DAILY_NOTES {
        TEXT id PK
        TEXT user_id FK
        TEXT title
        TEXT content
        INT timestamp
        TEXT images
        TEXT mood_emoji
        TEXT tags
        INT pinned
        INT is_locked
    }

    USER_GAMIFICATION {
        TEXT user_id PK
        INT total_xp
        INT current_level
        INT current_streak
        INT best_streak
        INT streak_freeze_inventory
    }

    SLEEP_LOGS {
        TEXT id PK
        TEXT user_id FK
        REAL hours
        TEXT quality
        TEXT notes
        INT timestamp
    }

    WATER_LOGS {
        TEXT id PK
        TEXT user_id FK
        REAL amount
        TEXT drink_type
        INT timestamp
    }
```

---

## Fig 4.2 - Component Architecture Diagram

```mermaid
graph TB
    subgraph "App Entry"
        Entry[_layout.tsx]
    end

    subgraph "Navigation Layer"
        TabNav[Tab Navigator]
        Tab1[Daily Logs Tab]
        Tab2[Habit Tracker Tab]
        Tab3[Analytics Tab]
        Tab4[Profile Tab]
        Tab5[Reminders Tab]
    end

    subgraph "Screen Components"
        S1[DailyLogsScreen]
        S2[HabitScreen]
        S3[AnalyticsScreen]
        S4[ProfileScreen]
        S5[RemindersScreen]
    end

    subgraph "Reusable Components"
        C1[HabitCard]
        C2[AddHabitModal]
        C3[DateCircle]
        C4[ThemedView]
        C5[ThemedText]
        C6[HeatmapGrid]
    end

    subgraph "State Management"
        Store[Redux Store]
        Slice1[habitsSlice]
        Slice2[dailyLogsSlice]
        Slice3[healthSlice]
    end

    Entry --> TabNav
    TabNav --> Tab1 --> S1
    TabNav --> Tab2 --> S2
    TabNav --> Tab3 --> S3
    TabNav --> Tab4 --> S4
    TabNav --> Tab5 --> S5

    S2 --> C1
    S2 --> C2
    S2 --> C3
    S1 --> C4
    S1 --> C5
    S2 --> C6

    S1 <--> Store
    S2 <--> Store
    S3 <--> Store
    Store --> Slice1
    Store --> Slice2
    Store --> Slice3

    style Entry fill:#d9d9d9,stroke:#000000,color:#000000
    style Store fill:#bfbfbf,stroke:#000000,color:#000000
```

---

## Fig 4.3 - Redux State Flow (Sequence Diagram)

```mermaid
sequenceDiagram
    participant UI as UI Component
    participant Action as Action Creator
    participant Reducer as Slice Reducer
    participant Store as Redux Store
    participant API as Backend API

    UI->>Action: Dispatch Action (completeHabit)
    Action->>Reducer: Action with Payload
    Reducer->>Store: Update State (immutable)
    Store->>UI: State Change Notification
    UI->>UI: Re-render with New State

    Note over Action,API: Async Thunk Flow
    UI->>Action: Dispatch Async Action
    Action->>API: API Request
    API-->>Action: Response Data
    Action->>Reducer: Fulfilled Action
    Reducer->>Store: Update State
    Store->>UI: Re-render
```

---

## Fig 4.4 - Theme System Flow Diagram

```mermaid
graph TB
    subgraph "App Startup"
        A[App Launch]
        B{Check AsyncStorage}
        C[Load Saved Theme]
        D[Use Default Light Theme]
    end

    subgraph "Theme Provider"
        E[ThemePreferenceContext]
        F[themeMode State]
        G[setThemeMode Function]
    end

    subgraph "UI Components"
        H[ThemedView]
        I[ThemedText]
        J[HabitCard]
        K[All Components]
    end

    subgraph "User Action"
        L[Toggle Theme Button]
        M[Update AsyncStorage]
    end

    A --> B
    B -->|Theme Found| C --> E
    B -->|No Theme| D --> E
    E --> F
    E --> G

    F --> H
    F --> I
    F --> J
    F --> K

    L --> G
    G --> M
    G --> F

    style A fill:#d9d9d9,stroke:#000000,color:#000000
    style E fill:#bfbfbf,stroke:#000000,color:#000000
    style L fill:#f2f2f2,stroke:#000000,color:#000000
```

---

## Fig 4.5 - Habit Tracking Sequence Diagram

```mermaid
sequenceDiagram
    participant User
    participant App as Mobile App
    participant Redux as Redux Store
    participant API as Backend API
    participant DB as SQLite DB

    User->>App: Tap Complete Button
    App->>Redux: Dispatch completeHabit()
    Redux->>API: POST /habit-logs
    API->>DB: INSERT habit_log
    DB-->>API: Success

    API->>DB: UPDATE user_gamification XP+10
    DB-->>API: Updated

    API->>DB: Calculate new streak
    DB-->>API: Streak data

    API-->>Redux: Response with updated data
    Redux-->>App: State updated
    App-->>User: Show XP animation
    App-->>User: Update streak display

    Note over App,User: Gamification feedback shown to user
```

---

## Fig 4.6 - Daily Log Creation Sequence Diagram

```mermaid
sequenceDiagram
    participant User
    participant App as Mobile App
    participant Compress as ImageManipulator
    participant Redux as Redux Store
    participant API as Backend API
    participant DB as SQLite DB

    User->>App: Tap New Log button
    App->>User: Show AddLogModal
    User->>App: Enter title and content
    User->>App: Select image from gallery

    App->>Compress: Compress image 900px 82%
    Compress-->>App: Base64 compressed image

    User->>App: Select mood emoji
    User->>App: Add tags
    User->>App: Tap Save

    App->>Redux: Dispatch addDailyLog()
    Redux->>API: POST /daily-notes
    API->>DB: INSERT daily_notes
    DB-->>API: Success with ID

    API-->>Redux: Created log response
    Redux-->>App: State updated
    App-->>User: Close modal and show log
```

---

## HOW TO INSERT INTO WORD (Step-by-Step)

### Method 1 — PNG from mermaid.live (Recommended)

1. Open https://mermaid.live in your browser
2. Delete all default code in the left panel
3. Copy only the code inside the triple-backtick block (e.g., `graph TB ... `)
4. Paste it into the left panel — the diagram appears on the right
5. Click **Actions** (top right) → **PNG**
6. The PNG downloads to your computer
7. In Word: **Insert → Pictures → This Device** → select the downloaded PNG
8. Right-click the image → **Size and Position** → set width to **14 cm** to fit A4 properly
9. Add caption below: **Bold**, centered, e.g. `Fig 4.1: Entity Relationship Diagram`

### Method 2 — SVG for Sharper Print Quality

1. Same steps 1–4 above
2. Click **Actions → SVG** instead of PNG
3. Open the downloaded `.svg` file in **Google Chrome**
4. Press **Ctrl+P** → set destination to **Microsoft Print to PDF**
5. Page size: A4, margins: None → Print
6. In Word: **Insert → Object → Text from File** → select the PDF page
   (Or use Insert → Pictures and select the SVG directly — Word 2016+ supports SVG)

### Why B&W Diagrams Print Better

| Old (coloured) | New (this file) |
|---|---|
| fill:#61DAFB (blue) → prints as dark blob | fill:#d9d9d9 (light grey) → clear in B&W |
| Emoji icons (📱🐍) → becomes squares | Plain text labels → prints correctly |
| Looks like screenshot | Looks like proper technical diagram |

