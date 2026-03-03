# 🧪 Enhanced Daily Logs - Testing Checklist

## Pre-Testing Setup

### ✅ Prerequisites
- [ ] Database migration completed (`sql/002_daily_logs_images.sql`)
- [ ] Backend server running (`npm run backend`)
- [ ] Expo app running (`npx expo start`)
- [ ] Test device/emulator connected
- [ ] Camera permissions enabled in device settings
- [ ] Gallery/Photos access enabled in device settings

---

## 🎯 Feature Testing

### 1. Basic CRUD Operations
#### Create Log (Text Only)
- [ ] Tap "+ Add" button
- [ ] Modal opens correctly
- [ ] Enter title: "Test Log"
- [ ] Enter content: "This is a test entry"
- [ ] Tap "Save"
- [ ] Success message appears
- [ ] Modal closes
- [ ] New log appears in list
- [ ] Date is correct
- [ ] Title and content display correctly

#### Edit Log
- [ ] Tap "Edit" on existing log
- [ ] Modal opens with current data
- [ ] Change title to "Updated Test Log"
- [ ] Change content
- [ ] Tap "Save"
- [ ] Success message appears
- [ ] Changes reflected in list

#### Delete Log
- [ ] Tap "Delete" on a log
- [ ] Confirmation alert appears
- [ ] Tap "Delete" in alert
- [ ] Success message appears
- [ ] Log removed from list

---

### 2. Image Upload (Premium Feature)

#### Camera Capture
- [ ] Open add/edit modal
- [ ] Tap "📷 Camera" button
- [ ] Camera permission requested (first time)
- [ ] Camera opens
- [ ] Capture photo
- [ ] Photo preview appears
- [ ] Accept/Confirm photo
- [ ] Loading overlay shows "Processing..."
- [ ] Compressed thumbnail appears in modal
- [ ] Image size reduced (check in logs)
- [ ] Can capture up to 5 images
- [ ] Error message at 6th attempt

#### Gallery Selection
- [ ] Open add/edit modal
- [ ] Tap "🖼️ Gallery" button
- [ ] Gallery permission requested (first time)
- [ ] Gallery opens
- [ ] Select 1 image
- [ ] Image appears in modal
- [ ] Select multiple images (up to 5 total)
- [ ] All images show as thumbnails
- [ ] Can remove individual images with X button
- [ ] Remaining count updates correctly

#### Image Display
- [ ] Save log with images
- [ ] Thumbnails appear in list card (3 visible)
- [ ] Horizontal scroll shows more if > 3
- [ ] Images maintain aspect ratio
- [ ] No distortion or pixelation

---

### 3. Mood Emoji Picker

#### Mood Selection
- [ ] Open add/edit modal
- [ ] See "How are you feeling?" section
- [ ] 10 emoji options visible
- [ ] Tap an emoji (e.g., 😊)
- [ ] Emoji button highlights with border
- [ ] Tap another emoji
- [ ] Previous selection clears
- [ ] New emoji selected

#### Mood Display
- [ ] Save log with mood
- [ ] Mood emoji appears in card (top-right)
- [ ] Emoji size is readable (24px)
- [ ] Emoji shows in calendar view
- [ ] Emoji shows in archive cards

---

### 4. Tag System

#### Tag Selection
- [ ] Open add/edit modal
- [ ] See "Tags" section
- [ ] 6 preset tags visible: Work, Personal, Health, Finance, Goals, Travel
- [ ] Tap "Work" tag
- [ ] Tag highlights with accent color
- [ ] Tap "Personal" tag
- [ ] Both tags selected (multi-select)
- [ ] Tap "Work" again
- [ ] Work tag deselected
- [ ] Personal remains selected

#### Tag Display
- [ ] Save log with tags
- [ ] Tag chips appear below content
- [ ] Tags are readable
- [ ] Multiple tags wrap correctly
- [ ] Tag colors match theme

---

### 5. View Modes

#### List View (Default)
- [ ] App opens to list view
- [ ] Cards display in chronological order
- [ ] Most recent at top
- [ ] Each card shows:
  - [ ] Date
  - [ ] Title
  - [ ] Content (first 3 lines)
  - [ ] Image thumbnails (if any)
  - [ ] Tags (if any)
  - [ ] Mood emoji (if any)
  - [ ] Premium badge (if images)
  - [ ] Edit button
  - [ ] Delete button
- [ ] Smooth scrolling
- [ ] No lag or jank

#### Gallery View
- [ ] Tap gallery icon (grid) in header
- [ ] View switches to 3-column grid
- [ ] Only logs with images show
- [ ] Each item shows first image
- [ ] Date overlay on bottom
- [ ] Tap an item
- [ ] Edit modal opens
- [ ] Switch back to list view
- [ ] Previous scroll position maintained

#### Calendar View
- [ ] Open calendar component (separate screen/modal)
- [ ] Monthly grid displayed
- [ ] Current month shown
- [ ] Days with logs have dots
- [ ] Today highlighted
- [ ] Mood emojis show on log days
- [ ] Tap previous month arrow
- [ ] Month changes correctly
- [ ] Tap next month arrow
- [ ] Month changes correctly
- [ ] Tap a day with logs
- [ ] Modal slides up
- [ ] All logs for that day visible
- [ ] Tap a log in modal
- [ ] Opens edit modal
- [ ] Close day modal
- [ ] Returns to calendar

#### Archive View
- [ ] Switch to archive mode
- [ ] Logs grouped by month header
- [ ] "February 2026", "January 2026", etc.
- [ ] Story-style cards in rows
- [ ] Image logs show image with overlay
- [ ] Text logs show content preview
- [ ] Chronological order (newest first)
- [ ] Tap any card
- [ ] Opens edit modal
- [ ] Smooth scrolling

---

### 6. Search & Filters

#### Time Filters
- [ ] See filter chips: All, Day, Week, Month, Year
- [ ] "All" selected by default
- [ ] Tap "Day"
- [ ] Only today's logs show
- [ ] Tap "Week"
- [ ] Last 7 days logs show
- [ ] Tap "Month"
- [ ] Last 30 days logs show
- [ ] Tap "Year"
- [ ] Last 365 days logs show
- [ ] Tap "All"
- [ ] All logs return

#### Text Search
- [ ] Focus on search bar
- [ ] Type "test"
- [ ] Results filter in real-time
- [ ] Only matching logs show
- [ ] Search checks:
  - [ ] Title
  - [ ] Content
  - [ ] Tags
- [ ] Clear search
- [ ] All logs return
- [ ] Type "work" (matching a tag)
- [ ] Only logs with Work tag show

---

### 7. Storage Monitoring (Premium)

#### Storage Indicator
- [ ] Premium user logged in
- [ ] Storage bar visible below search
- [ ] Shows: "Storage: XXmb / 500MB"
- [ ] Shows percentage used
- [ ] Upload images
- [ ] Storage usage increases
- [ ] Accurate calculation

---

### 8. Premium Features

#### Free User Experience
- [ ] Set `isPremiumUser = false` in code
- [ ] Open add/edit modal
- [ ] Tap "Camera" or "Gallery"
- [ ] Alert shows: "Premium Feature"
- [ ] Message: "Image upload available for Premium users only"
- [ ] Buttons disabled
- [ ] Can still use text, mood, tags

#### Premium User Experience
- [ ] Set `isPremiumUser = true`
- [ ] Image upload buttons enabled
- [ ] Can upload images
- [ ] Premium badge shows on image logs
- [ ] Storage indicator visible

---

### 9. UI/UX Testing

#### Dark Mode
- [ ] Enable dark mode
- [ ] All text readable
- [ ] Proper contrast
- [ ] Cards visible
- [ ] Icons clear
- [ ] No white flashes

#### Light Mode
- [ ] Enable light mode
- [ ] All text readable
- [ ] Proper contrast
- [ ] Cards visible
- [ ] Colors pleasant

#### Responsive Design
- [ ] Test on small phone (< 5")
- [ ] Content fits
- [ ] No cutoff text
- [ ] Buttons touchable
- [ ] Test on large phone (> 6")
- [ ] Uses space well
- [ ] Not too stretched

#### Animations
- [ ] Modal opens smoothly
- [ ] Modal closes smoothly
- [ ] View mode switches smoothly
- [ ] Loading overlay appears
- [ ] No janky transitions

#### Touch Targets
- [ ] All buttons easily tappable
- [ ] No accidental taps
- [ ] Proper spacing
- [ ] Comfortable thumb reach

---

### 10. Error Handling

#### Network Errors
- [ ] Turn off backend server
- [ ] Try to load logs
- [ ] Error alert appears
- [ ] Message: "Connection error"
- [ ] Try to save log
- [ ] Error alert appears
- [ ] Log not lost (stays in form)

#### Validation Errors
- [ ] Open add modal
- [ ] Leave title empty
- [ ] Leave content empty
- [ ] Tap "Save"
- [ ] Error alert: "Please fill in title and content"
- [ ] Modal stays open
- [ ] Data preserved

#### Permission Errors
- [ ] Deny camera permission
- [ ] Tap Camera button
- [ ] Alert: "Permission Required"
- [ ] Clear message about what's needed
- [ ] Deny gallery permission
- [ ] Tap Gallery button
- [ ] Alert: "Permission Required"

---

### 11. Performance Testing

#### Load Time
- [ ] Close and reopen app
- [ ] Logs load in < 1 second (with < 100 logs)
- [ ] Loading indicator shows
- [ ] Smooth transition

#### Image Compression
- [ ] Select a large image (> 3MB)
- [ ] Processing overlay appears
- [ ] Compression completes in < 3 seconds
- [ ] Result is < 200KB
- [ ] Quality still good

#### Scroll Performance
- [ ] Create 50+ logs
- [ ] Scroll list view
- [ ] Smooth 60fps
- [ ] No stuttering
- [ ] Images load progressively

#### Memory Usage
- [ ] Monitor app memory
- [ ] Upload 5 images
- [ ] Memory usage reasonable
- [ ] No memory leaks
- [ ] App doesn't crash

---

### 12. Data Persistence

#### Local State
- [ ] Create a log
- [ ] Navigate away (different tab)
- [ ] Return to daily logs
- [ ] Log still visible
- [ ] No data loss

#### Server Sync
- [ ] Create a log
- [ ] Close app completely
- [ ] Reopen app
- [ ] Log still present
- [ ] Edit the log
- [ ] Close and reopen
- [ ] Changes persisted

#### Concurrent Edits
- [ ] Open same account on 2 devices
- [ ] Create log on device 1
- [ ] Refresh on device 2
- [ ] Log appears
- [ ] Edit on device 2
- [ ] Refresh on device 1
- [ ] Changes appear

---

## 🐛 Bug Tracking

### Found Issues
| #  | Issue | Severity | Status |
|----|-------|----------|--------|
| 1  | [Description] | Low/Med/High | Open/Fixed |
| 2  | [Description] | Low/Med/High | Open/Fixed |

### Common Issues & Solutions

#### Issue: "Images not showing"
**Solution**: 
1. Check image URIs in console
2. Verify compression completed
3. Check image format support
4. Clear app cache

#### Issue: "Camera/Gallery not opening"
**Solution**:
1. Check app permissions in device settings
2. Verify app.json has correct config
3. Run `npx expo prebuild --clean`
4. Test on real device (not simulator)

#### Issue: "Storage not updating"
**Solution**:
1. Check backend logs
2. Verify user_id matches
3. Check database migration ran
4. Refresh storage calculation

#### Issue: "Slow image upload"
**Solution**:
1. Image might be very large
2. Compression taking time (normal)
3. Network slow
4. Check compression settings

---

## ✅ Final Acceptance Criteria

### Must Pass
- [ ] All CRUD operations work
- [ ] Images upload and compress
- [ ] All 4 view modes work
- [ ] Search and filters work
- [ ] No crashes or freezes
- [ ] Backend integration works
- [ ] Premium gating works
- [ ] Dark/Light modes work

### Nice to Have
- [ ] < 1s load time
- [ ] Smooth animations
- [ ] Helpful error messages
- [ ] Good image quality after compression

---

## 📊 Test Results Template

```markdown
## Test Session
Date: [Date]
Tester: [Name]
Device: [Model/OS]
App Version: 1.0.0

### Summary
- Total Tests: X
- Passed: Y
- Failed: Z
- Blocked: W

### Critical Issues
1. [Issue description]
2. [Issue description]

### Notes
[Any additional observations]

### Sign-off
[ ] Ready for production
[ ] Needs fixes
[ ] Needs more testing
```

---

## 🎯 Quick Smoke Test (5 Minutes)

For quick validation:

1. [ ] Open app → Daily logs loads
2. [ ] Tap Add → Modal opens
3. [ ] Create text log → Saves successfully
4. [ ] Upload 1 image → Compresses and saves
5. [ ] Add mood + tags → Displays correctly
6. [ ] Switch to gallery view → Works
7. [ ] Search for log → Finds it
8. [ ] Edit log → Updates
9. [ ] Delete log → Removes

If all pass → ✅ Basic functionality confirmed

---

## 📝 Testing Notes

### Best Practices
1. Test on real device, not just simulator
2. Test with poor network conditions
3. Test with large datasets (100+ logs)
4. Test with low storage on device
5. Test with different image formats (JPG, PNG, HEIC)
6. Test landscape and portrait orientations
7. Test with VoiceOver/TalkBack (accessibility)

### Test Data Recommendations
- Create logs with:
  - Only text
  - Text + 1 image
  - Text + 5 images
  - Text + mood
  - Text + tags
  - All features combined
  - Very long title/content
  - Special characters
  - Emojis in content

---

**Happy Testing! 🧪✨**

*Found a bug? Document it, fix it, test it again!*
