import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Body, { type Slug } from 'react-native-body-highlighter';

import { Button } from '@/components/button';
import { Card, CardHeader, Panel } from '@/components/card';
import { Chip, ChipRow } from '@/components/chip';
import { Gauge } from '@/components/gauge';
import { Screen } from '@/components/screen';
import { Segmented } from '@/components/segmented';
import { StatRow, StatTile } from '@/components/stat-tile';
import { Txt } from '@/components/text';
import {
  completeTodaysSets,
  countSets,
  getCurrentDraft,
  getDiagramRegions,
  getLoggedIds,
  getMusclesForSlug,
  getMuscleStatuses,
  reopenSets,
  trainsMuscle,
  updateProfile,
  type MuscleStatus,
} from '@/db/helpers';
import { MUSCLES, type MuscleId } from '@/db/schema';
import { useApp, useQuery } from '@/state/app-state';
import { colors, radius, space } from '@/theme';
import { formatBulkLog, formatBulkUndo, formatMonthDay, formatVolume } from '@/utils/format';
import { celebrate, thud, tick } from '@/utils/haptics';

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
  const data = useQuery('muscles', async (db, date) => ({
    statuses: await getMuscleStatuses(db),
    draft: await getCurrentDraft(db, date),
  }));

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

  const header = { eyebrow: 'Copper Blue • Anatomy', title: 'Muscle Tracking' };
  if (!data) return <Screen {...header}>{null}</Screen>;
  const { statuses, draft } = data;

  const regions = getDiagramRegions(statuses, side);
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
      {...header}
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
            const status = statuses.find((item) => item.muscle === muscle);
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

      <MuscleDetail
        draft={draft}
        status={statuses.find((status) => status.muscle === selected)!}
        sharedWith={siblings.filter((muscle) => muscle !== selected)}
      />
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

interface MuscleDetailProps {
  draft: Awaited<ReturnType<typeof getCurrentDraft>>;
  status: MuscleStatus;
  sharedWith: MuscleId[];
}

function MuscleDetail({ draft, status, sharedWith }: MuscleDetailProps) {
  const { equipment, exercises, today, theme, run, showMessage } = useApp();
  const { unit } = equipment;
  const isMine = (id: number) =>
    trainsMuscle(
      exercises.find((exercise) => exercise.id === id),
      status.muscle,
    );
  const sets = countSets(draft?.exercises.filter((item) => isMine(item.exerciseId)) ?? []);
  const open = sets.total - sets.done;
  const { recoveryPercent: recovery, recoveryTrend, lastTrained } = status;
  const isReady = recovery >= 70;
  const change = recovery - recoveryTrend[0];

  async function logMuscle() {
    const result = await run((db) => completeTodaysSets(db, today, isMine));
    if (!result || result.entryIds.length === 0) return;
    if (result.prs > 0) celebrate();
    else thud();
    showMessage(formatBulkLog(result));
  }

  async function undoMuscle() {
    const entryIds = draft ? getLoggedIds(draft, isMine) : [];
    await run((db) => reopenSets(db, entryIds, today));
    showMessage(formatBulkUndo(entryIds.length));
  }

  return (
    <Card>
      <CardHeader title={MUSCLES[status.muscle].label}>
        <Chip
          label={isReady ? 'Ready to Train' : 'Still Recovering'}
          tone={isReady ? 'success' : 'secondary'}
        />
      </CardHeader>
      <Gauge
        value={recovery}
        max={100}
        marks={[0, 25, 50, 75, 100]}
        caption="% Recovered"
        accessibilityLabel={`${recovery} percent recovered`}
      />
      {open > 0 && (
        <Button
          kind="primary"
          icon="done-all"
          label={`Log ${open} ${MUSCLES[status.muscle].label} ${open === 1 ? 'Set' : 'Sets'} Today`}
          onPress={logMuscle}
        />
      )}
      {open === 0 && sets.done > 0 && (
        <Button
          icon="undo"
          label={`Undo ${sets.done} Logged ${sets.done === 1 ? 'Set' : 'Sets'}`}
          onPress={undoMuscle}
        />
      )}
      {sharedWith.length > 0 && (
        <Txt variant="labelSm" color={colors.textFaint}>
          Shares this area of the diagram with{' '}
          {sharedWith.map((muscle) => MUSCLES[muscle].label).join(' and ')}.
        </Txt>
      )}
      <StatRow>
        <StatTile
          icon="fitness-center"
          label="Primary"
          value={formatVolume(status.primaryVolumeKg, unit)}
          note={`+ ${formatVolume(status.secondaryVolumeKg, unit)} secondary`}
        />
        <StatTile
          icon="repeat"
          label="This Week"
          value={`${status.weeklySets} ${status.weeklySets === 1 ? 'set' : 'sets'}`}
        />
        <StatTile
          icon="event"
          label="Last Trained"
          value={
            !lastTrained
              ? 'Not yet'
              : lastTrained === today
                ? 'Today'
                : formatMonthDay(lastTrained)
          }
        />
      </StatRow>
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
