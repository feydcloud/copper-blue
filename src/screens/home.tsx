import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ArtCard } from '@/components/art';
import { Button, IconButton } from '@/components/button';
import { Card, CardHeader } from '@/components/card';
import { Chip, ChipRow } from '@/components/chip';
import { Icon, type IconName } from '@/components/icon';
import { LogAll } from '@/components/log-all';
import { ProgressBar } from '@/components/progress-bar';
import { Screen } from '@/components/screen';
import { Segmented } from '@/components/segmented';
import { Sparkline } from '@/components/sparkline';
import { StatRow, StatTile } from '@/components/stat-tile';
import { Tap } from '@/components/tap';
import { Txt } from '@/components/text';
import {
  addDays,
  completeTodaysSets,
  countSets,
  formatWeight,
  getCurrentDraft,
  getRecentPRs,
  getTodaysSession,
  getUpcomingSessions,
  getWeekSummary,
  getYearlyStats,
  reopenSets,
  type ScheduledSession,
} from '@/db/helpers';
import { MUSCLES } from '@/db/schema';
import { duration } from '@/motion';
import { useApp, useQuery } from '@/state/app-state';
import { colors, radius, space } from '@/theme';
import {
  formatBulkLog,
  formatGreeting,
  formatLongDate,
  formatMonthDay,
  formatMuscles,
  formatNumber,
  formatShortDate,
  formatSigned,
  formatVolume,
  WEEKDAY_INITIALS,
} from '@/utils/format';
import { celebrate, thud } from '@/utils/haptics';

const PLAN_DAYS = [
  { value: 'today', label: 'Today', weight: 2 },
  { value: 'tomorrow', label: 'Tomorrow' },
] as const;

export function Home() {
  const { profile, equipment, theme, today, run, showMessage } = useApp();
  /** The sets logged by the last "Log Whole Workout", so it can be undone. */
  const [bulkIds, setBulkIds] = useState<number[]>([]);
  const [planDay, setPlanDay] = useState<'today' | 'tomorrow'>('today');
  const year = Number(today.slice(0, 4));
  const data = useQuery('home', async (db, date) => ({
    stats: await getYearlyStats(db, Number(date.slice(0, 4)), date),
    session: await getTodaysSession(db, date),
    tomorrow: await getTodaysSession(db, addDays(date, 1)),
    draft: await getCurrentDraft(db, date),
    week: await getWeekSummary(db, date),
    recentPR: (await getRecentPRs(db, 1)).at(0),
    next: (await getUpcomingSessions(db, 2, date)).find(({ daysUntil }) => daysUntil > 0),
    greeting: formatGreeting(),
  }));
  const name = profile.name || 'Athlete';
  if (!data) {
    return (
      <Screen eyebrow={formatLongDate(today)} title={name}>
        {null}
      </Screen>
    );
  }
  const { stats, session, tomorrow, draft, week, recentPR, next, greeting } = data;
  const sets = countSets(draft?.exercises ?? []);
  const canUndo =
    draft?.exercises.some((item) =>
      item.sets.some((set) => set.entryId !== null && bulkIds.includes(set.entryId)),
    ) ?? false;
  const hasTargets = profile.primaryTargets.length + profile.secondaryTargets.length > 0;

  async function logAll() {
    const result = await run((db) => completeTodaysSets(db, today));
    if (!result || result.entryIds.length === 0) return;
    setBulkIds(result.entryIds);
    if (result.prs > 0) celebrate();
    else thud();
    showMessage(formatBulkLog(result));
  }

  async function undoAll() {
    await run((db) => reopenSets(db, bulkIds, today));
    setBulkIds([]);
  }

  const cards: Record<string, ReactNode> = {
    'days-worked': (
      <Card key="days-worked">
        <Txt variant="titleMd">Days Worked Out</Txt>
        <ProgressBar percent={stats.percentOfYear} />
        <View style={styles.between}>
          <Txt variant="labelMd" color={colors.textMuted} style={styles.grow}>
            {stats.percentOfYear.toFixed(1)}% of {year}
          </Txt>
          <View style={styles.baseline}>
            <Txt variant="titleLg">{stats.daysWorked}</Txt>
            <Txt variant="labelMd" color={colors.textMuted}>
              / {stats.daysInYear} days
            </Txt>
          </View>
        </View>
      </Card>
    ),

    'today-split': (
      <View key="today-split" style={styles.section}>
        <ArtCard>
          <Segmented
            label="Which day to show"
            options={PLAN_DAYS}
            value={planDay}
            onChange={setPlanDay}
          />
          <Animated.View
            key={planDay}
            entering={FadeIn.duration(duration.fast)}
            style={styles.plan}
          >
            {planDay === 'tomorrow' ? (
              <TomorrowPlan session={tomorrow} next={next} />
            ) : (
              <>
                <View>
                  <Txt variant="labelMd" color={theme.primary.onContainer}>
                    {session?.split.name ?? 'Today'}
                  </Txt>
                  <Txt variant="headlineLg">{session?.day.name ?? 'No Split Selected'}</Txt>
                </View>
                {draft && sets.total > 0 && (
                  <>
                    <View style={styles.divider} />
                    <View style={styles.between}>
                      <View style={styles.badge}>
                        <Icon name="fitness-center" />
                      </View>
                      <View style={styles.grow}>
                        <Txt variant="titleMd">{draft.exercises.length} exercises</Txt>
                        {session && (
                          <Txt variant="labelSm" color={theme.primary.onContainer} numberOfLines={2}>
                            {formatMuscles(session.primaryMuscles, ', ')}
                          </Txt>
                        )}
                      </View>
                      <Txt variant="titleLg">
                        {sets.done} / {sets.total} sets
                      </Txt>
                    </View>
                    <ProgressBar
                      percent={(sets.done / sets.total) * 100}
                      color={theme.primary.onContainer}
                    />
                    {/* "Repeat This Workout" can put a different workout on the Log tab. */}
                    {draft.title !== session?.day.name && (
                      <Txt variant="labelSm" color={theme.primary.onContainer}>
                        On the Log tab now: {draft.title}
                      </Txt>
                    )}
                    <LogAll
                      open={sets.total - sets.done}
                      onLog={logAll}
                      onUndo={canUndo ? undoAll : undefined}
                    />
                  </>
                )}
                <Button
                  icon="arrow-forward"
                  iconLast
                  label={sets.total > 0 ? 'View Sets' : 'Open Log'}
                  onPress={() => router.navigate('/log')}
                />
              </>
            )}
          </Animated.View>
        </ArtCard>

        <View style={styles.shortcuts}>
          <Shortcut
            icon="tune"
            label="Adjust"
            hint="Adjust today’s workout"
            onPress={() => router.navigate({ pathname: '/log', params: { adjust: Date.now() } })}
          />
          <Shortcut icon="calendar-view-week" label="Split" hint="Edit split" panel="split" />
          <Shortcut icon="gps-fixed" label="Targets" hint="Edit targets" panel="targets" />
          <Shortcut
            icon="fitness-center"
            label="Dumbbells"
            hint="Edit dumbbells"
            panel="dumbbells"
          />
        </View>

        <View style={styles.targets}>
          <Txt variant="titleLg">Target Muscles</Txt>
          <ChipRow>
            {profile.primaryTargets.map((muscle) => (
              <Chip key={muscle} label={MUSCLES[muscle].label} tone="primary" />
            ))}
            {profile.secondaryTargets.map((muscle) => (
              <Chip key={muscle} label={MUSCLES[muscle].label} tone="secondary" />
            ))}
            {!hasTargets && <Chip label="No targets selected" />}
          </ChipRow>
        </View>
      </View>
    ),

    stats: (
      <View key="stats" style={styles.section}>
        <Card>
          <CardHeader
            title="This Week"
            subtitle={`${formatMonthDay(week.days[0].date)} – ${formatMonthDay(week.days[6].date)}`}
          >
            <IconButton
              icon="insights"
              label="Open History & Stats"
              size={44}
              color={colors.text}
              onPress={() => router.navigate('/history')}
            />
          </CardHeader>
          <View style={styles.volume}>
            <View style={styles.grow}>
              <Txt variant="statLg" numberOfLines={1} adjustsFontSizeToFit>
                {formatVolume(week.volumeKg, equipment.unit)}
              </Txt>
              <Txt variant="labelMd" color={colors.textMuted}>
                {week.volumeChangePercent === null
                  ? 'Volume lifted'
                  : `${formatSigned(week.volumeChangePercent, 1)}% vs last week`}
              </Txt>
            </View>
            <Sparkline
              values={week.days.map((day) => day.volumeKg)}
              markIndex={week.days.findIndex((day) => day.isToday)}
              label="Volume for each day this week"
            />
          </View>
        </Card>
        <StatRow>
          <StatTile
            icon="event-available"
            label={`In ${year}`}
            value={`${formatNumber(stats.workouts)} ${stats.workouts === 1 ? 'workout' : 'workouts'}`}
            note={`${formatSigned(stats.workoutsVsLastYear)} vs last yr`}
          />
          <StatTile
            icon="local-fire-department"
            label="Streak"
            value={`${stats.currentStreak}d`}
            note={`Longest: ${stats.bestStreak}d`}
          />
          <StatTile
            icon="emoji-events"
            label="Last PR"
            value={
              !recentPR
                ? '–'
                : recentPR.weightKg > 0
                  ? formatWeight(recentPR.weightKg, equipment.unit)
                  : `${recentPR.reps} ${recentPR.exercise.tracking === 'seconds' ? 'sec' : 'reps'}`
            }
            note={
              !recentPR
                ? 'Beat a past set'
                : recentPR.weightKg > 0
                  ? `${recentPR.exercise.name} × ${recentPR.reps}`
                  : recentPR.exercise.name
            }
          />
        </StatRow>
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
                day.isWorked && {
                  backgroundColor: theme.primary.base,
                  backgroundImage: `linear-gradient(180deg, ${theme.primary.bright}, ${theme.primary.base})`,
                },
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
      eyebrow={`${greeting} • ${formatShortDate(today)}`}
      title={name}
      leading={
        <Tap
          accessibilityLabel="Open profile"
          onPress={() => router.navigate('/profile')}
          style={[
            styles.avatar,
            {
              backgroundColor: theme.primary.base,
              backgroundImage: `linear-gradient(135deg, ${theme.secondary.base}, ${theme.primary.base})`,
            },
          ]}
        >
          <Txt variant="headlineMd" color={theme.primary.on}>
            {name[0].toUpperCase()}
          </Txt>
        </Tap>
      }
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

interface TomorrowPlanProps {
  /** Null if no split is selected. */
  session: ScheduledSession | null;
  /** The next training day after today, for when tomorrow is a rest day. */
  next: ScheduledSession | undefined;
}

/** What the split has planned for tomorrow. Only for reading: nothing can be logged early. */
function TomorrowPlan({ session, next }: TomorrowPlanProps) {
  const { exercises, theme } = useApp();
  const color = theme.primary.onContainer;
  if (!session) {
    return (
      <View>
        <Txt variant="headlineLg">No Split Selected</Txt>
        <Txt variant="labelMd" color={color}>
          Choose a workout split to see what comes next.
        </Txt>
      </View>
    );
  }

  const { day, date } = session;
  const sets = day.exercises.reduce((sum, item) => sum + item.sets, 0);
  return (
    <>
      <View>
        <Txt variant="labelMd" color={color}>
          {formatLongDate(date)}
        </Txt>
        <Txt variant="headlineLg">{day.name}</Txt>
        {!day.isRest && (
          <Txt variant="labelMd" color={color}>
            {formatMuscles(session.primaryMuscles, ', ')}
          </Txt>
        )}
      </View>
      <View style={styles.divider} />
      {day.isRest ? (
        <View style={styles.between}>
          <View style={styles.badge}>
            <Icon name="self-improvement" />
          </View>
          <View style={styles.grow}>
            <Txt variant="titleMd">No workout planned</Txt>
            {next && (
              <Txt variant="labelSm" color={color}>
                Next: {next.day.name}, {formatShortDate(next.date)}
              </Txt>
            )}
          </View>
        </View>
      ) : (
        <>
          <View style={styles.between}>
            <Txt variant="titleMd" style={styles.grow}>
              {day.exercises.length} {day.exercises.length === 1 ? 'exercise' : 'exercises'}
            </Txt>
            <Txt variant="titleMd">
              {sets} {sets === 1 ? 'set' : 'sets'}
            </Txt>
          </View>
          {day.exercises.map((item, i) => {
            const exercise = exercises.find(({ id }) => id === item.exerciseId);
            return (
              <View key={i} style={styles.between}>
                <Txt variant="labelMd" style={styles.grow}>
                  {exercise?.name}
                </Txt>
                <Txt variant="labelMd" color={color}>
                  {item.sets} × {item.reps}
                  {exercise?.tracking === 'seconds' ? ' sec' : ''}
                </Txt>
              </View>
            );
          })}
        </>
      )}
    </>
  );
}

interface ShortcutProps {
  icon: IconName;
  label: string;
  /** What it does, for screen readers. */
  hint: string;
  /** The settings page to open, unless `onPress` is given. */
  panel?: string;
  onPress?: () => void;
}

function Shortcut({ icon, label, hint, panel = '', onPress }: ShortcutProps) {
  const { primary } = useApp().theme;
  return (
    <Tap
      accessibilityLabel={hint}
      onPress={
        onPress ?? (() => router.push({ pathname: '/settings/[panel]', params: { panel } }))
      }
      style={styles.shortcut}
    >
      <View style={[styles.badge, styles.shortcutIcon]}>
        <Icon name={icon} size={22} color={primary.bright} />
      </View>
      <Txt variant="labelMd">{label}</Txt>
    </Tap>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: { gap: space.lg },
  plan: { gap: space.md },
  targets: { gap: space.md },
  divider: { height: 1, backgroundColor: colors.outlineStrong },
  badge: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outlineStrong,
    backgroundColor: colors.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcuts: { flexDirection: 'row' },
  shortcut: { flex: 1, alignItems: 'center', gap: space.sm },
  shortcutIcon: { width: 54, height: 54 },
  volume: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  between: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  baseline: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  week: { flexDirection: 'row', gap: 6 },
  day: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: space.md,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: colors.input,
  },
});
