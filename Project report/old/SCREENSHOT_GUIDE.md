# LifeLog360 - Screenshot Guide for Project Report

This guide tells you exactly which screens to capture and from which page in your app.

---

## How to Take Screenshots

### On Android Emulator:
- Press `Ctrl + S` or click camera icon in emulator toolbar
- Screenshots saved to your desktop or emulator gallery

### On iOS Simulator:
- Press `Cmd + S` (Mac) or go to File → Save Screenshot

### On Physical Device:
- **Android**: Power + Volume Down
- **iOS**: Power + Volume Up (or Home + Power for older devices)

---

## Screenshots List (Add to Appendix F)

### Screenshot 1: Login Page
**Location:** `app/AuthScreen.tsx`

**How to get there:**
1. Start the app fresh (or logout first)
2. You'll see the login screen automatically
3. Shows: Email field, Password field, Login button, "Or connect with Google" option

**What to capture:**
- Full screen showing the login form
- The "LifeLog360 Premium" badge at top
- Daily motivational quote
- Login form with email/password fields

---

### Screenshot 2: Signup Page
**Location:** `app/signup.tsx`

**How to get there:**
1. From Login page, tap "Create an account" or "Sign up" button
2. Registration form appears

**What to capture:**
- Full name field
- Email field
- Password field
- Create account button

---

### Screenshot 3: Dashboard / Daily Logs Home
**Location:** `app/(tabs)/daily-logs/index.tsx`

**How to get there:**
1. Login to the app
2. First tab "Daily Logs" is the dashboard

**What to capture:**
- Top greeting with user name and date
- Module cards grid (Daily Logs, Reminders, Finance, etc.)
- Progress circles on each card
- Bottom navigation bar

---

### Screenshot 4: Habit Tracker Main
**Location:** `app/(tabs)/habit-tracker.tsx` → renders `screens/HabitScreen.tsx`

**How to get there:**
1. Tap "Habit Tracker" tab (checkmark icon) in bottom navigation

**What to capture:**
- Weekly progress ring at top
- Date selector row with circular progress indicators
- List of habits with checkboxes
- Color-coded habit icons
- "+" floating button for adding habits

---

### Screenshot 5: Add Habit Modal
**Location:** `components/AddHabitModal.tsx`

**How to get there:**
1. Go to Habit Tracker tab
2. Tap the "+" floating action button

**What to capture:**
- Habit title input field
- Description field
- Icon selector (fitness icons)
- Color picker
- Frequency selectors (Everyday / Specific days)
- Time picker for reminders
- Save button

---

### Screenshot 6: Daily Notes List
**Location:** `app/(tabs)/daily-logs/daily-notes.tsx`

**How to get there:**
1. From Dashboard, tap "Daily Logs" card
2. Or navigate: Daily Logs tab → Daily Notes section

**What to capture:**
- List of daily note entries
- Note cards with title and preview
- Mood emoji on each note
- Tags displayed on cards
- Search/filter options if visible

---

### Screenshot 7: Create/Edit Daily Note
**Location:** `app/(tabs)/daily-logs/daily-notes.tsx` (modal/form view)

**How to get there:**
1. Go to Daily Notes
2. Tap "+" or tap on a note to edit

**What to capture:**
- Title input field
- Content/body text area
- Mood emoji selector
- Tags input
- Image attachment option
- Save button

---

### Screenshot 8: Mood Tracker
**Location:** `app/(tabs)/daily-logs/mood-tracker.tsx`

**How to get there:**
1. From Dashboard, tap "Mood" card
2. Or: Daily Logs tab → Mood Tracker

**What to capture:**
- Emoji grid for mood selection
- Selected mood highlight
- Optional note field
- Mood history/calendar if visible
- Log entry button

---

### Screenshot 9: Sleep Tracker
**Location:** `app/(tabs)/daily-logs/sleep-tracker.tsx`

**How to get there:**
1. From Dashboard, tap "Sleep" card (moon icon)

**What to capture:**
- Hours input (slider or number)
- Quality selector (Poor/Okay/Good)
- Notes field
- Sleep history chart if visible
- Today's sleep summary

---

### Screenshot 10: Water Intake Tracker
**Location:** `app/(tabs)/daily-logs/water-intake.tsx`

**How to get there:**
1. From Dashboard, tap "Water" card (droplet icon)

**What to capture:**
- Circular progress showing daily goal
- Amount logged vs goal (e.g., "1.5L / 2.5L")
- Quick add buttons (+100ml, +250ml, etc.)
- Drink type selector (Water, Tea, Coffee, Juice)
- Daily log entries list

---

### Screenshot 11: Steps Counter
**Location:** `app/(tabs)/daily-logs/steps-count.tsx`

**How to get there:**
1. From Dashboard, tap "Steps" card (footprints icon)

**What to capture:**
- Today's step count (large number)
- Progress towards goal
- Distance walked
- Calories burned
- Manual entry option if visible

---

### Screenshot 12: Financial Logs
**Location:** `app/(tabs)/daily-logs/financial-logs.tsx`

**How to get there:**
1. From Dashboard, tap "Finance" card (wallet icon)

**What to capture:**
- Income/Expense toggle
- Amount input field
- Category selector
- Transaction list for today
- Summary (total income, total expenses)

---

### Screenshot 13: Analytics Dashboard
**Location:** `app/(tabs)/analytics.tsx`

**How to get there:**
1. Tap "Analytics" tab in bottom navigation (chart icon)

**What to capture:**
- Charts showing habit completion trends
- Weekly/monthly statistics
- Category breakdowns
- Any graphs or visualizations

---

### Screenshot 14: Profile / Settings
**Location:** `app/(tabs)/profile.tsx`

**How to get there:**
1. Tap "Profile" tab in bottom navigation (user icon)

**What to capture:**
- User avatar and name
- Email displayed
- Dark Mode toggle switch
- Other settings options
- Logout button

---

### Screenshot 15: Dark Mode (Same screens in dark theme)
**How to get there:**
1. Go to Profile tab
2. Enable "Dark Mode" toggle
3. Go back to each major screen

**What to capture (in dark mode):**
- Dashboard in dark mode
- Habit Tracker in dark mode
- Profile screen showing toggle ON

---

### Screenshot 16: Chatbot (if available)
**Location:** `app/(tabs)/chatbot.tsx`

**How to get there:**
1. Tap "Chatbot" tab if visible in navigation

**What to capture:**
- Chat interface
- Message bubbles
- Input field

---

### Screenshot 17: Reminders
**Location:** `app/(tabs)/daily-logs/reminders.tsx` or `app/(tabs)/reminders.tsx`

**How to get there:**
1. From Dashboard, tap "Reminders" card
2. Or go to Reminders tab

**What to capture:**
- List of reminders
- Add reminder option
- Time/date pickers
- Pending vs completed

---

## Summary Table - Quick Reference

| # | Screenshot | File Location | How to Navigate |
|---|------------|---------------|-----------------|
| 1 | Login Page | `app/AuthScreen.tsx` | Start app (logged out) |
| 2 | Signup Page | `app/signup.tsx` | Login → "Create account" |
| 3 | Dashboard | `app/(tabs)/daily-logs/index.tsx` | First tab after login |
| 4 | Habit Tracker | `screens/HabitScreen.tsx` | Tab: Habit Tracker |
| 5 | Add Habit | `components/AddHabitModal.tsx` | Habit Tracker → "+" |
| 6 | Daily Notes | `app/(tabs)/daily-logs/daily-notes.tsx` | Dashboard → Daily Logs |
| 7 | Create Note | `app/(tabs)/daily-logs/daily-notes.tsx` | Daily Notes → "+" |
| 8 | Mood Tracker | `app/(tabs)/daily-logs/mood-tracker.tsx` | Dashboard → Mood |
| 9 | Sleep Tracker | `app/(tabs)/daily-logs/sleep-tracker.tsx` | Dashboard → Sleep |
| 10 | Water Intake | `app/(tabs)/daily-logs/water-intake.tsx` | Dashboard → Water |
| 11 | Steps Counter | `app/(tabs)/daily-logs/steps-count.tsx` | Dashboard → Steps |
| 12 | Financial Logs | `app/(tabs)/daily-logs/financial-logs.tsx` | Dashboard → Finance |
| 13 | Analytics | `app/(tabs)/analytics.tsx` | Tab: Analytics |
| 14 | Profile | `app/(tabs)/profile.tsx` | Tab: Profile |
| 15 | Dark Mode | All screens | Profile → Dark Mode ON |
| 16 | Chatbot | `app/(tabs)/chatbot.tsx` | Tab: Chatbot |
| 17 | Reminders | `app/(tabs)/daily-logs/reminders.tsx` | Dashboard → Reminders |

---

## Tips for Good Screenshots

1. **Fill in sample data** - Add some habits, notes, logs before taking screenshots
2. **Use realistic names** - "Morning Exercise", "Read 30 mins", etc.
3. **Show variety** - Different moods, varying completion percentages
4. **Clean phone status bar** - Full battery, good signal, clean time
5. **Consistent size** - Use same emulator/device for all screenshots
6. **Crop if needed** - Remove emulator borders for cleaner look

---

## Recommended Order for Report

In Appendix F of your report, arrange screenshots in this order:

1. Login Page → Signup Page (Authentication flow)
2. Dashboard (Main overview)
3. Habit Tracker → Add Habit Modal (Habits feature)
4. Daily Notes → Create Note (Journaling feature)
5. Mood Tracker → Sleep Tracker → Water Intake → Steps (Health tracking)
6. Financial Logs (Finance feature)
7. Analytics (Insights)
8. Profile with Dark Mode comparison (Settings)

---

*Take screenshots while app is running with `npx expo start`, connected to emulator or device.*
