import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AIExportCard } from '@/components/ai-export-card';
import { Button, IconButton } from '@/components/button';
import { Card, CardHeader, Panel } from '@/components/card';
import { Chip } from '@/components/chip';
import { Dropdown } from '@/components/dropdown';
import { Screen } from '@/components/screen';
import { Txt } from '@/components/text';
import { VolumeSplitBar } from '@/components/volume-split-bar';
import {
  getPeriodStats,
  getStrengthAnalytics,
  getUpcomingSessions,
  getYearlyStats,
  type Period,
} from '@/db/helpers';
import { useApp, useQuery } from '@/state/app-state';
import { colors, space } from '@/theme';
import {
  formatDaysUntil,
  formatMuscles,
  formatNumber,
  formatShortDate,
  formatSigned,
  formatVolume,
} from '@/utils/format';

import { Consistency } from './consistency';

const CONFIDENCE = { low: 'Low', medium: 'Medium', high: 'High' } as const;

export function History({ initialDate }: { initialDate?: string }) {
  const { profile, equipment, theme, today } = useApp();
  const [date, setDate] = useState(initialDate ?? today);
  const [period, setPeriod] = useState<Period>('month');
  const year = Number(date.slice(0, 4));

  const periodStats = useQuery(`period-${period}-${date}`, (db) =>
    getPeriodStats(db, period, date),
  );
  const data = useQuery(`history-${year}`, async (db) => ({
    yearly: await getYearlyStats(db, year),
    strength: await getStrengthAnalytics(db),
    upcoming: await getUpcomingSessions(db),
  }));

  /** Keeps the month and day. 29 February becomes the 28th in years without one. */
  function changeYear(next: number) {
    const day = date.slice(5) === '02-29' ? '02-28' : date.slice(5);
    setDate(`${next}-${day}`);
  }

  const split = data?.yearly.volumeSplit;
  const ratio = data?.strength.strengthRatio;
  const ratioChange = data?.strength.strengthRatioChange;
  const trend = data?.strength.trendPercent;
  const confidence = data?.strength.trendConfidence;
  const ratioText = ratio ? `${ratio.toFixed(2)}×` : '–';
  const trendText = trend == null ? '–' : `${formatSigned(trend, 1)}%`;

  const cards: Record<string, ReactNode> = {
    consistency: (
      <Consistency
        key="consistency"
        period={period}
        onPeriodChange={setPeriod}
        date={date}
        onDateChange={setDate}
        stats={periodStats}
      />
    ),
    summary: (
      <View key="summary" style={styles.row}>
        <Summary label="Workouts" value={formatNumber(periodStats?.workouts ?? 0)} />
        <Summary label="Streak" value={`${data?.yearly.currentStreak ?? 0}d`} />
        <Summary
          label="Volume"
          value={formatVolume(periodStats?.volumeKg ?? 0, equipment.unit)}
        />
      </View>
    ),
    upcoming: (
      <Card key="upcoming">
        <CardHeader title="When Workouts Hit">
          {data?.upcoming[0] && <Chip label={data.upcoming[0].split.name} tone="primary" />}
        </CardHeader>
        {data?.upcoming.map((session) => (
          <Panel key={session.date} style={styles.session}>
            <View style={styles.grow}>
              <Txt variant="titleMd">{session.day.name}</Txt>
              <Txt variant="labelSm" color={colors.textMuted} numberOfLines={2}>
                {formatShortDate(session.date)} • {formatMuscles(session.primaryMuscles, ', ')}
              </Txt>
            </View>
            <Chip
              label={formatDaysUntil(session.daysUntil)}
              tone={session.daysUntil === 0 ? 'primary' : 'neutral'}
            />
          </Panel>
        ))}
        {data?.upcoming.length === 0 && (
          <Txt color={colors.textMuted}>Choose a workout split to see what comes next.</Txt>
        )}
      </Card>
    ),
    analytics: (
      <Dropdown
        key="analytics"
        title="Real Analytics"
        facts={[
          `${split?.primaryPercent ?? 0}% / ${split?.secondaryPercent ?? 0}% split`,
          `${ratioText} BW`,
          `${trendText} trend`,
        ]}
      >
        {split && <VolumeSplitBar split={split} unit={equipment.unit} />}
        <View style={styles.row}>
          <Card style={styles.metric}>
            <Txt variant="labelSm" color={colors.textMuted}>
              Strength / BW Ratio
            </Txt>
            <View style={styles.baseline}>
              <Txt variant="statMd">{ratioText}</Txt>
              {ratioChange != null && (
                <Txt variant="labelSm" color={theme.primary.bright}>
                  {formatSigned(ratioChange, 2)}×
                </Txt>
              )}
            </View>
            <Txt variant="labelSm" color={colors.textFaint}>
              {profile.weightKg === null
                ? 'Add your weight in Profile & Bio'
                : ratio
                  ? 'Compound median'
                  : 'Log a compound dumbbell lift'}
            </Txt>
          </Card>
          <Card style={styles.metric}>
            <Txt variant="labelSm" color={colors.textMuted}>
              7-Day Trend
            </Txt>
            <Txt variant="statMd">{trendText}</Txt>
            <Txt variant="labelSm" color={colors.textFaint}>
              {confidence ? `${CONFIDENCE[confidence]} Confidence` : 'Needs two weeks of lifts'}
            </Txt>
          </Card>
        </View>
      </Dropdown>
    ),
    'ai-export': (
      <View key="ai-export" style={styles.section}>
        <AIExportCard sessions={data?.yearly.workouts ?? 0} />
        <Button
          icon="library-books"
          label="Split & Exercise Library"
          onPress={() =>
            router.push({ pathname: '/settings/[panel]', params: { panel: 'library' } })
          }
        />
      </View>
    ),
  };

  return (
    <Screen
      eyebrow={`Copper Blue • ${profile.name || 'Athlete'}`}
      title="History & Stats"
      trailing={
        <View style={styles.year}>
          <IconButton
            icon="chevron-left"
            label="Previous year"
            size={36}
            onPress={() => changeYear(year - 1)}
          />
          <Txt variant="labelLg">{year}</Txt>
          <IconButton
            icon="chevron-right"
            label="Next year"
            size={36}
            onPress={() => changeYear(year + 1)}
          />
        </View>
      }
    >
      {profile.categoryOrders.history.map((id) => cards[id])}
    </Screen>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <Card style={styles.metric}>
      <Txt variant="labelSm" color={colors.textMuted}>
        {label}
      </Txt>
      <Txt variant="statMd" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Txt>
    </Card>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  section: { gap: space.md },
  row: { flexDirection: 'row', gap: space.sm },
  metric: { flex: 1, gap: 4, padding: space.md },
  baseline: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  session: { flexDirection: 'row', alignItems: 'center' },
  year: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
