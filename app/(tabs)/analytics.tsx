/**
 * LifeLog360 Premium Analytics Dashboard
 * 
 * A gamified, colorful dashboard with data engineering concepts.
 * Features:
 * - Life Score (0-100) hero ring
 * - 6 KPI cards with sparklines
 * - Health trend charts
 * - Mood distribution
 * - Habit performance by category
 * - Finance summary
 * - Journal insights
 * - Auto-generated life insights
 * 
 * DATA ENGINEERING CONCEPTS IMPLEMENTED:
 * 1. ETL Pipeline: Extract from SQLite -> Transform (aggregate, derive) -> Load to UI
 * 2. Composite Scoring: Weighted average of normalized metrics
 * 3. Time Window Comparison: Current vs previous period for deltas
 * 4. Feature Engineering: Derived metrics like "consistency score"
 * 5. Deterministic Insights: Rule-based insight generation
 */

import { LinearGradient } from 'expo-linear-gradient';
import { Cloud, CloudOff, RefreshCw, TrendingUp } from 'lucide-react-native';
import React from 'react';
import {
    ActivityIndicator,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import Animated, {
    FadeIn,
    FadeInDown,
} from 'react-native-reanimated';

import {
    FinanceSummaryCard,
    HabitBars,
    InsightCard,
    JournalCard,
    KPICard,
    LifeScoreRing,
    MoodChips,
    SectionHeader,
    TrendChart,
} from '@/components/analytics/AnalyticsComponents';
import { useHybridAuth } from '@/src/hooks/useHybridAuth';
import {
    buildAnalyticsDashboard,
    type AnalyticsDashboard,
} from '@/src/services/analyticsEngine';

const RANGE_OPTIONS = [7, 30, 90] as const;

// ========================================
// MAIN SCREEN COMPONENT
// ========================================

export default function AnalyticsScreen() {
  const { user, isOffline } = useHybridAuth();
  const userId = user?.id;
  
  const [rangeDays, setRangeDays] = React.useState<(typeof RANGE_OPTIONS)[number]>(7);
  const [dashboard, setDashboard] = React.useState<AnalyticsDashboard | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [error, setError] = React.useState('');
  
  const networkOnline = !isOffline;
  
  // ========================================
  // DATA LOADING (ETL Pipeline)
  // ========================================
  
  const loadDashboard = React.useCallback(
    async (options?: { silent?: boolean }) => {
      if (!userId) {
        setDashboard(null);
        setIsLoading(false);
        return;
      }
      
      if (!options?.silent) {
        setIsLoading(true);
      }
      
      setError('');
      
      try {
        /**
         * DATA ENGINEERING: ETL Pipeline
         * - EXTRACT: Queries SQLite tables for raw data
         * - TRANSFORM: Aggregates, computes derived metrics, generates insights
         * - LOAD: Returns dashboard object for UI rendering
         */
        const data = await buildAnalyticsDashboard(userId, rangeDays);
        setDashboard(data);
      } catch (loadError) {
        const message = loadError instanceof Error 
          ? loadError.message 
          : 'Could not load analytics';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    },
    [userId, rangeDays]
  );
  
  React.useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);
  
  const onRefresh = React.useCallback(async () => {
    setIsRefreshing(true);
    try {
      await loadDashboard({ silent: true });
    } finally {
      setIsRefreshing(false);
    }
  }, [loadDashboard]);
  
  // ========================================
  // RENDER
  // ========================================
  
  return (
    <LinearGradient 
      colors={['#060B14', '#0A1628', '#0B1424']} 
      style={styles.screen}
    >
      {/* Background Glows */}
      <View pointerEvents="none" style={styles.backgroundOrbs}>
        <View style={styles.orbPrimary} />
        <View style={styles.orbSecondary} />
        <View style={styles.orbTertiary} />
      </View>
      
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void onRefresh()}
            tintColor="#7DEAFF"
          />
        }
      >
        {/* Header */}
        <Animated.View entering={FadeInDown.duration(400)} style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.brandBadge}>
              <TrendingUp size={14} color="#7DEAFF" />
              <Text style={styles.brandText}>LIFELOG360 INTELLIGENCE</Text>
            </View>
            <View style={[
              styles.syncBadge,
              networkOnline ? styles.syncOnline : styles.syncOffline
            ]}>
              {networkOnline ? (
                <>
                  <Cloud size={11} color="#34D399" />
                  <Text style={styles.syncTextOnline}>Synced</Text>
                </>
              ) : (
                <>
                  <CloudOff size={11} color="#FBBF24" />
                  <Text style={styles.syncTextOffline}>Offline</Text>
                </>
              )}
            </View>
          </View>
          <Text style={styles.title}>Life Analytics</Text>
          <Text style={styles.subtitle}>
            Your growth journey in one place
          </Text>
        </Animated.View>
        
        {/* Date Range Selector */}
        <Animated.View entering={FadeIn.delay(100)} style={styles.rangeRow}>
          {RANGE_OPTIONS.map((days) => {
            const isActive = rangeDays === days;
            return (
              <TouchableOpacity
                key={days}
                onPress={() => setRangeDays(days)}
                style={[
                  styles.rangeChip,
                  isActive ? styles.rangeActive : styles.rangeInactive
                ]}
              >
                <Text style={[
                  styles.rangeText,
                  isActive ? styles.rangeTextActive : styles.rangeTextInactive
                ]}>
                  {days}D
                </Text>
              </TouchableOpacity>
            );
          })}
        </Animated.View>
        
        {/* Loading State */}
        {isLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#7DEAFF" />
            <Text style={styles.loadingTitle}>Analyzing Your Data</Text>
            <Text style={styles.loadingSubtitle}>
              Building insights from local SQLite...
            </Text>
            {/* Skeleton */}
            <View style={styles.skeletonRow}>
              <View style={styles.skeletonCard} />
              <View style={styles.skeletonCard} />
            </View>
          </View>
        )}
        
        {/* Error State */}
        {!isLoading && error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorEmoji}>⚠️</Text>
            <Text style={styles.errorTitle}>Something went wrong</Text>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity 
              style={styles.retryButton}
              onPress={() => void loadDashboard()}
            >
              <RefreshCw size={16} color="#7DEAFF" />
              <Text style={styles.retryText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        )}
        
        {/* Empty State */}
        {!isLoading && !error && dashboard && dashboard.totalEntries === 0 && (
          <Animated.View entering={FadeIn} style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>📊</Text>
            <Text style={styles.emptyTitle}>Start Your Journey</Text>
            <Text style={styles.emptyText}>
              Log sleep, habits, water, steps, mood, and notes to see your Life Score and insights here.
            </Text>
          </Animated.View>
        )}
        
        {/* Dashboard Content */}
        {!isLoading && !error && dashboard && dashboard.totalEntries > 0 && (
          <>
            {/* ========================================
                HERO: LIFE SCORE
                ======================================== */}
            <View style={styles.heroSection}>
              <LifeScoreRing
                score={dashboard.lifeScore.total}
                breakdown={dashboard.lifeScore}
                weeklyProgress={dashboard.weeklyProgress}
              />
            </View>
            
            {/* ========================================
                KPI CARDS GRID
                Data Engineering: Aggregate metrics
                ======================================== */}
            <SectionHeader title="Key Metrics" icon="📈" />
            <View style={styles.kpiGrid}>
              {dashboard.kpiCards.map((card, index) => (
                <KPICard key={card.id} card={card} index={index} />
              ))}
            </View>
            
            {/* ========================================
                TREND CHARTS
                Data Engineering: Time series visualization
                ======================================== */}
            <SectionHeader title="Health Trends" icon="📉" />
            
            {dashboard.sleepTrend.values.length > 0 && (
              <TrendChart
                title="Sleep Pattern"
                subtitle="Hours of sleep per day"
                series={dashboard.sleepTrend}
                type="bar"
              />
            )}
            
            {dashboard.stepsTrend.values.length > 0 && (
              <View style={styles.spacer}>
                <TrendChart
                  title="Daily Steps"
                  subtitle="Steps walked per day"
                  series={dashboard.stepsTrend}
                  type="line"
                />
              </View>
            )}
            
            {dashboard.waterTrend.values.length > 0 && (
              <View style={styles.spacer}>
                <TrendChart
                  title="Water Intake"
                  subtitle="Glasses per day"
                  series={dashboard.waterTrend}
                  type="bar"
                />
              </View>
            )}
            
            {/* ========================================
                MOOD DISTRIBUTION
                Data Engineering: Categorical aggregation
                ======================================== */}
            {dashboard.moodDistribution.length > 0 && (
              <>
                <SectionHeader title="Mood Breakdown" icon="😊" />
                <View style={styles.moodCard}>
                  <MoodChips distribution={dashboard.moodDistribution} />
                </View>
              </>
            )}
            
            {/* ========================================
                HABIT PERFORMANCE
                Data Engineering: Category-level rollups
                ======================================== */}
            {dashboard.habitCategories.length > 0 && (
              <>
                <SectionHeader title="Habit Performance" icon="🎯" />
                <View style={styles.habitCard}>
                  <HabitBars categories={dashboard.habitCategories} />
                </View>
              </>
            )}
            
            {/* ========================================
                FINANCE SUMMARY
                Data Engineering: Running totals
                ======================================== */}
            {(dashboard.financeSummary.income > 0 || dashboard.financeSummary.expense > 0) && (
              <>
                <SectionHeader title="Finances" icon="💰" />
                <FinanceSummaryCard
                  income={dashboard.financeSummary.income}
                  expense={dashboard.financeSummary.expense}
                  net={dashboard.financeSummary.net}
                />
              </>
            )}
            
            {/* ========================================
                JOURNAL INSIGHTS
                Data Engineering: Text metadata aggregation
                ======================================== */}
            {dashboard.journalInsights.totalNotes > 0 && (
              <>
                <SectionHeader title="Journal" icon="📝" />
                <JournalCard
                  totalNotes={dashboard.journalInsights.totalNotes}
                  activeDays={dashboard.journalInsights.activeDays}
                  topTags={dashboard.journalInsights.topTags}
                />
              </>
            )}
            
            {/* ========================================
                AUTO-GENERATED INSIGHTS
                Data Engineering: Rule-based insight generation
                ======================================== */}
            {dashboard.insights.length > 0 && (
              <>
                <SectionHeader title="Life Insights" icon="💡" />
                <View style={styles.insightsContainer}>
                  {dashboard.insights.map((insight, index) => (
                    <InsightCard key={index} insight={insight} index={index} />
                  ))}
                </View>
              </>
            )}
            
            {/* Footer */}
            <Animated.View entering={FadeIn.delay(600)} style={styles.footer}>
              <Text style={styles.footerText}>
                Last updated: {new Date(dashboard.generatedAt).toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
              <Text style={styles.footerHint}>Pull down to refresh</Text>
            </Animated.View>
          </>
        )}
      </ScrollView>
    </LinearGradient>
  );
}

// ========================================
// STYLES
// ========================================

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  backgroundOrbs: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  orbPrimary: {
    position: 'absolute',
    width: 350,
    height: 350,
    borderRadius: 175,
    backgroundColor: 'rgba(59, 130, 246, 0.12)',
    top: -100,
    left: -100,
  },
  orbSecondary: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    top: 200,
    right: -80,
  },
  orbTertiary: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(125, 234, 255, 0.08)',
    bottom: 100,
    left: -50,
  },
  content: {
    padding: 18,
    paddingTop: 60,
    paddingBottom: 100,
  },
  
  // Header
  header: {
    marginBottom: 20,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: 'rgba(125, 234, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(125, 234, 255, 0.2)',
  },
  brandText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#7DEAFF',
    letterSpacing: 1,
  },
  syncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  syncOnline: {
    backgroundColor: 'rgba(52, 211, 153, 0.1)',
    borderColor: 'rgba(52, 211, 153, 0.2)',
  },
  syncOffline: {
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    borderColor: 'rgba(251, 191, 36, 0.2)',
  },
  syncTextOnline: {
    fontSize: 10,
    fontWeight: '700',
    color: '#34D399',
  },
  syncTextOffline: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FBBF24',
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: '#F9FAFB',
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 14,
    color: '#9FB0C8',
    marginTop: 4,
  },
  
  // Range Selector
  rangeRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  rangeChip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
  },
  rangeActive: {
    backgroundColor: 'rgba(125, 234, 255, 0.15)',
    borderColor: '#7DEAFF',
  },
  rangeInactive: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  rangeText: {
    fontSize: 14,
    fontWeight: '800',
  },
  rangeTextActive: {
    color: '#7DEAFF',
  },
  rangeTextInactive: {
    color: '#9FB0C8',
  },
  
  // Hero Section
  heroSection: {
    alignItems: 'center',
    paddingVertical: 16,
    marginBottom: 8,
  },
  
  // KPI Grid
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  
  // Spacer between charts
  spacer: {
    marginTop: 14,
  },
  
  // Mood Card
  moodCard: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(13, 23, 41, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.2)',
  },
  
  // Habit Card
  habitCard: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(13, 23, 41, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
  },
  
  // Insights Container
  insightsContainer: {
    gap: 10,
  },
  
  // Loading State
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  loadingTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F9FAFB',
    marginTop: 8,
  },
  loadingSubtitle: {
    fontSize: 13,
    color: '#9FB0C8',
  },
  skeletonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  skeletonCard: {
    width: 150,
    height: 100,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  
  // Error State
  errorContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 8,
  },
  errorEmoji: {
    fontSize: 48,
    marginBottom: 8,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F87171',
  },
  errorText: {
    fontSize: 13,
    color: '#9FB0C8',
    textAlign: 'center',
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    backgroundColor: 'rgba(125, 234, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(125, 234, 255, 0.3)',
  },
  retryText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#7DEAFF',
  },
  
  // Empty State
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  emptyEmoji: {
    fontSize: 56,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#F9FAFB',
  },
  emptyText: {
    fontSize: 14,
    color: '#9FB0C8',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  
  // Footer
  footer: {
    alignItems: 'center',
    marginTop: 30,
    gap: 4,
  },
  footerText: {
    fontSize: 11,
    color: '#64748B',
  },
  footerHint: {
    fontSize: 10,
    color: '#475569',
  },
});
