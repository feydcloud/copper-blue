import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Body, { type Slug } from 'react-native-body-highlighter';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Button } from '@/components/button';
import { Card, CardHeader, Panel } from '@/components/card';
import { Chip, ChipRow } from '@/components/chip';
import { ProgressBar } from '@/components/progress-bar';
import { Screen } from '@/components/screen';
import { Segmented } from '@/components/segmented';
import { Txt } from '@/components/text';
import {
  getDiagramRegions,
  getMusclesForSlug,
  getMuscleStatuses,
  updateProfile,
  type MuscleStatus,
} from '@/db/helpers';
import { MUSCLES, type MuscleId } from '@/db/schema';
import { useApp, useQuery } from '@/state/app-state';
import { colors, radius, space } from '@/theme';
import { formatMonthDay, formatVolume } from '@/utils/format';
import { tick } from '@/utils/haptics';

const SIDES = [
  { value: 'front', label: 'Front' },
  { value: 'back', label: 'Back' },
] as const;
const MODELS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
] as const;

/** Every region, because the diagram draws the ones it gets no color for in its own gray. */
const ALL_SLUGS: Slug[] = [
  'abs',
  'adductors',
  'ankles',
  'biceps',
  'calves',
  'chest',
  'deltoids',
  'feet',
  'forearm',
  'gluteal',
  'hair',
  'hamstring',
  'hands',
  'head',
  'knees',
  'lower-back',
  'neck',
  'obliques',
  'quadriceps',
  'tibialis',
  'trapezius',
  'triceps',
  'upper-back',
];

export function Muscle() {
  const { profile, theme, run } = useApp();
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [selected, setSelected] = useState<MuscleId>('chest');
  const statuses = useQuery('muscles', (db) => getMuscleStatuses(db));

  const onThisSide = [
    ...new Set(
      Object.values(MUSCLES)
        .flatMap(({ slug }) => getMusclesForSlug(slug, side))
        .filter((muscle) => MUSCLES[muscle].view === side || isOnBothSides(muscle)),
    ),
  ];
  const selectedSlug = MUSCLES[selected].slug;
  const siblings = getMusclesForSlug(selectedSlug, side);

  function changeSide(next: 'front' | 'back') {
    setSide(next);
    const stays = MUSCLES[selected].view === next || isOnBothSides(selected);
    if (!stays) setSelected(next === 'front' ? 'chest' : 'lats');
  }

  /** Several muscles can share one region, so tapping it again moves on to the next one. */
  function pressRegion(slug: string | undefined) {
    const region = Object.values(MUSCLES).find((muscle) => muscle.slug === slug);
    if (!region) return;
    const muscles = getMusclesForSlug(region.slug, side);
    tick();
    setSelected(muscles[(muscles.indexOf(selected) + 1) % muscles.length]);
  }

  const regions = getDiagramRegions(statuses ?? [], side);
  const bodyData = ALL_SLUGS.map((slug) => {
    const status = regions.find((region) => region.slug === slug)?.status;
    return {
      slug,
      color:
        status === 'today'
          ? theme.secondary.base
          : status === 'week'
            ? theme.primary.base
            : slug === 'hair'
              ? colors.textFaint
              : colors.raised,
      ...(slug === selectedSlug && { styles: { stroke: colors.text, strokeWidth: 4 } }),
    };
  });

  return (
    <Screen
      eyebrow="Copper Blue • Anatomy"
      title="Muscle Tracking"
      trailing={
        <Button
          icon="tune"
          label="Settings"
          onPress={() =>
            router.push({ pathname: '/settings/[panel]', params: { panel: 'targets' } })
          }
        />
      }
    >
      <Card>
        <View style={styles.legend}>
          <Legend color={theme.secondary.base} label="Today" />
          <Legend color={theme.primary.base} label="This Week" />
          <Legend color={colors.raised} label="Rested" />
        </View>
        <View style={styles.toggles}>
          <View style={styles.grow}>
            <Segmented label="Side of the body" options={SIDES} value={side} onChange={changeSide} />
          </View>
          <View style={styles.grow}>
            <Segmented
              label="Anatomy model"
              options={MODELS}
              value={profile.anatomyModel}
              onChange={(anatomyModel) => run((db) => updateProfile(db, { anatomyModel }))}
            />
          </View>
        </View>
        <View style={styles.body}>
          <Body
            data={bodyData}
            side={side}
            gender={profile.anatomyModel}
            scale={1.15}
            border={colors.textFaint}
            defaultFill={colors.raised}
            onBodyPartPress={(part) => pressRegion(part.slug)}
          />
        </View>
        <ChipRow>
          {onThisSide.map((muscle) => {
            const status = statuses?.find((item) => item.muscle === muscle);
            return (
              <Chip
                key={muscle}
                label={MUSCLES[muscle].label}
                icon={muscle === selected ? 'check' : undefined}
                selected={muscle === selected}
                tone={
                  status?.workedToday ? 'secondary' : status?.workedThisWeek ? 'primary' : 'neutral'
                }
                onPress={() => setSelected(muscle)}
              />
            );
          })}
        </ChipRow>
      </Card>

      {statuses && (
        <Animated.View key={selected} entering={FadeInDown.duration(220)}>
          <MuscleDetail
            status={statuses.find((status) => status.muscle === selected)!}
            sharedWith={siblings.filter((muscle) => muscle !== selected)}
          />
        </Animated.View>
      )}
    </Screen>
  );
}

/** Muscles the diagram draws on the front and the back. */
function isOnBothSides(muscle: MuscleId): boolean {
  return ['traps', 'side_delts', 'triceps', 'forearms', 'calves'].includes(muscle);
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Txt variant="labelSm" color={colors.textMuted}>
        {label}
      </Txt>
    </View>
  );
}

function MuscleDetail({ status, sharedWith }: { status: MuscleStatus; sharedWith: MuscleId[] }) {
  const { equipment, today, theme } = useApp();
  const { unit } = equipment;
  const { recoveryPercent: recovery, recoveryTrend, lastTrained } = status;
  const isReady = recovery >= 70;
  const change = recovery - recoveryTrend[0];

  return (
    <Card>
      <CardHeader title={MUSCLES[status.muscle].label}>
        <Chip
          label={isReady ? `${recovery}% Ready` : `${recovery}% Recovered`}
          tone={isReady ? 'success' : 'secondary'}
        />
      </CardHeader>
      {sharedWith.length > 0 && (
        <Txt variant="labelSm" color={colors.textFaint}>
          Shares this area of the diagram with{' '}
          {sharedWith.map((muscle) => MUSCLES[muscle].label).join(' and ')}.
        </Txt>
      )}
      <View style={styles.toggles}>
        <Panel style={styles.grow}>
          <Txt variant="labelSm" color={colors.textMuted}>
            Primary / Secondary
          </Txt>
          <Txt variant="labelLg">
            {formatVolume(status.primaryVolumeKg, unit)} /{' '}
            {formatVolume(status.secondaryVolumeKg, unit)}
          </Txt>
          <Txt variant="labelSm" color={colors.textFaint}>
            {status.weeklySets} {status.weeklySets === 1 ? 'set' : 'sets'} this week
          </Txt>
        </Panel>
        <Panel style={styles.grow}>
          <Txt variant="labelSm" color={colors.textMuted}>
            Last Trained
          </Txt>
          <Txt variant="labelLg">
            {!lastTrained
              ? 'Not yet'
              : lastTrained === today
                ? `Today • ${formatMonthDay(lastTrained)}`
                : formatMonthDay(lastTrained)}
          </Txt>
        </Panel>
      </View>
      <Panel>
        <View style={styles.legend}>
          <Txt variant="labelSm" color={colors.textMuted} style={styles.grow}>
            7-Day Recovery Trend (estimate)
          </Txt>
          <Txt variant="labelSm" color={change < 0 ? theme.secondary.bright : colors.success}>
            {change > 0 ? '+' : ''}
            {change}%
          </Txt>
        </View>
        <View
          accessible
          accessibilityLabel={`Recovery over 7 days: ${recoveryTrend.join(', ')} percent`}
          style={styles.trend}
        >
          {recoveryTrend.map((value, i) => (
            <View key={i} style={styles.trendColumn}>
              <View
                style={{
                  height: `${Math.max(4, value)}%`,
                  borderRadius: 4,
                  backgroundColor: i === 6 ? theme.primary.base : theme.primary.container,
                }}
              />
            </View>
          ))}
        </View>
        <ProgressBar percent={recovery} color={isReady ? colors.success : theme.secondary.base} />
      </Panel>
      <View style={styles.exercises}>
        <Txt variant="labelSm" color={colors.textMuted}>
          Exercises Hitting This Muscle (7 days)
        </Txt>
        <Txt>
          {status.recentExercises
            .map(({ name, benchTick }) =>
              benchTick === null ? name : `${name} (Tick ${benchTick})`,
            )
            .join(', ') || 'None in the last 7 days.'}
        </Txt>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: radius.full },
  toggles: { flexDirection: 'row', gap: space.sm },
  // The drawing has empty space above the head and below the feet.
  body: { alignItems: 'center', marginVertical: -space.lg },
  trend: { flexDirection: 'row', height: 56, gap: 6 },
  trendColumn: { flex: 1, justifyContent: 'flex-end' },
  exercises: { gap: 4 },
});
