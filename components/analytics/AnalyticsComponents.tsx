/**
 * Premium Analytics Components for LifeLog360
 * 
 * Includes:
 * - LifeScoreRing: Animated circular progress with gradient
 * - KPICard: Glassmorphism card with sparkline
 * - TrendChart: Animated line/bar charts
 * - InsightCard: AI-style insight display
 * - MoodChips: Emoji distribution display
 * - HabitRings: Radial progress for habits
 */

import React from 'react';
import {
    Dimensions,
    StyleSheet,
    Text,
    View
} from 'react-native';
import Animated, {
    Easing,
    FadeIn,
    FadeInDown,
    FadeInUp,
    useAnimatedProps,
    useSharedValue,
    withTiming
} from 'react-native-reanimated';
import Svg, {
    Circle,
    Defs,
    LinearGradient,
    Path,
    Polyline,
    Rect,
    Stop
} from 'react-native-svg';

import type {
    ChartSeries,
    GeneratedInsight,
    HabitCategoryPerformance,
    KPICard as KPICardType,
    LifeScoreBreakdown,
    MoodDistribution,
    TrendDirection,
} from '@/src/services/analyticsEngine';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedRect = Animated.createAnimatedComponent(Rect);

// ========================================
// COLORS
// ========================================

const COLORS = {
  background: '#060B14',
  card: 'rgba(13, 23, 41, 0.85)',
  cardBorder: 'rgba(125, 234, 255, 0.15)',
  text: '#F9FAFB',
  textMuted: '#9FB0C8',
  accent: '#7DEAFF',
  positive: '#34D399',
  negative: '#F87171',
  neutral: '#94A3B8',
  sleep: '#3B82F6',
  habits: '#8B5CF6',
  water: '#06B6D4',
  steps: '#10B981',
  mood: '#FBBF24',
  finance: '#F59E0B',
};

const DIRECTION_COLORS: Record<TrendDirection, string> = {
  up: COLORS.positive,
  down: COLORS.negative,
  flat: COLORS.neutral,
};

// ========================================
// LIFE SCORE RING
// ========================================

interface LifeScoreRingProps {
  score: number;
  breakdown: LifeScoreBreakdown;
  weeklyProgress: number;
  size?: number;
}

export function LifeScoreRing({
  score,
  breakdown,
  weeklyProgress,
  size = 200,
}: LifeScoreRingProps) {
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  
  const progress = useSharedValue(0);
  
  React.useEffect(() => {
    progress.value = withTiming(score / 100, {
      duration: 1500,
      easing: Easing.out(Easing.cubic),
    });
  }, [score, progress]);
  
  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
  }));
  
  const getScoreLabel = (s: number): string => {
    if (s >= 80) return 'Excellent';
    if (s >= 60) return 'Good';
    if (s >= 40) return 'Fair';
    return 'Needs Work';
  };
  
  const getScoreColor = (s: number): [string, string] => {
    if (s >= 80) return ['#10B981', '#34D399'];
    if (s >= 60) return ['#3B82F6', '#60A5FA'];
    if (s >= 40) return ['#F59E0B', '#FBBF24'];
    return ['#EF4444', '#F87171'];
  };
  
  const [colorStart, colorEnd] = getScoreColor(score);
  
  return (
    <Animated.View entering={FadeIn.duration(600)}>
      <View style={styles.lifeScoreContainer}>
        <Svg width={size} height={size}>
          <Defs>
            <LinearGradient id="scoreGradient" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={colorStart} />
              <Stop offset="1" stopColor={colorEnd} />
            </LinearGradient>
            <LinearGradient id="bgGradient" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="rgba(255,255,255,0.1)" />
              <Stop offset="1" stopColor="rgba(255,255,255,0.05)" />
            </LinearGradient>
          </Defs>
          
          {/* Background Circle */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="url(#bgGradient)"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          
          {/* Progress Circle */}
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="url(#scoreGradient)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="transparent"
            strokeDasharray={circumference}
            animatedProps={animatedProps}
            transform={`rotate(-90, ${size / 2}, ${size / 2})`}
          />
        </Svg>
        
        {/* Center Content */}
        <View style={[styles.lifeScoreCenter, { width: size, height: size }]}>
          <Text style={styles.lifeScoreValue}>{score}</Text>
          <Text style={styles.lifeScoreLabel}>{getScoreLabel(score)}</Text>
          {weeklyProgress !== 0 && (
            <View style={styles.lifeScoreDelta}>
              <Text style={[
                styles.lifeScoreDeltaText,
                { color: weeklyProgress > 0 ? COLORS.positive : COLORS.negative }
              ]}>
                {weeklyProgress > 0 ? '▲' : '▼'} {Math.abs(weeklyProgress)} pts
              </Text>
            </View>
          )}
        </View>
      </View>
      
      {/* Score Breakdown Pills */}
      <View style={styles.breakdownRow}>
        {[
          { key: 'sleep', emoji: '😴', value: breakdown.sleep, color: COLORS.sleep },
          { key: 'habits', emoji: '🎯', value: breakdown.habits, color: COLORS.habits },
          { key: 'water', emoji: '💧', value: breakdown.water, color: COLORS.water },
          { key: 'steps', emoji: '👟', value: breakdown.steps, color: COLORS.steps },
          { key: 'mood', emoji: '😊', value: breakdown.mood, color: COLORS.mood },
        ].map((item, index) => (
          <Animated.View
            key={item.key}
            entering={FadeInUp.delay(100 * index).duration(400)}
            style={[styles.breakdownPill, { borderColor: item.color }]}
          >
            <Text style={styles.breakdownEmoji}>{item.emoji}</Text>
            <Text style={[styles.breakdownValue, { color: item.color }]}>{item.value}</Text>
          </Animated.View>
        ))}
      </View>
    </Animated.View>
  );
}

// ========================================
// KPI CARD
// ========================================

interface KPICardProps {
  card: KPICardType;
  index: number;
}

export function KPICard({ card, index }: KPICardProps) {
  return (
    <Animated.View
      entering={FadeInDown.delay(index * 80).duration(400)}
      style={[styles.kpiCard, { borderColor: card.color + '40' }]}
    >
      <View style={styles.kpiHeader}>
        <Text style={styles.kpiIcon}>{card.icon}</Text>
        <Text style={styles.kpiTitle}>{card.title}</Text>
      </View>
      
      <View style={styles.kpiValueRow}>
        <Text style={[styles.kpiValue, { color: card.color }]}>
          {card.value}
        </Text>
        <Text style={styles.kpiUnit}>{card.unit}</Text>
      </View>
      
      {/* Mini Sparkline */}
      {card.sparkline.length > 0 && (
        <View style={styles.kpiSparkline}>
          <MiniSparkline values={card.sparkline} color={card.color} />
        </View>
      )}
      
      {/* Delta */}
      <View style={[styles.kpiDelta, { backgroundColor: DIRECTION_COLORS[card.direction] + '20' }]}>
        <Text style={[styles.kpiDeltaText, { color: DIRECTION_COLORS[card.direction] }]}>
          {card.direction === 'up' ? '↑' : card.direction === 'down' ? '↓' : '→'} {card.deltaLabel}
        </Text>
      </View>
    </Animated.View>
  );
}

// ========================================
// MINI SPARKLINE
// ========================================

interface MiniSparklineProps {
  values: number[];
  color: string;
  width?: number;
  height?: number;
}

export function MiniSparkline({
  values,
  color,
  width = 80,
  height = 24,
}: MiniSparklineProps) {
  if (values.length < 2) return null;
  
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  
  const points = values
    .map((value, i) => {
      const x = (i / (values.length - 1)) * width;
      const y = height - ((value - min) / range) * (height - 4) - 2;
      return `${x},${y}`;
    })
    .join(' ');
  
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id={`sparkGrad-${color}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity="0.5" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// ========================================
// TREND CHART (Line/Bar)
// ========================================

interface TrendChartProps {
  title: string;
  subtitle?: string;
  series: ChartSeries;
  type?: 'line' | 'bar';
  height?: number;
}

export function TrendChart({
  title,
  subtitle,
  series,
  type = 'line',
  height = 120,
}: TrendChartProps) {
  const chartWidth = SCREEN_WIDTH - 68;
  const chartHeight = height - 30;
  
  const min = Math.min(...series.values, 0);
  const max = Math.max(...series.values, 1);
  const range = max - min || 1;
  
  if (type === 'bar') {
    const barWidth = (chartWidth / series.values.length) - 4;
    
    return (
      <Animated.View entering={FadeInDown.duration(500)} style={styles.chartCard}>
        <Text style={styles.chartTitle}>{title}</Text>
        {subtitle && <Text style={styles.chartSubtitle}>{subtitle}</Text>}
        
        <View style={styles.chartContainer}>
          <Svg width={chartWidth} height={chartHeight}>
            <Defs>
              <LinearGradient id={`barGrad-${series.color}`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={series.color} stopOpacity="1" />
                <Stop offset="1" stopColor={series.color} stopOpacity="0.3" />
              </LinearGradient>
            </Defs>
            {series.values.map((value, i) => {
              const barHeight = Math.max(4, ((value - min) / range) * (chartHeight - 10));
              const x = i * (barWidth + 4) + 2;
              const y = chartHeight - barHeight;
              return (
                <Rect
                  key={i}
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barHeight}
                  rx={4}
                  fill={`url(#barGrad-${series.color})`}
                />
              );
            })}
          </Svg>
          
          {/* Labels */}
          <View style={styles.chartLabels}>
            {series.labels.map((label, i) => (
              <Text key={i} style={styles.chartLabel}>{label}</Text>
            ))}
          </View>
        </View>
      </Animated.View>
    );
  }
  
  // Line chart
  const points = series.values
    .map((value, i) => {
      const x = (i / Math.max(series.values.length - 1, 1)) * chartWidth;
      const y = chartHeight - ((value - min) / range) * (chartHeight - 10) - 5;
      return `${x},${y}`;
    })
    .join(' ');
  
  // Area path for gradient fill
  const areaPath = `M0,${chartHeight} ` +
    series.values.map((value, i) => {
      const x = (i / Math.max(series.values.length - 1, 1)) * chartWidth;
      const y = chartHeight - ((value - min) / range) * (chartHeight - 10) - 5;
      return `L${x},${y}`;
    }).join(' ') +
    ` L${chartWidth},${chartHeight} Z`;
  
  return (
    <Animated.View entering={FadeInDown.duration(500)} style={styles.chartCard}>
      <Text style={styles.chartTitle}>{title}</Text>
      {subtitle && <Text style={styles.chartSubtitle}>{subtitle}</Text>}
      
      <View style={styles.chartContainer}>
        <Svg width={chartWidth} height={chartHeight}>
          <Defs>
            <LinearGradient id={`lineGrad-${series.color}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={series.color} stopOpacity="0.4" />
              <Stop offset="1" stopColor={series.color} stopOpacity="0" />
            </LinearGradient>
          </Defs>
          
          {/* Area Fill */}
          <Path d={areaPath} fill={`url(#lineGrad-${series.color})`} />
          
          {/* Line */}
          <Polyline
            points={points}
            fill="none"
            stroke={series.color}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          
          {/* Dots */}
          {series.values.map((value, i) => {
            const x = (i / Math.max(series.values.length - 1, 1)) * chartWidth;
            const y = chartHeight - ((value - min) / range) * (chartHeight - 10) - 5;
            return (
              <Circle
                key={i}
                cx={x}
                cy={y}
                r={4}
                fill={series.color}
              />
            );
          })}
        </Svg>
        
        {/* Labels */}
        <View style={styles.chartLabels}>
          {series.labels.map((label, i) => (
            <Text key={i} style={styles.chartLabel}>{label}</Text>
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

// ========================================
// MOOD DISTRIBUTION
// ========================================

interface MoodChipsProps {
  distribution: MoodDistribution[];
}

export function MoodChips({ distribution }: MoodChipsProps) {
  if (distribution.length === 0) {
    return (
      <View style={styles.moodEmpty}>
        <Text style={styles.moodEmptyText}>No mood data yet</Text>
      </View>
    );
  }
  
  return (
    <View style={styles.moodContainer}>
      {distribution.map((item, index) => (
        <Animated.View
          key={item.mood}
          entering={FadeInDown.delay(index * 60).duration(300)}
          style={[styles.moodChip, { backgroundColor: item.color + '20', borderColor: item.color + '40' }]}
        >
          <Text style={styles.moodEmoji}>{item.emoji}</Text>
          <Text style={[styles.moodPercent, { color: item.color }]}>{item.percent}%</Text>
          <Text style={styles.moodLabel}>{item.mood}</Text>
        </Animated.View>
      ))}
    </View>
  );
}

// ========================================
// HABIT CATEGORY BARS
// ========================================

interface HabitBarsProps {
  categories: HabitCategoryPerformance[];
}

export function HabitBars({ categories }: HabitBarsProps) {
  if (categories.length === 0) {
    return (
      <View style={styles.habitEmpty}>
        <Text style={styles.habitEmptyText}>No habit data yet</Text>
      </View>
    );
  }
  
  return (
    <View style={styles.habitContainer}>
      {categories.map((cat, index) => (
        <Animated.View
          key={cat.category}
          entering={FadeInDown.delay(index * 80).duration(400)}
          style={styles.habitRow}
        >
          <View style={styles.habitInfo}>
            <Text style={styles.habitCategory}>{cat.category}</Text>
            <Text style={styles.habitCount}>{cat.habitCount} habits</Text>
          </View>
          <View style={styles.habitBarBg}>
            <Animated.View
              style={[
                styles.habitBarFill,
                { width: `${cat.completion}%`, backgroundColor: cat.color },
              ]}
            />
          </View>
          <Text style={[styles.habitPercent, { color: cat.color }]}>{cat.completion}%</Text>
        </Animated.View>
      ))}
    </View>
  );
}

// ========================================
// INSIGHT CARD
// ========================================

interface InsightCardProps {
  insight: GeneratedInsight;
  index: number;
}

export function InsightCard({ insight, index }: InsightCardProps) {
  const bgColor = insight.type === 'positive' 
    ? 'rgba(52, 211, 153, 0.1)' 
    : insight.type === 'negative'
    ? 'rgba(248, 113, 113, 0.1)'
    : 'rgba(148, 163, 184, 0.1)';
  
  const borderColor = insight.type === 'positive'
    ? 'rgba(52, 211, 153, 0.3)'
    : insight.type === 'negative'
    ? 'rgba(248, 113, 113, 0.3)'
    : 'rgba(148, 163, 184, 0.3)';
  
  return (
    <Animated.View
      entering={FadeInDown.delay(index * 100).duration(400)}
      style={[styles.insightCard, { backgroundColor: bgColor, borderColor }]}
    >
      <Text style={styles.insightIcon}>{insight.icon}</Text>
      <Text style={styles.insightText}>{insight.text}</Text>
    </Animated.View>
  );
}

// ========================================
// FINANCE SUMMARY
// ========================================

interface FinanceSummaryProps {
  income: number;
  expense: number;
  net: number;
}

export function FinanceSummaryCard({ income, expense, net }: FinanceSummaryProps) {
  return (
    <Animated.View entering={FadeInDown.duration(500)} style={styles.financeCard}>
      <Text style={styles.chartTitle}>Finance Summary</Text>
      
      <View style={styles.financeGrid}>
        <View style={styles.financeItem}>
          <Text style={styles.financeIcon}>📈</Text>
          <Text style={styles.financeLabel}>Income</Text>
          <Text style={[styles.financeValue, { color: COLORS.positive }]}>
            ₹{income.toLocaleString('en-IN')}
          </Text>
        </View>
        
        <View style={styles.financeItem}>
          <Text style={styles.financeIcon}>📉</Text>
          <Text style={styles.financeLabel}>Expense</Text>
          <Text style={[styles.financeValue, { color: COLORS.negative }]}>
            ₹{expense.toLocaleString('en-IN')}
          </Text>
        </View>
        
        <View style={[styles.financeItem, styles.financeNet]}>
          <Text style={styles.financeIcon}>{net >= 0 ? '💰' : '💸'}</Text>
          <Text style={styles.financeLabel}>Net Balance</Text>
          <Text style={[
            styles.financeNetValue,
            { color: net >= 0 ? COLORS.positive : COLORS.negative }
          ]}>
            {net >= 0 ? '+' : '-'}₹{Math.abs(net).toLocaleString('en-IN')}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

// ========================================
// JOURNAL INSIGHTS
// ========================================

interface JournalCardProps {
  totalNotes: number;
  activeDays: number;
  topTags: { tag: string; count: number }[];
}

export function JournalCard({ totalNotes, activeDays, topTags }: JournalCardProps) {
  return (
    <Animated.View entering={FadeInDown.duration(500)} style={styles.journalCard}>
      <Text style={styles.chartTitle}>Journal Activity</Text>
      
      <View style={styles.journalStats}>
        <View style={styles.journalStat}>
          <Text style={styles.journalStatValue}>{totalNotes}</Text>
          <Text style={styles.journalStatLabel}>Entries</Text>
        </View>
        <View style={styles.journalDivider} />
        <View style={styles.journalStat}>
          <Text style={styles.journalStatValue}>{activeDays}</Text>
          <Text style={styles.journalStatLabel}>Active Days</Text>
        </View>
      </View>
      
      {topTags.length > 0 && (
        <View style={styles.tagCloud}>
          <Text style={styles.tagCloudLabel}>Top Tags</Text>
          <View style={styles.tagRow}>
            {topTags.map((t, i) => (
              <View key={t.tag} style={styles.tagChip}>
                <Text style={styles.tagText}>{t.tag}</Text>
                <Text style={styles.tagCount}>{t.count}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </Animated.View>
  );
}

// ========================================
// SECTION HEADER
// ========================================

interface SectionHeaderProps {
  title: string;
  icon?: string;
}

export function SectionHeader({ title, icon }: SectionHeaderProps) {
  return (
    <Animated.View entering={FadeIn.duration(400)} style={styles.sectionHeader}>
      {icon && <Text style={styles.sectionIcon}>{icon}</Text>}
      <Text style={styles.sectionTitle}>{title}</Text>
    </Animated.View>
  );
}

// ========================================
// STYLES
// ========================================

const styles = StyleSheet.create({
  // Life Score
  lifeScoreContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  lifeScoreCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lifeScoreValue: {
    fontSize: 48,
    fontWeight: '900',
    color: COLORS.text,
  },
  lifeScoreLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginTop: 2,
  },
  lifeScoreDelta: {
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  lifeScoreDeltaText: {
    fontSize: 12,
    fontWeight: '700',
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
  },
  breakdownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
  },
  breakdownEmoji: {
    fontSize: 14,
  },
  breakdownValue: {
    fontSize: 12,
    fontWeight: '800',
  },
  
  // KPI Card
  kpiCard: {
    width: (SCREEN_WIDTH - 50) / 2,
    padding: 14,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    gap: 8,
  },
  kpiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  kpiIcon: {
    fontSize: 18,
  },
  kpiTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  kpiValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
  },
  kpiValue: {
    fontSize: 28,
    fontWeight: '900',
  },
  kpiUnit: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  kpiSparkline: {
    height: 24,
    marginTop: 4,
  },
  kpiDelta: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  kpiDeltaText: {
    fontSize: 10,
    fontWeight: '700',
  },
  
  // Chart Card
  chartCard: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    gap: 10,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  chartSubtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: -6,
  },
  chartContainer: {
    marginTop: 8,
  },
  chartLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  chartLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
  },
  
  // Mood
  moodContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  moodChip: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    minWidth: 70,
  },
  moodEmoji: {
    fontSize: 24,
  },
  moodPercent: {
    fontSize: 18,
    fontWeight: '900',
    marginTop: 4,
  },
  moodLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
    textTransform: 'capitalize',
    marginTop: 2,
  },
  moodEmpty: {
    padding: 20,
    alignItems: 'center',
  },
  moodEmptyText: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
  
  // Habit Bars
  habitContainer: {
    gap: 12,
  },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  habitInfo: {
    width: 80,
  },
  habitCategory: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  habitCount: {
    fontSize: 10,
    color: COLORS.textMuted,
  },
  habitBarBg: {
    flex: 1,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  habitBarFill: {
    height: '100%',
    borderRadius: 5,
  },
  habitPercent: {
    width: 45,
    textAlign: 'right',
    fontSize: 14,
    fontWeight: '800',
  },
  habitEmpty: {
    padding: 20,
    alignItems: 'center',
  },
  habitEmptyText: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
  
  // Insight Card
  insightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  insightIcon: {
    fontSize: 24,
  },
  insightText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 20,
  },
  
  // Finance
  financeCard: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.2)',
    gap: 16,
  },
  financeGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  financeItem: {
    alignItems: 'center',
    gap: 4,
  },
  financeNet: {
    flex: 1.5,
  },
  financeIcon: {
    fontSize: 24,
  },
  financeLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  financeValue: {
    fontSize: 16,
    fontWeight: '800',
  },
  financeNetValue: {
    fontSize: 20,
    fontWeight: '900',
  },
  
  // Journal
  journalCard: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    gap: 16,
  },
  journalStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  journalStat: {
    alignItems: 'center',
  },
  journalStatValue: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.accent,
  },
  journalStatLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  journalDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  tagCloud: {
    gap: 8,
  },
  tagCloudLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(125, 234, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(125, 234, 255, 0.3)',
  },
  tagText: {
    fontSize: 12,
    color: COLORS.accent,
    fontWeight: '600',
  },
  tagCount: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '800',
  },
  
  // Section Header
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 24,
    marginBottom: 12,
  },
  sectionIcon: {
    fontSize: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
});
