# LifeLog360 - Clear Project Structure

## Frontend (Mobile)
- Existing Expo app stays in root folders (`app`, `components`, `assets`, etc.)
- Responsibility: UI screens, user inputs, navigation.

## Backend API (Python)
- Folder: `backend-api`
- Responsibility: receive data from app, validate, store to SQL database.

## SQL Layer
- Folder: `sql`
- Responsibility: table schemas, future migrations.

## Data Engineering Jobs
- Folder: `data-pipeline/jobs`
- Responsibility: daily/weekly/monthly transformations and analytics-ready outputs.

## Why this split helps
- Frontend and backend are separated clearly.
- You can learn Python + SQL deeply without touching UI every time.
- Mobile app remains available for user-facing experience.
