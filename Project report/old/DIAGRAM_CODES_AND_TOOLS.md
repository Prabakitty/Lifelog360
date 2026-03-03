# LifeLog360 - All Diagram Codes & Tools Guide

This document contains all diagram codes for the Phase 1 report with instructions on which online tool to use.

---

## Quick Reference Table

| Diagram | Tool | Website |
|---------|------|---------|
| System Architecture | PlantUML | https://www.plantuml.com/plantuml/uml |
| DFD Level 0 | PlantUML | https://www.plantuml.com/plantuml/uml |
| DFD Level 1 | PlantUML | https://www.plantuml.com/plantuml/uml |
| ERD | PlantUML | https://www.plantuml.com/plantuml/uml |
| Use Case | PlantUML | https://www.plantuml.com/plantuml/uml |
| Class Diagram | PlantUML | https://www.plantuml.com/plantuml/uml |
| Sequence Diagram | PlantUML | https://www.plantuml.com/plantuml/uml |
| Activity Diagram | PlantUML | https://www.plantuml.com/plantuml/uml |
| Component Diagram | PlantUML | https://www.plantuml.com/plantuml/uml |
| Gantt Chart | Mermaid | https://mermaid.live |

---

## How to Use PlantUML Online Editor

1. Go to: **https://www.plantuml.com/plantuml/uml**
2. Delete any existing code in the text area
3. Copy and paste the diagram code below
4. Click "Submit" or press Ctrl+Enter
5. Right-click the generated image → "Save image as" (PNG)
6. For SVG: Change URL from `/png/` to `/svg/`

---

## Diagram 1: System Architecture Diagram

**Tool:** PlantUML  
**Website:** https://www.plantuml.com/plantuml/uml

```plantuml
@startuml LifeLog360_System_Architecture
!theme cerulean

skinparam componentStyle rectangle
skinparam backgroundColor #FEFEFE

title LifeLog360 - System Architecture Diagram

package "Mobile Application (React Native/Expo)" {
    [UI Components] as UI
    [Navigation (Expo Router)] as Nav
    [Redux Store] as Redux
    [Screens] as Screens
    [Hooks] as Hooks
}

package "Backend Services (Python FastAPI)" {
    [REST API] as API
    [Authentication] as Auth
    [Business Logic] as Logic
    [Data Validation] as Valid
}

package "Data Layer" {
    database "SQLite\n(Local)" as SQLite
    database "PostgreSQL\n(Supabase - Cloud)" as Postgres
}

package "External Services" {
    [Push Notifications\n(Expo)] as Push
    [Mobile Sensors\n(Accelerometer)] as Sensors
}

UI --> Nav : routes
Nav --> Screens : renders
Screens --> Hooks : data
Hooks --> Redux : state
Redux --> API : HTTP/REST
API --> Auth : validate
Auth --> Logic : process
Logic --> Valid : validate
Valid --> SQLite : persist
Valid --> Postgres : sync

Sensors --> Hooks : sensor data
Push --> UI : notifications

@enduml
```

---

## Diagram 2: Context Diagram (Level 0 DFD)

**Tool:** PlantUML  
**Website:** https://www.plantuml.com/plantuml/uml

```plantuml
@startuml LifeLog360_DFD_Level0
!theme plain

title LifeLog360 - Context Diagram (Level 0 DFD)

actor "User" as User
rectangle "LifeLog360\nMobile Application" as System
database "Local Database\n(SQLite)" as DB
cloud "External Services" as External

User --> System : Input data\n(logs, habits, notes)
System --> User : Feedback\n(analytics, notifications)
System --> DB : Store/Retrieve data
System <-- DB : Persisted data
System --> External : Sync/Notifications
External --> System : Push notifications

@enduml
```

---

## Diagram 3: Level 1 Data Flow Diagram

**Tool:** PlantUML  
**Website:** https://www.plantuml.com/plantuml/uml

```plantuml
@startuml LifeLog360_DFD_Level1
!theme plain

title LifeLog360 - Level 1 Data Flow Diagram

actor "User" as User

rectangle "Authentication\nModule" as Auth
rectangle "Daily Logs\nModule" as DailyLogs
rectangle "Habit Tracker\nModule" as Habits
rectangle "Analytics\nModule" as Analytics
rectangle "Profile\nModule" as Profile

database "SQLite\nDatabase" as DB
database "Backend\nAPI" as API

User --> Auth : Login/Register
Auth --> API : Authenticate
API --> Auth : JWT Token

User --> DailyLogs : Create/Edit logs
DailyLogs --> DB : Store logs
DailyLogs --> API : Sync logs

User --> Habits : Track habits
Habits --> DB : Store completions
Habits --> API : Sync habits

Analytics --> DB : Query data
Analytics --> User : Display insights

User --> Profile : Update settings
Profile --> DB : Store preferences

@enduml
```

---

## Diagram 4: Entity Relationship Diagram (ERD)

**Tool:** PlantUML  
**Website:** https://www.plantuml.com/plantuml/uml

```plantuml
@startuml LifeLog360_ERD
!theme plain

title LifeLog360 - Entity Relationship Diagram

entity "app_users" as Users {
    *id : TEXT <<PK>>
    --
    full_name : TEXT
    email : TEXT <<UNIQUE>>
    password_hash : TEXT
    created_at : TEXT
}

entity "habits" as Habits {
    *id : UUID <<PK>>
    --
    user_id : UUID <<FK>>
    title : TEXT
    description : TEXT
    icon : TEXT
    color : TEXT
    frequency_type : TEXT
    frequency_days : INT[]
    reminder_time : TIME
    is_archived : BOOLEAN
    created_at : TIMESTAMP
}

entity "habit_logs" as HabitLogs {
    *id : UUID <<PK>>
    --
    habit_id : UUID <<FK>>
    date : DATE
    status : TEXT
    notes : TEXT
    created_at : TIMESTAMP
}

entity "daily_notes" as Notes {
    *id : TEXT <<PK>>
    --
    user_id : TEXT <<FK>>
    title : TEXT
    content : TEXT
    timestamp : INTEGER
    mood_emoji : TEXT
    tags : TEXT
    is_premium : INTEGER
    pinned : INTEGER
}

entity "mood_logs" as Moods {
    *id : TEXT <<PK>>
    --
    user_id : TEXT <<FK>>
    mood : TEXT
    emoji : TEXT
    note : TEXT
    timestamp : INTEGER
}

entity "sleep_logs" as Sleep {
    *id : TEXT <<PK>>
    --
    user_id : TEXT <<FK>>
    hours : REAL
    quality : TEXT
    notes : TEXT
    timestamp : INTEGER
}

entity "water_logs" as Water {
    *id : TEXT <<PK>>
    --
    user_id : TEXT <<FK>>
    amount : REAL
    drink_type : TEXT
    timestamp : INTEGER
}

entity "financial_logs" as Financial {
    *id : TEXT <<PK>>
    --
    user_id : TEXT <<FK>>
    transaction_type : TEXT
    amount : REAL
    category : TEXT
    note : TEXT
    timestamp : INTEGER
}

entity "steps_logs" as Steps {
    *id : TEXT <<PK>>
    --
    user_id : TEXT <<FK>>
    log_date : TEXT
    total_steps : INTEGER
    goal_steps : INTEGER
    distance_km : REAL
    calories_kcal : REAL
}

entity "user_gamification" as Gamification {
    *user_id : UUID <<PK, FK>>
    --
    total_xp : INTEGER
    current_level : INTEGER
    current_streak : INTEGER
    best_streak : INTEGER
    streak_freeze_inventory : INTEGER
}

Users ||--o{ Habits : creates
Users ||--o{ Notes : writes
Users ||--o{ Moods : logs
Users ||--o{ Sleep : records
Users ||--o{ Water : tracks
Users ||--o{ Financial : manages
Users ||--o{ Steps : counts
Users ||--|| Gamification : has
Habits ||--o{ HabitLogs : has

@enduml
```

---

## Diagram 5: Use Case Diagram

**Tool:** PlantUML  
**Website:** https://www.plantuml.com/plantuml/uml

```plantuml
@startuml LifeLog360_UseCase
!theme plain

left to right direction
title LifeLog360 - Use Case Diagram

actor "User" as User
actor "System" as System

rectangle "LifeLog360" {
    usecase "Register Account" as UC1
    usecase "Login" as UC2
    usecase "Create Daily Note" as UC3
    usecase "Track Habit" as UC4
    usecase "Log Mood" as UC5
    usecase "Record Sleep" as UC6
    usecase "Track Water Intake" as UC7
    usecase "Log Steps" as UC8
    usecase "Record Expenses" as UC9
    usecase "View Analytics" as UC10
    usecase "Manage Profile" as UC11
    usecase "Configure Reminders" as UC12
    usecase "Toggle Theme" as UC13
    usecase "Send Notifications" as UC14
    usecase "Calculate Streaks" as UC15
    usecase "Generate Insights" as UC16
}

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

System --> UC14
System --> UC15
System --> UC16

UC4 ..> UC15 : <<include>>
UC10 ..> UC16 : <<include>>

@enduml
```

---

## Diagram 6: Class Diagram

**Tool:** PlantUML  
**Website:** https://www.plantuml.com/plantuml/uml

```plantuml
@startuml LifeLog360_ClassDiagram
!theme plain

title LifeLog360 - Class Diagram

class User {
    -id: string
    -fullName: string
    -email: string
    -passwordHash: string
    -createdAt: Date
    +register()
    +login()
    +updateProfile()
}

class Habit {
    -id: UUID
    -userId: UUID
    -title: string
    -description: string
    -icon: string
    -color: string
    -frequencyType: FrequencyType
    -frequencyDays: number[]
    -reminderTime: Time
    -isArchived: boolean
    +create()
    +update()
    +archive()
    +isScheduledOn(date: Date): boolean
}

class HabitLog {
    -id: UUID
    -habitId: UUID
    -date: Date
    -status: LogStatus
    -notes: string
    +complete()
    +skip()
    +undo()
}

class DailyNote {
    -id: string
    -userId: string
    -title: string
    -content: string
    -timestamp: number
    -moodEmoji: string
    -tags: string[]
    -isPremium: boolean
    +create()
    +update()
    +delete()
    +pin()
}

class MoodLog {
    -id: string
    -userId: string
    -mood: string
    -emoji: string
    -note: string
    -timestamp: number
    +log()
    +update()
}

class SleepLog {
    -id: string
    -userId: string
    -hours: number
    -quality: SleepQuality
    -notes: string
    +log()
    +calculateAverage()
}

class WaterLog {
    -id: string
    -userId: string
    -amount: number
    -drinkType: DrinkType
    +log()
    +getDailyTotal()
}

class StepsLog {
    -id: string
    -userId: string
    -logDate: string
    -totalSteps: number
    -goalSteps: number
    -distanceKm: number
    +record()
    +updateFromSensor()
}

class FinancialLog {
    -id: string
    -userId: string
    -transactionType: TransactionType
    -amount: number
    -category: string
    +log()
    +getDailyTotal()
}

class UserGamification {
    -userId: UUID
    -totalXP: number
    -currentLevel: number
    -currentStreak: number
    -bestStreak: number
    +addXP(amount: number)
    +updateStreak()
    +checkLevelUp()
}

enum FrequencyType {
    EVERYDAY
    SPECIFIC_DAYS
}

enum LogStatus {
    COMPLETED
    SKIPPED
    FROZEN
}

enum SleepQuality {
    POOR
    OKAY
    GOOD
}

enum DrinkType {
    WATER
    TEA
    JUICE
    COFFEE
}

User "1" --> "*" Habit : creates
User "1" --> "*" DailyNote : writes
User "1" --> "*" MoodLog : logs
User "1" --> "*" SleepLog : records
User "1" --> "*" WaterLog : tracks
User "1" --> "*" StepsLog : counts
User "1" --> "*" FinancialLog : manages
User "1" --> "1" UserGamification : has
Habit "1" --> "*" HabitLog : has

@enduml
```

---

## Diagram 7: Sequence Diagram - Habit Completion

**Tool:** PlantUML  
**Website:** https://www.plantuml.com/plantuml/uml

```plantuml
@startuml LifeLog360_Sequence_HabitCompletion
!theme plain

title LifeLog360 - Habit Completion Sequence Diagram

actor User
participant "HabitScreen" as Screen
participant "useHabits Hook" as Hook
participant "Redux Store" as Redux
participant "Backend API" as API
database "SQLite DB" as DB

User -> Screen : Tap on habit checkbox
Screen -> Hook : completeHabit(habitId, date)
Hook -> Redux : dispatch(completeHabitAction)
Redux -> Redux : Update local state
Redux --> Screen : Re-render with completion

Hook -> API : POST /habit-logs
API -> DB : INSERT habit_log
DB --> API : Success
API --> Hook : Confirmation

Hook -> Hook : calculateStreak()
Hook -> Redux : dispatch(updateGamification)
Redux --> Screen : Update XP & streak display

Screen --> User : Show completion animation\n& updated progress

@enduml
```

---

## Diagram 8: Sequence Diagram - User Authentication

**Tool:** PlantUML  
**Website:** https://www.plantuml.com/plantuml/uml

```plantuml
@startuml LifeLog360_Sequence_Auth
!theme plain

title LifeLog360 - User Authentication Sequence Diagram

actor User
participant "AuthScreen" as Auth
participant "backend-auth.ts" as AuthLib
participant "FastAPI Backend" as API
database "SQLite DB" as DB

User -> Auth : Enter email & password
Auth -> Auth : Validate input format
Auth -> AuthLib : loginWithBackend(email, password)
AuthLib -> API : POST /login\n{email, password}

API -> DB : SELECT user WHERE email = ?
DB --> API : User record

API -> API : verify_password(input, hash)

alt Password Valid
    API -> API : Generate JWT token
    API --> AuthLib : {user, token}
    AuthLib -> AuthLib : Store session in AsyncStorage
    AuthLib --> Auth : Success
    Auth -> Auth : router.replace('/(tabs)/daily-logs')
    Auth --> User : Navigate to Dashboard
else Password Invalid
    API --> AuthLib : 401 Unauthorized
    AuthLib --> Auth : Error
    Auth --> User : Display error message
end

@enduml
```

---

## Diagram 9: Activity Diagram - Daily Log Creation

**Tool:** PlantUML  
**Website:** https://www.plantuml.com/plantuml/uml

```plantuml
@startuml LifeLog360_Activity_DailyLog
!theme plain

title LifeLog360 - Daily Log Creation Activity Diagram

start

:User opens Daily Logs tab;
:Display existing logs for today;
:User taps "Add New Log";
:Show log type selection;

if (Log type?) then (Daily Note)
    :Display note editor;
    :User enters title;
    :User enters content;
    :User selects mood emoji (optional);
    :User adds tags (optional);
    :User attaches images (optional);
elseif (Mood) then
    :Display mood selector;
    :User selects mood emoji;
    :User enters optional note;
elseif (Sleep) then
    :Display sleep tracker;
    :User enters sleep hours;
    :User selects quality;
elseif (Water) then
    :Display water tracker;
    :User enters amount;
    :User selects drink type;
elseif (Steps) then
    :Display steps input;
    :Auto-populate from sensors;
    :User can manually adjust;
else (Financial)
    :Display financial form;
    :User selects income/expense;
    :User enters amount;
    :User selects category;
endif

:Validate input data;

if (Valid?) then (yes)
    :Save to local SQLite;
    :Update Redux state;
    :Sync with backend API;
    :Show success feedback;
else (no)
    :Display validation errors;
    :Return to form;
endif

:Update dashboard metrics;
:Refresh daily summary;

stop

@enduml
```

---

## Diagram 10: Component Diagram

**Tool:** PlantUML  
**Website:** https://www.plantuml.com/plantuml/uml

```plantuml
@startuml LifeLog360_ComponentDiagram
!theme plain

title LifeLog360 - Component Diagram

package "Mobile Application" {
    
    package "App Layer" {
        [_layout.tsx] as RootLayout
        [index.tsx] as Index
        [AuthScreen.tsx] as Auth
        [signup.tsx] as Signup
    }
    
    package "Tabs" {
        [(tabs)/_layout.tsx] as TabLayout
        [daily-logs/] as DailyLogs
        [habit-tracker.tsx] as HabitTracker
        [analytics.tsx] as Analytics
        [profile.tsx] as Profile
        [chatbot.tsx] as Chatbot
    }
    
    package "Components" {
        [HabitCard.tsx] as HabitCard
        [AddHabitModal.tsx] as AddHabit
        [HeatmapGrid.tsx] as Heatmap
        [premium-tab-bar.tsx] as TabBar
    }
    
    package "Screens" {
        [HabitScreen.tsx] as HabitScreen
        [HabitAnalyticsScreen.tsx] as HabitAnalytics
        [HabitDetailScreen.tsx] as HabitDetail
    }
    
    package "Hooks" {
        [useHabits.ts] as UseHabits
        [use-auth-user.ts] as UseAuth
        [use-color-scheme.ts] as UseTheme
        [theme-preference.tsx] as ThemePref
    }
    
    package "Store (Redux)" {
        [daily-logs-slice.ts] as DailySlice
        [index.ts] as StoreIndex
    }
    
    package "Libraries" {
        [backend-auth.ts] as BackendAuth
        [frequencyEngine.ts] as FreqEngine
        [streakCalculator.ts] as StreakCalc
        [supabase.ts] as Supabase
    }
}

package "Backend API (Python)" {
    [main.py] as Main
    [Database Init] as DBInit
    [Auth Endpoints] as AuthAPI
    [Log Endpoints] as LogAPI
}

RootLayout --> TabLayout
TabLayout --> DailyLogs
TabLayout --> HabitTracker
HabitTracker --> HabitScreen
HabitScreen --> HabitCard
HabitScreen --> UseHabits
UseHabits --> BackendAuth
UseHabits --> FreqEngine
UseHabits --> StreakCalc
UseHabits --> StoreIndex
BackendAuth --> Main
Main --> DBInit
Main --> AuthAPI
Main --> LogAPI

@enduml
```

---

## Diagram 11: Gantt Chart

**Tool:** Mermaid  
**Website:** https://mermaid.live

### How to Use Mermaid Live:
1. Go to: **https://mermaid.live**
2. Delete any existing code in the left panel
3. Copy and paste the code below
4. The diagram appears on the right side
5. Click "Actions" → "Download PNG" or "Download SVG"

```mermaid
gantt
    title LifeLog360 Phase II Work Schedule
    dateFormat  YYYY-MM-DD
    section Analysis
    AI Insights Development     :a1, 2026-03-01, 14d
    section Cloud Integration
    Supabase Integration        :a2, after a1, 14d
    section Gamification
    Achievements & Badges       :a3, after a2, 14d
    section Premium
    Premium Features            :a4, after a3, 14d
    section Widgets
    Home Screen Widgets         :a5, after a4, 14d
    section Data
    Export/Import Features      :a6, after a5, 14d
    section Optimization
    Performance Tuning          :a7, after a6, 14d
    section Release
    Testing & App Store         :a8, after a7, 14d
```

---

## Alternative Tools

### If PlantUML Online is Slow:

1. **Kroki** - https://kroki.io/
   - Supports PlantUML, Mermaid, and more
   - Use: https://kroki.io/#try

2. **PlantText** - https://www.planttext.com/
   - Clean interface for PlantUML

3. **Diagrams.net (draw.io)** - https://app.diagrams.net/
   - For manual diagram creation
   - Export to any format

### For Better Looking Diagrams:

1. **Lucidchart** - https://www.lucidchart.com/ (Premium, but free tier available)
2. **Figma** - https://www.figma.com/ (Free for individuals)
3. **Canva** - https://www.canva.com/ (Templates available)

---

## Tips for Best Results

1. **Use SVG format** for best quality (scalable in Word documents)
2. **For PlantUML**: Add `!theme cerulean` or `!theme plain` for better colors
3. **For dark backgrounds**: Use `skinparam backgroundColor #1a1a2e`
4. **For larger diagrams**: Increase browser zoom before downloading
5. **In Word document**: Insert → Pictures → Select downloaded PNG/SVG

---

## Quick Diagram Summary

| # | Diagram Name | Section in Report |
|---|--------------|-------------------|
| 1 | System Architecture | 3.1 |
| 2 | Context Diagram (Level 0 DFD) | 3.4 |
| 3 | Level 1 DFD | 3.4 |
| 4 | ERD (Entity Relationship) | 3.5 |
| 5 | Use Case Diagram | 3.6 |
| 6 | Class Diagram | 3.6 |
| 7 | Sequence Diagram (Habit) | 3.6 |
| 8 | Sequence Diagram (Auth) | 3.6 |
| 9 | Activity Diagram | 3.6 |
| 10 | Component Diagram | 3.6 |
| 11 | Gantt Chart | 4.4 |

---

*All codes tested and verified. Copy directly to the respective online tools.*
