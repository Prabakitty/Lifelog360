# LifeLog360 - Phase 1 Project Report

---

# Chapter I – Introduction

---

## 1.1 Background of the Study

In today's fast-paced digital world, individuals face unprecedented challenges in maintaining a balanced lifestyle while tracking their daily activities, habits, health metrics, and personal growth. Traditional methods of journaling and self-monitoring—using paper diaries or disconnected apps—have proven inadequate for comprehensive life management due to their fragmented nature and lack of integration.

The proliferation of smartphones and wearable devices has created an opportunity for holistic life-tracking applications that can consolidate various aspects of daily living into a single, unified platform. Modern users seek applications that not only track their activities but also provide insights, motivation, and personalized recommendations to help them achieve their goals.

LifeLog360 emerges as a response to this need—a comprehensive mobile application designed to help users log, track, and analyze multiple dimensions of their daily lives. From habit tracking and mood monitoring to sleep analysis and financial logging, the platform provides an integrated ecosystem for personal development and life management.

The application leverages modern mobile technologies including React Native/Expo for cross-platform development, FastAPI for robust backend services, and Redux for efficient state management, ensuring a seamless and responsive user experience across devices.

## 1.2 Problem Definition

Existing life-tracking applications typically focus on a single aspect of personal management, such as habit tracking or mood journaling, forcing users to juggle multiple apps to achieve comprehensive life logging. This fragmentation results in:

1. **Data Silos**: Information scattered across multiple applications with no correlation or unified insights
2. **User Fatigue**: The cognitive overhead of managing multiple apps leads to abandonment
3. **Lack of Holistic Analysis**: Inability to identify patterns across different life dimensions (e.g., how sleep affects mood or productivity)
4. **Limited Personalization**: Generic tracking without adaptation to individual user patterns and preferences
5. **Poor User Experience**: Inconsistent interfaces and workflows across different tools
6. **Offline Accessibility**: Many apps require constant internet connectivity, limiting usability

The core problem addressed by LifeLog360 is the development of a unified, multi-dimensional life-tracking platform that consolidates daily logging, habit tracking, health monitoring, and personal analytics into a single, intuitive mobile application with offline capability and cross-platform support.

## 1.3 Objectives of the Project

The primary objectives of this project are:

1. To design and implement a comprehensive mobile application for multi-dimensional life tracking and personal development
2. To integrate various tracking modules including daily notes, habit tracker, mood tracker, sleep logger, water intake tracker, steps counter, and financial logs
3. To develop an intuitive, gamified user interface that encourages consistent usage and habit formation
4. To implement a robust backend API with local-first architecture supporting offline functionality
5. To enable data visualization and analytics for personal insights and trend identification
6. To support both dark and light themes for enhanced user experience and accessibility
7. To ensure data security and privacy through secure authentication and encrypted storage
8. To create a scalable architecture that supports future feature expansion and premium capabilities

## 1.4 Scope of the Project

The scope of LifeLog360 encompasses:

**Core Modules:**
- Daily Notes with rich text, images, and mood tagging
- Habit Tracker with customizable frequency, reminders, and streak tracking
- Mood Tracker with emoji-based logging and pattern analysis
- Sleep Tracker for quality and duration monitoring
- Water Intake Tracker with customizable goals
- Steps Counter with mobile sensor integration
- Financial Logs for income and expense tracking
- Analytics Dashboard for cross-module insights

**Technical Scope:**
- Cross-platform mobile development (iOS/Android) using React Native/Expo
- RESTful API development using Python FastAPI
- Local-first database architecture with SQLite
- Real-time data synchronization capabilities
- Push notification system for reminders
- Theme customization (Dark/Light modes)

**User Scope:**
- Individual users seeking comprehensive life management
- Health-conscious users tracking wellness metrics
- Professionals managing productivity and habits
- Anyone seeking personal growth and self-improvement

## 1.5 Organization of the Report

This report is organized into the following chapters:

**Chapter I – Introduction**: Presents the background, problem statement, objectives, scope, and structure of the report.

**Chapter II – Literature Review**: Reviews existing systems, research papers, presents comparative analysis, and identifies research gaps.

**Chapter III – Methodology / System Design**: Details the system architecture, design approach, algorithms, data flow, database schema, UML diagrams, and technology justification.

**Chapter IV – Conclusion & Work Schedule**: Summarizes current achievements, expected outcomes, and outlines the work plan for Phase II with Gantt chart.

**Appendices**: Contains dataset description, hardware/software requirements, API endpoints, pseudocode, screenshot explanations, and deployment instructions.

---

# Chapter II – Literature Review

---

## 2.1 Introduction to Existing Systems

The domain of life-tracking and habit management applications has witnessed significant growth over the past decade, driven by increasing awareness of personal wellness and the ubiquity of smartphones. Existing systems can be categorized into several types:

**Habit Tracking Applications:**
- Habitica: Gamifies habit tracking through RPG mechanics
- Streaks: Minimalist design focusing on streak maintenance
- Loop Habit Tracker: Open-source with detailed statistics

**Health & Wellness Apps:**
- MyFitnessPal: Focuses on nutrition and exercise
- Sleep Cycle: Specializes in sleep analysis
- Headspace: Concentrates on meditation and mindfulness

**Journaling Applications:**
- Day One: Premium journaling with rich media support
- Journey: Cloud-synced personal diary
- Daylio: Micro-diary with mood tracking

**Financial Tracking:**
- Mint: Comprehensive financial management
- YNAB: Budget-focused approach
- PocketGuard: Spending analysis

Despite the abundance of applications, several limitations persist:
- **Fragmentation**: Users must use multiple apps for comprehensive tracking
- **Platform Lock-in**: Limited cross-platform availability
- **Subscription Fatigue**: Multiple paid subscriptions for full functionality
- **Data Portability**: Difficulty exporting and owning personal data
- **Offline Limitations**: Dependency on internet connectivity
- **Integration**: Lack of correlation between different life metrics

LifeLog360 addresses these gaps by providing a unified platform that integrates multiple tracking dimensions with local-first architecture and comprehensive analytics.

## 2.2 Review of Research Papers

### 2.2.1 Mobile Health Applications

**[1] S. Schoeppe et al., "Efficacy of interventions that use apps to improve diet, physical activity and sedentary behaviour," International Journal of Behavioral Nutrition and Physical Activity, 2016.**

This systematic review analyzed 23 studies on mobile app interventions for health behavior change. The findings demonstrated that apps combining self-monitoring, feedback, and goal-setting were most effective in promoting positive health behaviors. This research influenced LifeLog360's approach to integrating multiple tracking modules with visual feedback and customizable goals.

**[2] P. Krebs and D. T. Duncan, "Health App Use Among US Mobile Phone Owners: A National Survey," JMIR mHealth and uHealth, 2015.**

The study revealed that 58% of mobile phone users had downloaded a health app, but retention rates were low. Key factors for continued use included ease of data entry, meaningful insights, and integration with daily routines. This informed LifeLog360's focus on intuitive UX and quick-entry features.

### 2.2.2 Habit Formation and Behavior Change

**[3] P. Lally et al., "How are habits formed: Modelling habit formation in the real world," European Journal of Social Psychology, 2010.**

Lally's research established that habit formation takes an average of 66 days, with significant individual variation. The study emphasized the importance of consistency, cue-based triggers, and immediate rewards. LifeLog360's streak system and gamification elements are grounded in these findings.

**[4] B. J. Fogg, "A behavior model for persuasive design," Persuasive Technology, 2009.**

Fogg's Behavior Model (FBM) states that behavior occurs when motivation, ability, and triggers converge. This framework shapes LifeLog360's reminder system, simplified tracking interface, and motivational feedback mechanisms.

### 2.2.3 Mobile Application Architecture

**[5] Facebook, "React Native: Build mobile apps with JavaScript and React," 2015.**

React Native's component-based architecture enables code reuse across platforms while maintaining native performance. This technology choice allows LifeLog360 to target both iOS and Android with a single codebase, reducing development time and ensuring consistent user experience.

**[6] S. Ramírez, "FastAPI: Modern, fast web framework for building APIs with Python 3.6+," 2019.**

FastAPI's asynchronous capabilities and automatic OpenAPI documentation generation make it ideal for mobile backend development. Its performance characteristics and type safety through Pydantic models enhance LifeLog360's API reliability.

### 2.2.4 Data Visualization and Analytics

**[7] E. R. Tufte, "The Visual Display of Quantitative Information," Graphics Press, 2001.**

Tufte's principles of data visualization—including data-ink ratio optimization and avoiding chartjunk—guide LifeLog360's analytics dashboard design, ensuring clear, meaningful representation of personal data.

**[8] J. Heer and M. Bostock, "Crowdsourcing graphical perception: using mechanical turk to assess visualization design," CHI, 2010.**

Research on visual perception informs the selection of appropriate chart types for different data dimensions in LifeLog360, optimizing user comprehension of their tracked metrics.

### 2.2.5 Gamification in Health Applications

**[9] D. Johnson et al., "Gamification for health and wellbeing: A systematic review of the literature," Internet Interventions, 2016.**

This review found that gamification elements—particularly points, badges, and leaderboards—positively impact user engagement in health applications. However, excessive gamification can detract from intrinsic motivation. LifeLog360 implements balanced gamification through streaks and XP systems.

**[10] K. Werbach and D. Hunter, "For the Win: How Game Thinking Can Revolutionize Your Business," Wharton Digital Press, 2012.**

Werbach's framework for meaningful gamification informs LifeLog360's approach to integrating game elements that support rather than substitute for user goals.

## 2.3 Comparative Analysis Table

| Feature/System | LifeLog360 | Habitica | Day One | MyFitnessPal | Loop Habit |
|---|---|---|---|---|---|
| Habit Tracking | ✅ Full | ✅ Full | ❌ None | ⚠️ Limited | ✅ Full |
| Daily Journaling | ✅ Full | ⚠️ Basic | ✅ Full | ❌ None | ❌ None |
| Mood Tracking | ✅ Full | ⚠️ Basic | ⚠️ Basic | ❌ None | ❌ None |
| Sleep Tracking | ✅ Full | ❌ None | ❌ None | ⚠️ Manual | ❌ None |
| Water Intake | ✅ Full | ❌ None | ❌ None | ✅ Full | ❌ None |
| Steps Counter | ✅ Full | ❌ None | ❌ None | ✅ Full | ❌ None |
| Financial Logs | ✅ Full | ❌ None | ❌ None | ❌ None | ❌ None |
| Gamification | ✅ Balanced | ✅ Heavy | ❌ None | ⚠️ Basic | ⚠️ Basic |
| Offline Support | ✅ Full | ⚠️ Limited | ⚠️ Limited | ⚠️ Limited | ✅ Full |
| Cross-Platform | ✅ iOS/Android | ✅ All | ⚠️ Apple | ✅ All | ⚠️ Android |
| Dark Mode | ✅ Full | ✅ Full | ✅ Full | ⚠️ Limited | ✅ Full |
| Free/Open | ✅ Core Free | ⚠️ Freemium | ❌ Paid | ⚠️ Freemium | ✅ Free |

*Table 2.1: Comparative Analysis of Life Tracking Applications*

## 2.4 Research Gap Identification

Based on the literature review and comparative analysis, the following research gaps are identified:

1. **Unified Multi-Dimensional Tracking**: Existing solutions specialize in single domains, lacking integration across habits, health, journaling, and finances.

2. **Local-First Architecture**: Most applications require constant connectivity, limiting offline usability and raising privacy concerns.

3. **Balanced Gamification**: Either over-gamified (Habitica) or lacking engagement mechanisms entirely.

4. **Cross-Metric Correlation**: Limited capability to identify relationships between different tracked dimensions (e.g., sleep quality vs. productivity).

5. **Customizable Tracking**: Rigid tracking parameters that don't adapt to individual user needs.

6. **Privacy-Focused Design**: Data stored on third-party servers with limited user control.

7. **Open Architecture**: Closed ecosystems preventing data portability and integration.

LifeLog360 addresses these gaps through its integrated multi-module design, local-first SQLite database, balanced gamification approach, and cross-platform React Native implementation.

---

# Chapter III – Methodology / System Design

---

## 3.1 Overall System Architecture

LifeLog360 is architected as a multi-tier system with clear separation between presentation, business logic, and data layers. The architecture follows modern mobile development best practices with a local-first approach for offline capability.

**Architecture Components:**

1. **Mobile Application (Frontend)**: React Native/Expo application with Redux state management
2. **Backend API**: Python FastAPI server providing RESTful endpoints
3. **Local Database**: SQLite for offline-first data persistence
4. **Cloud Database** (Optional): Supabase/PostgreSQL for synchronization
5. **State Management**: Redux Toolkit for predictable state container

### System Architecture Diagram

**🔧 DIAGRAM CODE - PlantUML (Use: https://www.plantuml.com/plantuml/uml)**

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

## 3.2 Design Approach

LifeLog360 follows several key design principles:

### 3.2.1 Local-First Architecture
Data is stored locally in SQLite, ensuring the app works without internet connectivity. Synchronization with cloud services occurs when connectivity is available.

### 3.2.2 Component-Based Design
The frontend utilizes React Native's component architecture, promoting reusability and maintainability. Components are organized by feature modules.

### 3.2.3 Domain-Driven Design
Each tracking domain (habits, mood, sleep, etc.) is encapsulated as an independent module with its own screens, components, and data logic.

### 3.2.4 Responsive and Adaptive UI
The interface adapts to different screen sizes and supports both dark and light themes through the ThemePreferenceProvider context.

### 3.2.5 Security by Design
Authentication uses JWT tokens with secure password hashing (PBKDF2-HMAC-SHA256). All API endpoints validate user authorization.

## 3.3 Algorithms Used

### 3.3.1 Streak Calculation Algorithm

The streak algorithm tracks consecutive days of habit completion, accounting for scheduled frequency.

**Mathematical Formulation:**

Let $H = \{h_1, h_2, ..., h_n\}$ be the set of habits, and $L_{h,d}$ represent the completion log for habit $h$ on date $d$.

Current Streak:
$$S_{current}(h) = \sum_{i=0}^{k} \mathbb{1}[L_{h,d-i} = completed] \text{ where } L_{h,d-k-1} \neq completed$$

Best Streak:
$$S_{best}(h) = \max_{i} \{S_{current}(h, d_i)\} \text{ for all } d_i \in D$$

### 3.3.2 Frequency Scheduling Algorithm

Determines if a habit is scheduled for a specific date based on its frequency configuration.

```typescript
function isHabitScheduledOnDate(frequency: HabitFrequency, date: Date): boolean {
  if (frequency.type === 'everyday') return true;
  if (frequency.type === 'specific_days') {
    const dayOfWeek = date.getDay(); // 0-6
    return frequency.days.includes(dayOfWeek);
  }
  return false;
}
```

### 3.3.3 Circular Progress Calculation

Calculates daily completion percentage for visual feedback.

$$P_{day} = \begin{cases} 0 & \text{if } S_{scheduled} = 0 \\ \frac{C_{completed}}{S_{scheduled}} \times 100 & \text{otherwise} \end{cases}$$

Where $C_{completed}$ is completed habits count and $S_{scheduled}$ is scheduled habits count for that day.

### 3.3.4 Gamification XP Algorithm

Experience points are awarded based on habit completion with streak multipliers.

$$XP_{earned} = XP_{base} \times (1 + 0.1 \times \min(S_{current}, 10))$$

Where $XP_{base} = 10$ and streak bonus caps at 10 days (2x multiplier maximum).

## 3.4 Data Flow Diagrams

### Level 0 DFD (Context Diagram)

**🔧 DIAGRAM CODE - PlantUML (Use: https://www.plantuml.com/plantuml/uml)**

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

### Level 1 DFD

**🔧 DIAGRAM CODE - PlantUML (Use: https://www.plantuml.com/plantuml/uml)**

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

## 3.5 Database Design

### Entity-Relationship Diagram

**🔧 DIAGRAM CODE - PlantUML (Use: https://www.plantuml.com/plantuml/uml)**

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

### Table Descriptions

| Table | Description | Key Fields |
|-------|-------------|------------|
| app_users | User accounts and authentication | id, email, password_hash |
| habits | Habit definitions and configurations | title, frequency_type, frequency_days |
| habit_logs | Daily habit completion records | habit_id, date, status |
| daily_notes | Journal entries with rich content | title, content, mood_emoji, tags |
| mood_logs | Mood tracking entries | mood, emoji, note |
| sleep_logs | Sleep duration and quality | hours, quality |
| water_logs | Water intake records | amount, drink_type |
| financial_logs | Income and expense entries | transaction_type, amount, category |
| steps_logs | Daily step counts | total_steps, goal_steps |
| user_gamification | XP, levels, and streaks | total_xp, current_streak |

## 3.6 UML Diagrams

### Use Case Diagram

**🔧 DIAGRAM CODE - PlantUML (Use: https://www.plantuml.com/plantuml/uml)**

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

### Class Diagram

**🔧 DIAGRAM CODE - PlantUML (Use: https://www.plantuml.com/plantuml/uml)**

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

### Sequence Diagram - Habit Completion Flow

**🔧 DIAGRAM CODE - PlantUML (Use: https://www.plantuml.com/plantuml/uml)**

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

### Sequence Diagram - User Authentication

**🔧 DIAGRAM CODE - PlantUML (Use: https://www.plantuml.com/plantuml/uml)**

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

### Activity Diagram - Daily Log Creation

**🔧 DIAGRAM CODE - PlantUML (Use: https://www.plantuml.com/plantuml/uml)**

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

### Component Diagram

**🔧 DIAGRAM CODE - PlantUML (Use: https://www.plantuml.com/plantuml/uml)**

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

## 3.7 Technology Justification

### Frontend Technologies

| Technology | Justification |
|------------|---------------|
| **React Native** | Cross-platform development with native performance; single codebase for iOS and Android |
| **Expo** | Simplified build process, OTA updates, managed workflow reducing native dependencies |
| **TypeScript** | Static typing for improved code quality, better IDE support, and reduced runtime errors |
| **Redux Toolkit** | Predictable state management with simplified boilerplate; excellent DevTools |
| **Expo Router** | File-based routing similar to Next.js; type-safe navigation |
| **React Native Reanimated** | High-performance animations running on UI thread |
| **Lucide React Native** | Consistent, customizable icon library |

### Backend Technologies

| Technology | Justification |
|------------|---------------|
| **Python 3.10+** | Rich ecosystem for data processing; clear, readable syntax |
| **FastAPI** | High performance async framework; automatic OpenAPI documentation; Pydantic validation |
| **SQLite** | Serverless, zero-configuration database; perfect for local-first architecture |
| **Pydantic** | Data validation and settings management using Python type annotations |
| **PBKDF2-HMAC-SHA256** | Industry-standard password hashing with configurable iterations |

### Supporting Technologies

| Technology | Justification |
|------------|---------------|
| **AsyncStorage** | Persistent, unencrypted key-value storage for React Native |
| **date-fns** | Modern, modular date utility library with tree-shaking support |
| **Expo Haptics** | Native haptic feedback for enhanced UX |
| **Expo Notifications** | Cross-platform push notification handling |
| **Expo Sensors** | Access to device accelerometer for step counting |

---

# Chapter IV – Conclusion & Work Schedule

---

## 4.1 Conclusion

LifeLog360 Phase 1 represents a significant milestone in developing a comprehensive, multi-dimensional life-tracking mobile application. Through the integration of modern technologies—React Native/Expo for cross-platform mobile development, FastAPI for robust backend services, and SQLite for local-first data persistence—the platform addresses critical gaps in existing life-tracking solutions.

The key achievements of Phase 1 include:

1. **Unified Tracking Platform**: Successfully integrated multiple tracking modules (daily notes, habits, mood, sleep, water, steps, finances) into a single cohesive application.

2. **Modern Architecture**: Implemented a scalable, maintainable architecture with clear separation of concerns using component-based frontend design and RESTful API backend.

3. **Local-First Approach**: Ensured offline functionality through SQLite database, enabling users to track their activities regardless of connectivity.

4. **Engaging User Experience**: Developed an intuitive interface with dark/light theme support, gamification elements (streaks, XP), and visual progress indicators.

5. **Secure Authentication**: Implemented robust user authentication with JWT tokens and secure password hashing.

6. **Cross-Platform Support**: Achieved code reuse across iOS and Android platforms through React Native/Expo.

The system successfully demonstrates the feasibility of a comprehensive life-tracking application that promotes consistent user engagement while respecting privacy through local data storage.

## 4.2 Expected Outcomes

Upon completion of Phase 2 and final deployment, the following outcomes are anticipated:

1. **Fully Functional Application**: Complete mobile application available on both iOS (App Store) and Android (Play Store).

2. **Advanced Analytics**: AI-powered insights correlating different tracking dimensions to provide personalized recommendations.

3. **Cloud Synchronization**: Optional cloud backup and cross-device synchronization via Supabase.

4. **Premium Features**: Subscription tier with advanced features including unlimited storage, custom themes, and detailed reports.

5. **User Community**: Active user base benefiting from improved life management and habit formation.

6. **Academic Contribution**: Published research on integrated life-tracking systems and user engagement patterns.

7. **Open Source Components**: Release of reusable components and modules for the developer community.

## 4.3 Work Schedule and Plan for Phase II

| Week(s) | Task Description |
|---------|------------------|
| 1-2 | Implement AI-powered insights and correlation analysis |
| 3-4 | Develop cloud synchronization with Supabase integration |
| 5-6 | Implement advanced gamification (achievements, badges, leaderboards) |
| 7-8 | Build premium features and subscription management |
| 9-10 | Develop widget support for iOS and Android home screens |
| 11-12 | Implement data export/import functionality |
| 13-14 | Performance optimization and offline sync improvements |
| 15-16 | User testing, bug fixes, and App Store preparation |

### Expected Deliverables for Phase II:
- AI-powered analytics dashboard with cross-metric insights
- Cloud synchronization and backup system
- Achievement and badge system for enhanced gamification
- Premium subscription tier implementation
- Home screen widgets for quick tracking
- Data export capabilities (PDF, CSV)
- Optimized performance for large datasets
- App Store and Play Store release builds

## 4.4 Gantt Chart

**🔧 DIAGRAM CODE - Mermaid (Use: https://mermaid.live)**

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

# APPENDICES

---

## Appendix A – Dataset Description

LifeLog360 utilizes a local SQLite database with the following primary tables:

### Core Tables Schema

**app_users:**
- id (TEXT, PK) - Unique user identifier
- full_name (TEXT) - User's display name
- email (TEXT, UNIQUE) - User's email address
- password_hash (TEXT) - Securely hashed password
- created_at (TEXT) - Account creation timestamp

**habits:**
- id (UUID, PK) - Unique habit identifier
- user_id (UUID, FK) - Reference to user
- title (TEXT) - Habit name
- frequency_type (TEXT) - 'everyday' or 'specific_days'
- frequency_days (INT[]) - Array of weekday numbers
- reminder_time (TIME) - Optional notification time

**habit_logs:**
- id (UUID, PK) - Log entry identifier
- habit_id (UUID, FK) - Reference to habit
- date (DATE) - Completion date
- status (TEXT) - 'completed', 'skipped', or 'frozen'

**daily_notes:**
- id (TEXT, PK) - Note identifier
- user_id (TEXT, FK) - Reference to user
- title (TEXT) - Note title
- content (TEXT) - Note body
- mood_emoji (TEXT) - Optional mood indicator
- tags (TEXT) - JSON array of tags
- images (TEXT) - JSON array of image URIs

## Appendix B – Hardware Requirements

### Minimum Requirements (Development):
- **CPU**: Intel Core i5 / AMD Ryzen 5 or equivalent
- **RAM**: 8 GB
- **Storage**: 20 GB free disk space
- **Display**: 1920x1080 resolution
- **OS**: Windows 10/11, macOS 12+, or Ubuntu 20.04+

### Recommended Requirements:
- **CPU**: Intel Core i7 / AMD Ryzen 7 or higher
- **RAM**: 16 GB or more
- **Storage**: SSD with 50 GB free space
- **Mobile Devices**: Android 8.0+ or iOS 13+ for testing

### Mobile Device Requirements:
- **Android**: Version 8.0 (API 26) or higher
- **iOS**: Version 13.0 or higher
- **RAM**: 3 GB minimum
- **Storage**: 100 MB for app installation

## Appendix C – Software Requirements

| Category | Technology | Version |
|----------|------------|---------|
| **Runtime** | Node.js | 18.x LTS |
| **Runtime** | Python | 3.10+ |
| **Framework** | Expo | 54.x |
| **Framework** | React Native | 0.81.x |
| **Framework** | FastAPI | 0.95+ |
| **Language** | TypeScript | 5.9.x |
| **State** | Redux Toolkit | 2.11.x |
| **Database** | SQLite | (bundled) |
| **Build** | EAS Build | Latest |
| **IDE** | VS Code | Latest |

### Key Dependencies:
- react-native-reanimated: Smooth animations
- expo-router: File-based navigation
- date-fns: Date manipulation
- lucide-react-native: Icon library
- pydantic: Data validation (Python)

## Appendix D – Sample API Endpoints

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/register` | Register new user account |
| POST | `/login` | Authenticate and receive JWT |
| GET | `/me` | Get current user profile |

### Daily Notes

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/daily-notes` | List user's daily notes |
| POST | `/daily-notes` | Create new note |
| PUT | `/daily-notes/{id}` | Update existing note |
| DELETE | `/daily-notes/{id}` | Delete note |

### Habits

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/habits` | List user's habits |
| POST | `/habits` | Create new habit |
| POST | `/habit-logs` | Log habit completion |
| GET | `/habits/{id}/analytics` | Get habit statistics |

### Health Logs

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/sleep-logs` | List sleep records |
| POST | `/sleep-logs` | Log sleep entry |
| GET | `/water-logs` | List water intake records |
| POST | `/water-logs` | Log water intake |
| GET | `/mood-logs` | List mood entries |
| POST | `/mood-logs` | Log mood entry |
| GET | `/steps-today` | Get today's step count |
| POST | `/steps-logs` | Update step count |

## Appendix E – Pseudocode for Core Algorithms

### Streak Calculation
```
function calculateStreak(habitId, logs):
    sortedLogs = sortByDateDescending(logs)
    streak = 0
    currentDate = today
    
    for each log in sortedLogs:
        if log.date == currentDate AND log.status == 'completed':
            streak += 1
            currentDate = previousDay(currentDate)
        else if isHabitScheduledOn(habitId, currentDate):
            break  // Streak broken
        else:
            currentDate = previousDay(currentDate)  // Skip unscheduled days
    
    return streak
```

### Frequency Engine
```
function isHabitScheduledOnDate(frequency, date):
    if frequency.type == 'everyday':
        return true
    
    if frequency.type == 'specific_days':
        dayOfWeek = getDayOfWeek(date)  // 0=Sunday, 6=Saturday
        return dayOfWeek in frequency.days
    
    return false
```

### Weekly Completion Percentage
```
function calculateWeeklyCompletion(habits, logs, weekStart):
    totalScheduled = 0
    totalCompleted = 0
    
    for day = 0 to 6:
        currentDate = addDays(weekStart, day)
        for each habit in habits:
            if isHabitScheduledOn(habit, currentDate):
                totalScheduled += 1
                if hasCompletionLog(habit.id, currentDate, logs):
                    totalCompleted += 1
    
    if totalScheduled == 0:
        return 0
    
    return round((totalCompleted / totalScheduled) * 100)
```

## Appendix F – Screenshots Explanation

The following screenshots should be captured from the running application:

### Screenshot Guide for Report

| Screenshot | Description | Location in App |
|------------|-------------|-----------------|
| **Login Page** | Shows authentication screen with email/password fields | `app/AuthScreen.tsx` |
| **Signup Page** | Registration form for new users | `app/signup.tsx` |
| **Dashboard** | Main daily logs overview with module cards | `app/(tabs)/daily-logs/index.tsx` |
| **Habit Tracker** | Habit list with circular progress indicators | `app/(tabs)/habit-tracker.tsx` → `screens/HabitScreen.tsx` |
| **Add Habit Modal** | Form for creating new habits | `components/AddHabitModal.tsx` |
| **Daily Notes** | List of journal entries | `app/(tabs)/daily-logs/daily-notes.tsx` |
| **Mood Tracker** | Mood selection interface | `app/(tabs)/daily-logs/mood-tracker.tsx` |
| **Sleep Tracker** | Sleep logging interface | `app/(tabs)/daily-logs/sleep-tracker.tsx` |
| **Water Intake** | Water tracking with circular progress | `app/(tabs)/daily-logs/water-intake.tsx` |
| **Steps Counter** | Step count display | `app/(tabs)/daily-logs/steps-count.tsx` |
| **Financial Logs** | Income/expense tracking | `app/(tabs)/daily-logs/financial-logs.tsx` |
| **Analytics** | Charts and statistics | `app/(tabs)/analytics.tsx` |
| **Profile** | User settings and theme toggle | `app/(tabs)/profile.tsx` |
| **Dark Mode** | Same screens in dark theme | Toggle in Profile → Dark Mode |

## Appendix G – Deployment Instructions

### Development Setup

1. **Clone Repository:**
```bash
git clone <repository-url>
cd main
```

2. **Install Frontend Dependencies:**
```bash
npm install
```

3. **Install Backend Dependencies:**
```bash
cd backend-api
pip install -r requirements.txt
cd ..
```

4. **Start Backend Server:**
```bash
cd backend-api
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

5. **Start Mobile App:**
```bash
npx expo start -c
```
Press `a` for Android emulator or `i` for iOS simulator.

### Production Build

1. **Configure EAS:**
```bash
eas build:configure
```

2. **Build for Android:**
```bash
eas build --platform android --profile production
```

3. **Build for iOS:**
```bash
eas build --platform ios --profile production
```

4. **Submit to Stores:**
```bash
eas submit --platform android
eas submit --platform ios
```

---

*End of LifeLog360 Phase 1 Report*
