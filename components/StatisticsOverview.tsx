import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../constants/styles';
import { formatDateForApi } from '../utils/date';
import { Statistics, StatisticsDay } from '../types/statistics';

interface StatisticsOverviewProps {
  statistics: Statistics;
}

type DisplayDay = {
  date: string;
  label: string;
  summary: StatisticsDay | null;
};

type TrendMetric = 'vitaminC' | 'calcium' | 'calciumPhosphorusRatio';

interface TrendCardProps {
  days: DisplayDay[];
  metric: TrendMetric;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  unit: 'mg' | 'ratio';
  targetMin: number;
  targetMax: number;
}

function buildDisplayDays(statistics: Statistics): DisplayDay[] {
  const [year, month, day] = statistics.periodEndDate
    .split('-')
    .map(Number);
  const endDate = new Date(year, month - 1, day);
  const summariesByDate = new Map(
    statistics.dailySummaries.map((summary) => [summary.date, summary] as const)
  );

  return Array.from({ length: statistics.periodDays }, (_, index) => {
    const date = new Date(endDate);
    date.setDate(date.getDate() - (statistics.periodDays - index - 1));
    const dateKey = formatDateForApi(date);

    return {
      date: dateKey,
      label: date.toLocaleDateString('en-US', { weekday: 'short' }),
      summary: summariesByDate.get(dateKey) || null,
    };
  });
}

function getDayStatus(summary: StatisticsDay | null) {
  if (!summary) {
    return {
      icon: 'remove-outline' as const,
      color: '#A3AAA6',
      label: 'No entry',
    };
  }

  if (summary.hasHighOxalates) {
    return {
      icon: 'warning-outline' as const,
      color: '#D96D54',
      label: 'High oxalates',
    };
  }

  if (summary.allGoalsInRange) {
    return {
      icon: 'checkmark-circle' as const,
      color: '#64846E',
      label: 'Balanced',
    };
  }

  return {
    icon: 'alert-circle-outline' as const,
    color: colors.orange,
    label: 'Outside target',
  };
}

function formatValue(value: number, unit: 'mg' | 'ratio') {
  return unit === 'ratio' ? value.toFixed(2) : String(Math.round(value));
}

function TrendCard({
  days,
  metric,
  title,
  icon,
  unit,
  targetMin,
  targetMax,
}: TrendCardProps) {
  const values = days
    .map((day) => day.summary?.[metric] ?? null)
    .filter((value): value is number => value !== null);
  const trackedDays = values.length;
  const daysInRange = values.filter(
    (value) => value >= targetMin && value <= targetMax
  ).length;
  const scaleMax = Math.max(
    targetMax * 1.25,
    ...values.map((value) => value * 1.1),
    1
  );
  const targetLeft = `${Math.max(0, (targetMin / scaleMax) * 100)}%`;
  const targetWidth = `${Math.max(
    0,
    ((targetMax - targetMin) / scaleMax) * 100
  )}%`;

  return (
    <View style={styles.trendCard}>
      <View style={styles.trendHeader}>
        <View style={styles.trendIcon}>
          <Ionicons name={icon} size={20} color={colors.orange} />
        </View>
        <View style={styles.trendHeaderText}>
          <Text style={styles.trendTitle}>{title}</Text>
          <Text style={styles.trendSubtitle}>
            In range on {daysInRange} of {trackedDays} tracked days
          </Text>
        </View>
        <View style={styles.targetPill}>
          <Text style={styles.targetPillText}>
            {formatValue(targetMin, unit)}–{formatValue(targetMax, unit)}
            {unit === 'mg' ? ' mg' : ' : 1'}
          </Text>
        </View>
      </View>

      <View style={styles.trendRows}>
        {days.map((day) => {
          const value = day.summary?.[metric] ?? null;
          const inRange =
            value !== null && value >= targetMin && value <= targetMax;
          const markerPosition = value === null
            ? 0
            : Math.min(98, Math.max(2, (value / scaleMax) * 100));

          return (
            <View key={day.date} style={styles.trendRow}>
              <Text style={styles.trendDay}>{day.label}</Text>
              <View style={styles.rangeTrack}>
                <View
                  style={[
                    styles.rangeZone,
                    { left: targetLeft, width: targetWidth },
                  ]}
                />
                {value !== null && (
                  <View
                    style={[
                      styles.rangeMarker,
                      {
                        left: `${markerPosition}%`,
                        backgroundColor: inRange ? '#64846E' : colors.orange,
                      },
                    ]}
                  />
                )}
              </View>
              <Text style={styles.trendValue}>
                {value === null ? '—' : formatValue(value, unit)}
              </Text>
            </View>
          );
        })}
      </View>

      <View style={styles.trendLegend}>
        <View style={styles.legendZone} />
        <Text style={styles.legendText}>Target range</Text>
        <View style={styles.legendMarker} />
        <Text style={styles.legendText}>Daily value</Text>
      </View>
    </View>
  );
}

export default function StatisticsOverview({
  statistics,
}: StatisticsOverviewProps) {
  const dailySummaries = Array.isArray(statistics.dailySummaries)
    ? statistics.dailySummaries
    : [];
  const periodDays = statistics.periodDays ?? 7;
  const periodEndDate =
    statistics.periodEndDate ?? formatDateForApi(new Date());
  const days = buildDisplayDays({
    ...statistics,
    periodDays,
    periodEndDate,
    dailySummaries,
  });
  const daysRecorded = statistics.daysRecorded ?? dailySummaries.length;
  const balancedDays = statistics.balancedDays ?? dailySummaries.filter(
    (day) => day.allGoalsInRange
  ).length;
  const highOxalateDays = statistics.highOxalateDays ?? dailySummaries.filter(
    (day) => day.hasHighOxalates
  ).length;
  const firstRecordedDay = dailySummaries[0];

  if (daysRecorded === 0) {
    return (
      <View style={styles.emptyState}>
        <View style={styles.emptyIcon}>
          <Ionicons
            name="stats-chart-outline"
            size={28}
            color={colors.orange}
          />
        </View>

        <Text style={styles.emptyTitle}>Your week starts here</Text>
        <Text style={styles.emptyText}>
          Add food to a daily meal and your nutrition trends will appear here.
        </Text>

        <Pressable
          style={({ pressed }) => [
            styles.button,
            pressed && styles.buttonPressed,
          ]}
          onPress={() => router.push('/feeding')}
          accessibilityRole="button"
        >
          <Ionicons name="nutrition-outline" size={20} color="#FFFFFF" />
          <Text style={styles.buttonText}>Go to today&apos;s feeding</Text>
        </Pressable>
      </View>
    );
  }

  const vitaminCMin = firstRecordedDay?.vitaminCGoalMin ?? 0;
  const vitaminCMax = firstRecordedDay?.vitaminCGoalMax ?? 0;
  const calciumMin = firstRecordedDay?.calciumGoalMin ?? 0;
  const calciumMax = firstRecordedDay?.calciumGoalMax ?? 0;
  const progress = daysRecorded > 0 ? balancedDays / daysRecorded : 0;

  return (
    <View>
      <Text style={styles.period}>Last {periodDays} days</Text>

      <View style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <View style={styles.summaryIcon}>
            <Ionicons name="stats-chart-outline" size={21} color={colors.orange} />
          </View>
          <View style={styles.summaryHeaderText}>
            <Text style={styles.summaryTitle}>Weekly balance</Text>
            <Text style={styles.summarySubtitle}>Your recorded feeding days</Text>
          </View>
        </View>

        <View style={styles.balanceLine}>
          <Text style={styles.balanceValue}>{balancedDays}</Text>
          <Text style={styles.balanceTotal}>/ {daysRecorded}</Text>
          <Text style={styles.balanceCaption}>days within all targets</Text>
        </View>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${Math.min(100, progress * 100)}%` },
            ]}
          />
        </View>

        <View style={styles.summaryStats}>
          <View style={styles.summaryStat}>
            <Ionicons name="calendar-outline" size={17} color="#64846E" />
            <Text style={styles.summaryStatText}>
              {daysRecorded}/{statistics.periodDays} days logged
            </Text>
          </View>
          <View style={styles.summaryStat}>
            <Ionicons name="warning-outline" size={17} color="#D96D54" />
            <Text style={styles.summaryStatText}>
              {highOxalateDays} high-oxalate {highOxalateDays === 1 ? 'day' : 'days'}
            </Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Daily balance</Text>
      <View style={styles.weekCard}>
        <View style={styles.weekDays}>
          {days.map((day) => {
            const status = getDayStatus(day.summary);

            return (
              <View key={day.date} style={styles.weekDay}>
                <View
                  style={[
                    styles.weekDayIcon,
                    { borderColor: `${status.color}66` },
                  ]}
                  accessibilityLabel={`${day.label}: ${status.label}`}
                >
                  <Ionicons name={status.icon} size={19} color={status.color} />
                </View>
                <Text style={styles.weekDayLabel}>{day.label}</Text>
              </View>
            );
          })}
        </View>

        <View style={styles.weekLegend}>
          <View style={styles.weekLegendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#64846E' }]} />
            <Text style={styles.weekLegendText}>Balanced</Text>
          </View>
          <View style={styles.weekLegendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.orange }]} />
            <Text style={styles.weekLegendText}>Outside target</Text>
          </View>
          <View style={styles.weekLegendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#D96D54' }]} />
            <Text style={styles.weekLegendText}>High oxalates</Text>
          </View>
          <View style={styles.weekLegendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#A3AAA6' }]} />
            <Text style={styles.weekLegendText}>No entry</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Nutrition trends</Text>
      <TrendCard
        days={days}
        metric="vitaminC"
        title="Vitamin C"
        icon="nutrition-outline"
        unit="mg"
        targetMin={vitaminCMin}
        targetMax={vitaminCMax}
      />
      <TrendCard
        days={days}
        metric="calcium"
        title="Calcium"
        icon="fitness-outline"
        unit="mg"
        targetMin={calciumMin}
        targetMax={calciumMax}
      />
      <TrendCard
        days={days}
        metric="calciumPhosphorusRatio"
        title="Calcium to phosphorus ratio"
        icon="swap-horizontal-outline"
        unit="ratio"
        targetMin={1.3}
        targetMax={1.6}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  period: {
    color: '#7A857D',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 6,
    marginBottom: 16,
    marginLeft: 12,
  },
  sectionTitle: {
    color: colors.textDark,
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 12,
    marginBottom: 12,
  },
  summaryCard: {
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 18,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: '#E4E9E5',
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  summaryIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#FFF0E8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  summaryHeaderText: {
    flex: 1,
  },
  summaryTitle: {
    color: colors.textDark,
    fontSize: 18,
    fontWeight: '800',
  },
  summarySubtitle: {
    color: '#7A857D',
    fontSize: 13,
    marginTop: 3,
  },
  balanceLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 10,
  },
  balanceValue: {
    color: '#64846E',
    fontSize: 36,
    fontWeight: '800',
  },
  balanceTotal: {
    color: '#7A857D',
    fontSize: 18,
    fontWeight: '700',
    marginLeft: 3,
    marginRight: 9,
  },
  balanceCaption: {
    color: '#596250',
    fontSize: 13,
    flexShrink: 1,
  },
  progressTrack: {
    height: 9,
    overflow: 'hidden',
    backgroundColor: '#EEF1EE',
    borderRadius: 99,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#78A384',
    borderRadius: 99,
  },
  summaryStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 18,
    rowGap: 8,
    marginTop: 16,
  },
  summaryStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summaryStatText: {
    color: '#596250',
    fontSize: 12,
    fontWeight: '600',
  },
  weekCard: {
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 16,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: '#E4E9E5',
  },
  weekDays: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weekDay: {
    alignItems: 'center',
    flex: 1,
  },
  weekDayIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: '#F6F8F6',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekDayLabel: {
    color: '#596250',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 6,
  },
  weekLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#ECEFEC',
    marginTop: 14,
    paddingTop: 12,
  },
  weekLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  weekLegendText: {
    color: '#7A857D',
    fontSize: 11,
  },
  trendCard: {
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E4E9E5',
  },
  trendHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  trendIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#FFF0E8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  trendHeaderText: {
    flex: 1,
    minWidth: 0,
  },
  trendTitle: {
    color: colors.textDark,
    fontSize: 16,
    fontWeight: '800',
  },
  trendSubtitle: {
    color: '#7A857D',
    fontSize: 11,
    marginTop: 3,
  },
  targetPill: {
    backgroundColor: '#EAF2EB',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginLeft: 6,
  },
  targetPillText: {
    color: '#55745D',
    fontSize: 10,
    fontWeight: '800',
  },
  trendRows: {
    gap: 12,
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  trendDay: {
    width: 30,
    color: '#7A857D',
    fontSize: 11,
    fontWeight: '700',
  },
  rangeTrack: {
    height: 8,
    flex: 1,
    backgroundColor: '#EEF1EE',
    borderRadius: 99,
    overflow: 'visible',
  },
  rangeZone: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    backgroundColor: '#CFE2D2',
    borderRadius: 99,
  },
  rangeMarker: {
    position: 'absolute',
    top: -3,
    width: 14,
    height: 14,
    borderRadius: 7,
    marginLeft: -7,
    borderWidth: 2,
    borderColor: colors.white,
  },
  trendValue: {
    width: 48,
    textAlign: 'right',
    color: '#4E5B53',
    fontSize: 11,
    fontWeight: '700',
  },
  trendLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: '#ECEFEC',
    marginTop: 14,
    paddingTop: 11,
  },
  legendZone: {
    width: 15,
    height: 8,
    borderRadius: 5,
    backgroundColor: '#CFE2D2',
  },
  legendMarker: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.orange,
    marginLeft: 8,
  },
  legendText: {
    color: '#7A857D',
    fontSize: 11,
  },
  emptyState: {
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E4E9E5',
  },
  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 19,
    backgroundColor: '#FFF0E8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    color: colors.textDark,
    fontSize: 21,
    fontWeight: '800',
    marginTop: 14,
  },
  emptyText: {
    color: '#7A857D',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 8,
  },
  button: {
    width: '100%',
    marginTop: 24,
    minHeight: 54,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 9,
    borderRadius: 17,
    backgroundColor: colors.orange,
  },
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
