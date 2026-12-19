import { Link, router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card, CardHeader } from '@/components/card';
import { Chip, ChipRow } from '@/components/chip';
import { ProgressBar } from '@/components/progress-bar';
import { Screen } from '@/components/screen';
import { Tap } from '@/components/tap';
import { Txt } from '@/components/text';
import {
  formatWeight,
  getRecentPRs,
  getTodaysSession,
  getWeekSummary,
  getYearlyStats,
} from '@/db/helpers';
import { MUSCLES } from '@/db/schema';
import { useApp, useQuery } from '@/state/app-state';
import { colors, radius, space } from '@/theme';
import {
  formatLongDate,
  formatMuscles,
  formatNumber,
  formatSigned,
  formatVolume,
  WEEKDAY_INITIALS,
} from '@/utils/format';

export function Home() {
  const { profile, equipment, theme, today } = useApp();
  const year = Number(today.slice(0, 4));
  const data = useQuery('home', async (db, date) => ({
    stats: await getYearlyStats(db, Number(date.slice(0, 4)), date),
    session: await getTodaysSession(db, date),
    week: await getWeekSummary(db, date),
    recentPR: (await getRecentPRs(db, 1)).at(0),
  }));
  if (!data) return <Screen eyebrow={formatLongDate(today)} title={profile.name || 'Athlete'}>{null}</Screen>;
  const { stats, session, week, recentPR } = data;
  const hasTargets = profile.primaryTargets.length + profile.secondaryTargets.length > 0;

  const cards: Record<string, ReactNode> = {
    'days-worked': (
      <Card key="days-worked">
        <View style={styles.between}>
          <Txt variant="labelMd" color={colors.textMuted} style={styles.grow}>
            Days Worked Out ({year})
          </Txt>
          <View style={styles.baseline}>
            <Txt variant="statMd">{stats.daysWorked}</Txt>
            <Txt variant="labelSm" color={colors.textMuted}>
              / {stats.daysInYear} days
            </Txt>
          </View>
        </View>
        <ProgressBar percent={stats.percentOfYear} />
      </Card>
    ),

    'today-split': (
      <Card key="today-split">
        <View style={styles.between}>
          <View style={styles.grow}>
            <Txt variant="labelSm" color={colors.textMuted}>
              Today’s Scheduled Split
            </Txt>
            <Txt variant="headlineMd">{session?.day.name ?? 'No Split Selected'}</Txt>
            {session && !session.day.isRest && (
              <Txt variant="labelMd" color={colors.textMuted}>
                {formatMuscles(session.primaryMuscles)}
              </Txt>
            )}
          </View>
          <View style={styles.badges}>
            {session && <Chip label={session.split.name} tone="primary" />}
            <Link href={{ pathname: '/settings/[panel]', params: { panel: 'split' } }} asChild>
              <Tap accessibilityRole="link" accessibilityLabel="Edit split" hitSlop={10}>
                <Txt variant="labelMd" color={theme.primary.bright}>
                  Edit
                </Txt>
              </Tap>
            </Link>
          </View>
        </View>
        <Txt variant="labelSm" color={colors.textMuted}>
          Target Muscles
        </Txt>
        <ChipRow>
          {profile.primaryTargets.map((muscle) => (
            <Chip key={muscle} label={MUSCLES[muscle].label} tone="primary" />
          ))}
          {profile.secondaryTargets.map((muscle) => (
            <Chip key={muscle} label={MUSCLES[muscle].label} tone="secondary" />
          ))}
          {!hasTargets && <Chip label="No targets selected" />}
        </ChipRow>
        <View style={styles.actions}>
          <Button
            kind="primary"
            icon="add"
            label="Log Workout"
            onPress={() => router.navigate('/log')}
            style={styles.action}
          />
          <Button
            icon="tune"
            label="Adjust Workout"
            onPress={() => router.navigate({ pathname: '/log', params: { adjust: Date.now() } })}
            style={styles.action}
          />
        </View>
      </Card>
    ),

    stats: (
      <View key="stats" style={styles.section}>
        <CardHeader title="Statistics Overview" />
        <View style={styles.grid}>
          <Stat
            label="Workouts This Year"
            value={formatNumber(stats.workouts)}
            note={`${formatSigned(stats.workoutsVsLastYear)} vs last yr`}
          />
          <Stat
            label="Current & Best Streak"
            value={`${stats.currentStreak}d`}
            note={`Longest: ${stats.bestStreak}d`}
          />
          <Stat
            label="Weekly Volume"
            value={formatVolume(week.volumeKg, equipment.unit)}
            note={
              week.volumeChangePercent === null
                ? 'No volume last week'
                : `${formatSigned(week.volumeChangePercent, 1)}% vs last week`
            }
          />
          <Stat
            label="Recent PR"
            badge={recentPR && <Chip label="PR" tone="secondary" />}
            value={
              !recentPR
                ? '–'
                : recentPR.weightKg > 0
                  ? formatWeight(recentPR.weightKg, equipment.unit)
                  : `${recentPR.reps} ${recentPR.exercise.tracking === 'seconds' ? 'sec' : 'reps'}`
            }
            note={
              !recentPR
                ? 'Beat a past set to earn one'
                : recentPR.weightKg > 0
                  ? `${recentPR.exercise.name} × ${recentPR.reps}`
                  : recentPR.exercise.name
            }
          />
        </View>
      </View>
    ),

    'week-strip': (
      <Card key="week-strip">
        <CardHeader title="Workout Days">
          <Txt variant="labelMd" color={theme.primary.bright}>
            {week.workedDays} / {week.plannedDays} this week
          </Txt>
        </CardHeader>
        <View style={styles.week}>
          {week.days.map((day, i) => (
            <Tap
              key={day.date}
              accessibilityLabel={`${formatLongDate(day.date)}, ${
                day.isWorked ? 'workout' : day.isRest ? 'rest day' : 'no workout'
              }`}
              onPress={() =>
                router.navigate({
                  pathname: '/history',
                  params: { date: day.date, at: Date.now() },
                })
              }
              style={[
                styles.day,
                day.isToday && { borderColor: theme.secondary.base },
                day.isWorked && { backgroundColor: theme.primary.base },
              ]}
            >
              <Txt variant="labelSm" color={day.isWorked ? theme.primary.on : colors.textMuted}>
                {WEEKDAY_INITIALS[i]}
              </Txt>
              <Txt variant="labelMd" color={day.isWorked ? theme.primary.on : colors.text}>
                {Number(day.date.slice(8))}
              </Txt>
            </Tap>
          ))}
        </View>
      </Card>
    ),
  };

  return (
    <Screen
      eyebrow={formatLongDate(today)}
      title={profile.name || 'Athlete'}
      trailing={
        <Chip
          icon="local-fire-department"
          label={`${stats.currentStreak}d Streak`}
          tone="secondary"
        />
      }
    >
      {profile.categoryOrders.home.map((id) => cards[id])}
    </Screen>
  );
}

interface StatProps {
  label: string;
  value: string;
  note: string;
  badge?: ReactNode;
}

function Stat({ label, value, note, badge }: StatProps) {
  return (
    <Card style={styles.stat}>
      <View style={styles.between}>
        <Txt variant="labelSm" color={colors.textMuted} style={styles.grow}>
          {label}
        </Txt>
        {badge}
      </View>
      <Txt variant="statMd" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Txt>
      <Txt variant="labelSm" color={colors.textMuted} numberOfLines={2}>
        {note}
      </Txt>
    </Card>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  section: { gap: space.md },
  between: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  baseline: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  badges: { alignItems: 'flex-end', gap: space.sm, maxWidth: '45%' },
  action: { flex: 1, paddingHorizontal: space.sm },
  actions: { flexDirection: 'row', gap: space.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  stat: { flexGrow: 1, flexBasis: '45%', gap: 4, padding: space.md },
  week: { flexDirection: 'row', gap: 6 },
  day: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: colors.input,
  },
});
