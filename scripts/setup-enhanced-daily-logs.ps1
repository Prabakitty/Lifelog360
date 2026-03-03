# Enhanced Daily Logs - Quick Setup (PowerShell)
# Run this script to set up everything automatically

Write-Host "🚀 Setting up Enhanced Daily Logs Module..." -ForegroundColor Cyan
Write-Host ""

# Step 1: Backup existing file
Write-Host "📦 Step 1: Backing up existing daily-notes.tsx..." -ForegroundColor Yellow
$existingFile = "app\(tabs)\daily-logs\daily-notes.tsx"
if (Test-Path $existingFile) {
    $timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
    Copy-Item $existingFile "app\(tabs)\daily-logs\daily-notes-backup-$timestamp.tsx"
    Write-Host "✅ Backup created" -ForegroundColor Green
} else {
    Write-Host "⚠️  No existing file found (this is okay for new setup)" -ForegroundColor Yellow
}
Write-Host ""

# Step 2: Move enhanced version to main location
Write-Host "📝 Step 2: Activating enhanced daily logs..." -ForegroundColor Yellow
$enhancedFile = "app\(tabs)\daily-logs\enhanced-daily-notes.tsx"
if (Test-Path $enhancedFile) {
    Copy-Item $enhancedFile "app\(tabs)\daily-logs\daily-notes.tsx" -Force
    Write-Host "✅ Enhanced version activated" -ForegroundColor Green
} else {
    Write-Host "❌ Error: enhanced-daily-notes.tsx not found!" -ForegroundColor Red
    exit 1
}
Write-Host ""

# Step 3: Database setup instructions
Write-Host "🗄️  Step 3: Database Migration" -ForegroundColor Yellow
Write-Host "Please run the following SQL in your Supabase SQL Editor:" -ForegroundColor White
Write-Host ""
Write-Host "File: sql\002_daily_logs_images.sql" -ForegroundColor Cyan
Write-Host ""
Write-Host "Steps:" -ForegroundColor White
Write-Host "1. Open Supabase Dashboard -> SQL Editor" -ForegroundColor Gray
Write-Host "2. Copy content from sql\002_daily_logs_images.sql" -ForegroundColor Gray
Write-Host "3. Paste and Run the migration" -ForegroundColor Gray
Write-Host ""
Read-Host "Press Enter after running the migration"
Write-Host ""

# Step 4: Install dependencies (optional)
Write-Host "📦 Step 4: Checking dependencies..." -ForegroundColor Yellow
Write-Host "Required packages should already be installed." -ForegroundColor Gray
Write-Host "If you face issues, run: npm install" -ForegroundColor Gray
Write-Host ""

# Step 5: Success message
Write-Host "✅ Setup Complete!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 Next Steps:" -ForegroundColor Cyan
Write-Host "1. Run: npx expo start" -ForegroundColor White
Write-Host "2. Test the enhanced daily logs module" -ForegroundColor White
Write-Host "3. Try adding images from camera and gallery" -ForegroundColor White
Write-Host "4. Check calendar and archive views" -ForegroundColor White
Write-Host ""
Write-Host "📚 For detailed documentation, see:" -ForegroundColor Cyan
Write-Host "   - docs\ENHANCED_DAILY_LOGS_SETUP.md" -ForegroundColor Gray
Write-Host "   - docs\TAMIL_SETUP_GUIDE.md" -ForegroundColor Gray
Write-Host ""
Write-Host "🎉 Happy Logging!" -ForegroundColor Magenta
Write-Host ""
Write-Host "To start the app now, run: npx expo start" -ForegroundColor Yellow
