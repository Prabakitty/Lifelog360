#!/bin/bash
# Enhanced Daily Logs - Quick Setup Script
# Run this script to set up everything automatically

echo "🚀 Setting up Enhanced Daily Logs Module..."
echo ""

# Step 1: Backup existing file
echo "📦 Step 1: Backing up existing daily-notes.tsx..."
if [ -f "app/(tabs)/daily-logs/daily-notes.tsx" ]; then
    cp "app/(tabs)/daily-logs/daily-notes.tsx" "app/(tabs)/daily-logs/daily-notes-backup-$(date +%Y%m%d-%H%M%S).tsx"
    echo "✅ Backup created"
else
    echo "⚠️  No existing file found (this is okay for new setup)"
fi
echo ""

# Step 2: Move enhanced version to main location
echo "📝 Step 2: Activating enhanced daily logs..."
if [ -f "app/(tabs)/daily-logs/enhanced-daily-notes.tsx" ]; then
    cp "app/(tabs)/daily-logs/enhanced-daily-notes.tsx" "app/(tabs)/daily-logs/daily-notes.tsx"
    echo "✅ Enhanced version activated"
else
    echo "❌ Error: enhanced-daily-notes.tsx not found!"
    exit 1
fi
echo ""

# Step 3: Database setup instructions
echo "🗄️  Step 3: Database Migration"
echo "Please run the following SQL in your Supabase SQL Editor:"
echo ""
echo "File: sql/002_daily_logs_images.sql"
echo ""
echo "OR run this command:"
echo "psql postgresql://postgres:YOUR_PASSWORD@db.wqwsnshzqtggiaxqtfor.supabase.co:5432/postgres < sql/002_daily_logs_images.sql"
echo ""
read -p "Press Enter after running the migration..."
echo ""

# Step 4: Re-prebuild (if needed)
echo "🔧 Step 4: Rebuilding app (this may take a moment)..."
echo "Run: npx expo prebuild --clean"
echo ""

# Step 5: Success message
echo "✅ Setup Complete!"
echo ""
echo "📋 Next Steps:"
echo "1. Run: npx expo start"
echo "2. Test the enhanced daily logs module"
echo "3. Try adding images from camera and gallery"
echo "4. Check calendar and archive views"
echo ""
echo "📚 For detailed documentation, see:"
echo "   - docs/ENHANCED_DAILY_LOGS_SETUP.md"
echo "   - docs/TAMIL_SETUP_GUIDE.md"
echo ""
echo "🎉 Happy Logging!"
