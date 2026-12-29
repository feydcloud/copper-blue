import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card, CardHeader } from '@/components/card';
import { Chip, ChipRow } from '@/components/chip';
import { ExercisePicker } from '@/components/exercise-picker';
import { Gauge } from '@/components/gauge';
import { Icon } from '@/components/icon';
import { LogAll } from '@/components/log-all';
import { Screen } from '@/components/screen';
import { Segmented } from '@/components/segmented';
import { StatRow, StatTile } from '@/components/stat-tile';
import { Tap } from '@/components/tap';
import { Txt } from '@/components/text';
import {
  beatLastSet,
  countSets,
  getGhostSets,
  getMuscleProgress,
  getWorkouts,
  stepToDumbbell,
  stepWeight,
  trainsMuscle,
  updateProfile,
  WEIGHT_STEPS,
  type GhostSet,
} from '@/db/helpers';
import type { DraftSet, Exercise, MuscleId } from '@/db/schema';
import { useApp, useQuery } from '@/state/app-state';
import { colors, radius, space } from '@/theme';
import { formatNumber, formatShortDate, formatVolume } from '@/utils/format';
import { useStable } from '@/utils/use-stable';

import { ExerciseCard } from './exercise-card';
import { MuscleTile } from './muscle-tile';
import { RestBar } from './rest-bar';
import { useWorkoutDraft, type SaveStatus } from './use-workout-draft';

const STATUS_TEXT: Record<SaveStatus, string> = {
  ready: 'Auto-saved • Session Recovery active',
  unsaved: 'Saving…',
  saved: 'Saved just now • Session Recovery active',
  locked: 'Set locked • Auto-saved',
  editing: 'Editing set • Check it off to log it',
  failed: 'Not saved yet • Trying again',
};

const REST_OPTIONS = [
  { value: 0, label: 'Off' },
  { value: 60, label: '1:00' },
  { value: 90, label: '1:30' },
  { value: 120, label: '2:00' },
  { value: 180, label: '3:00' },
] as const;

/** Snap to the weights in "My 2 Dumbbells" instead of moving by a fixed step. */
const RACK = 'rack';

export function Log() {
  const { equipment, exercises: library, splits, profile, theme, run } = useApp();
  const { unit, dumbbellsKg, benchTicks } = equipment;
  const { draft, isLoaded, prs, status, canUndo, restStartedAt, ...actions } = useWorkoutDraft();
  const [stepIndex, setStepIndex] = useState<number | typeof RACK>(1);

  /** Exercises opened or closed by hand. Otherwise only the first unfinished one is open. */
  const [openIds, setOpenIds] = useState<Record<number, boolean>>({});

  // "Adjust Workout" on Home sends a new `adjust` value each time, to open the panel.
  const { adjust } = useLocalSearchParams<{ adjust?: string }>();
  const [lastAdjust, setLastAdjust] = useState<string>();
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  if (adjust !== lastAdjust) {
    setLastAdjust(adjust);
    setIsPanelOpen(true);
  }

  const exerciseIds = draft?.exercises.map((item) => item.exerciseId) ?? [];
  const ghosts = useQuery(`ghosts-${draft?.date}-${exerciseIds.join()}`, async (db) => {
    const sets: Record<number, GhostSet[]> = {};
    for (const id of exerciseIds) sets[id] = await getGhostSets(db, id, draft?.date);
    return sets;
  });

  const logged = useQuery(`logged-${draft?.date}-${draft?.title}`, async (db, today) => {
    const date = draft?.date ?? today;
    return (await getWorkouts(db, date, date)).find(({ title }) => title === draft?.title);
  });

  const byId = new Map(library.map((exercise) => [exercise.id, exercise]));

  /** Drops the choice made by hand, so a finished exercise closes and the next one opens. */
  const moveOn = (exerciseId: number) =>
    setOpenIds(({ [exerciseId]: finished, ...others }) => others);

  function getNextWeight(exercise: Exercise, weightKg: number, direction: 1 | -1): number {
    if (stepIndex !== RACK) {
      return stepWeight(weightKg, direction * WEIGHT_STEPS[unit][stepIndex], unit);
    }
    const next = stepToDumbbell(weightKg, direction, dumbbellsKg);
    // Added weight is optional on bodyweight exercises, so they can go below the lightest pair.
    return next === weightKg && direction === -1 && exercise.equipment === 'bodyweight' ? 0 : next;
  }

  const exerciseActions = useStable({
    toggle: (exerciseId: number, isExpanded: boolean) =>
      setOpenIds((ids) => ({ ...ids, [exerciseId]: !isExpanded })),
    nextTick: (exerciseIndex: number) => {
      const current = benchTicks.findIndex(
        ({ id }) => id === draft?.exercises[exerciseIndex].benchTickId,
      );
      actions.setBenchTick(exerciseIndex, benchTicks[(current + 1) % benchTicks.length].id);
    },
    logExercise: (exerciseIndex: number) => {
      const item = draft?.exercises[exerciseIndex];
      if (item) moveOn(item.exerciseId);
      actions.completeAll((_, index) => index === exerciseIndex);
    },
    toggleMuscle: (muscle: MuscleId | null, isDone: boolean) => {
      const isMine = (id: number) => trainsMuscle(byId.get(id), muscle);
      if (isDone) actions.reopenAll(isMine);
      else actions.completeAll(isMine);
    },
    step: (exerciseIndex: number, setIndex: number, direction: 1 | -1) => {
      const item = draft?.exercises[exerciseIndex];
      const exercise = item && byId.get(item.exerciseId);
      if (!exercise) return;
      const { weightKg } = item.sets[setIndex];
      actions.updateSet(exerciseIndex, setIndex, {
        weightKg: getNextWeight(exercise, weightKg, direction),
      });
    },
    beatLast: (exerciseIndex: number, setIndex: number, toBeat: GhostSet | DraftSet) => {
      const exercise = byId.get(draft?.exercises[exerciseIndex].exerciseId ?? -1);
      if (!exercise) return;
      actions.updateSet(exerciseIndex, setIndex, beatLastSet(toBeat, exercise, dumbbellsKg));
    },
    completeSet: (exerciseIndex: number, setIndex: number) => {
      const item = draft?.exercises[exerciseIndex];
      if (item?.sets.filter((set) => !set.locked).length === 1) moveOn(item.exerciseId);
      actions.complete(exerciseIndex, setIndex);
    },
    addSet: actions.addSet,
    updateSet: actions.updateSet,
    copyDown: actions.copyDown,
    reopen: actions.reopen,
    deleteSet: actions.deleteSet,
  });

  if (!isLoaded) return <Screen title="Log Workout">{null}</Screen>;

  const split = splits.find(({ id }) => id === (draft?.splitId ?? profile.activeSplitId));
  const isRestDay = split?.days.some((day) => day.isRest && day.name === draft?.title) ?? false;
  const progress = countSets(draft?.exercises ?? []);
  const muscles = draft ? getMuscleProgress(draft, library) : [];
  const current = draft?.exercises.findIndex((item) => item.sets.some((set) => !set.locked)) ?? -1;
  const isOpen = (exerciseId: number, index: number) => openIds[exerciseId] ?? index === current;
  const areAllOpen = draft?.exercises.every((item, i) => isOpen(item.exerciseId, i)) ?? false;

  return (
    <Screen
      eyebrow={split?.name ?? 'No Split Selected'}
      title={draft?.title ?? 'Log Workout'}
      trailing={
        <Button
          icon="tune"
          label="Adjust"
          onPress={() => setIsPanelOpen(!isPanelOpen)}
        />
      }
      overlay={
        restStartedAt !== null &&
        profile.restSeconds > 0 && (
          <RestBar
            key={restStartedAt}
            startedAt={restStartedAt}
            seconds={profile.restSeconds}
            onClose={actions.stopRest}
          />
        )
      }
    >
      <View style={styles.status}>
        <View
          style={[
            styles.dot,
            { backgroundColor: status === 'failed' ? colors.error : colors.success },
          ]}
        />
        <Txt
          variant="labelSm"
          color={colors.textMuted}
          accessibilityLiveRegion="polite"
          style={styles.grow}
        >
          {STATUS_TEXT[status]}
        </Txt>
        {draft && (
          <Txt variant="labelSm" color={colors.textMuted}>
            {formatShortDate(draft.date)}
          </Txt>
        )}
      </View>

      {isPanelOpen && (
        <Card>
          <CardHeader title="Switch Today’s Session">
            <Tap
              accessibilityRole="link"
              hitSlop={10}
              onPress={() =>
                split
                  ? router.push({ pathname: '/split/[id]', params: { id: split.id } })
                  : router.push({ pathname: '/settings/[panel]', params: { panel: 'split' } })
              }
            >
              <Txt variant="labelMd" color={theme.primary.bright}>
                Edit in Settings
              </Txt>
            </Tap>
          </CardHeader>
          <ChipRow>
            {split?.days
              .filter((day, i, days) => days.findIndex(({ name }) => name === day.name) === i)
              .map((day) => (
                <Chip
                  key={day.id}
                  label={day.name}
                  tone={day.name === draft?.title ? 'primary' : 'neutral'}
                  selected={day.name === draft?.title}
                  onPress={() => {
                    if (day.name !== draft?.title) actions.switchSession(day.id);
                  }}
                />
              ))}
          </ChipRow>
          {draft && (
            <>
              <Txt variant="labelSm" color={colors.textMuted}>
                Quick-Add Exercise
              </Txt>
              <ExercisePicker addedIds={exerciseIds} onAdd={actions.addExercise} />
            </>
          )}
          <Txt variant="labelSm" color={colors.textMuted}>
            Rest Timer
          </Txt>
          <Segmented<number>
            label="Rest between sets"
            options={REST_OPTIONS}
            value={profile.restSeconds}
            onChange={(restSeconds) => run((db) => updateProfile(db, { restSeconds }))}
          />
        </Card>
      )}

      {draft?.exercises.length === 0 && (
        <Card style={styles.rest}>
          <Icon
            name={isRestDay ? 'self-improvement' : 'fitness-center'}
            size={36}
            color={theme.secondary.bright}
          />
          <Txt variant="headlineMd">{isRestDay ? 'Active Recovery Day' : 'No Exercises Yet'}</Txt>
          <Txt color={colors.textMuted} style={styles.center}>
            {isRestDay
              ? 'Let your primary muscle groups recover. Focus on light mobility, hydration, and sleep.'
              : 'Add some for today with Adjust, or add them to this day in your split.'}
          </Txt>
        </Card>
      )}

      {draft && draft.exercises.length > 0 && (
        <Card>
          <Gauge
            value={progress.done}
            max={progress.total}
            marks={[0, progress.total]}
            caption="Sets Logged"
            accessibilityLabel={`${progress.done} of ${progress.total} sets logged`}
          />
          <StatRow>
            <StatTile
              icon="fitness-center"
              label="Volume"
              value={formatVolume(logged?.totals.volumeKg ?? 0, unit)}
            />
            <StatTile icon="repeat" label="Reps" value={formatNumber(logged?.totals.reps ?? 0)} />
            <StatTile icon="schedule" label="Time" value={`${logged?.durationMinutes ?? 0} min`} />
          </StatRow>
          <LogAll
            open={progress.total - progress.done}
            onLog={() => actions.completeAll()}
            onUndo={canUndo ? actions.undoAll : undefined}
          />
        </Card>
      )}

      {muscles.length > 0 && (
        <View style={styles.throttle}>
          <CardHeader title="Log by Muscle">
            <Txt variant="labelMd" color={theme.primary.bright}>
              {muscles.filter(({ done, total }) => done === total).length} / {muscles.length} logged
            </Txt>
          </CardHeader>
          <View style={styles.muscles}>
            {muscles.map(({ muscle, done, total }) => (
              <MuscleTile
                key={muscle ?? 'full-body'}
                muscle={muscle}
                done={done}
                total={total}
                onToggle={exerciseActions.toggleMuscle}
              />
            ))}
          </View>
        </View>
      )}

      {draft && draft.exercises.length > 0 && (
        <View style={styles.throttle}>
          <View style={styles.throttleLabel}>
            <Icon name="swipe" size={16} color={theme.primary.bright} />
            <Txt variant="labelSm" color={colors.textMuted}>
              Weight Throttle
            </Txt>
          </View>
          <Segmented<number | typeof RACK>
            label="Weight step size"
            value={stepIndex}
            onChange={setStepIndex}
            options={[
              ...WEIGHT_STEPS[unit].map((step, i) => ({ value: i, label: `${step} ${unit}` })),
              { value: RACK, label: 'My DBs' },
            ]}
          />
        </View>
      )}

      {draft && draft.exercises.length > 1 && (
        <CardHeader title="Exercises">
          <Tap
            hitSlop={10}
            onPress={() =>
              setOpenIds(
                Object.fromEntries(draft.exercises.map((item) => [item.exerciseId, !areAllOpen])),
              )
            }
          >
            <Txt variant="labelMd" color={theme.primary.bright}>
              {areAllOpen ? 'Collapse All' : 'Expand All'}
            </Txt>
          </Tap>
        </CardHeader>
      )}

      {draft?.exercises.map((item, exerciseIndex) => {
        const exercise = byId.get(item.exerciseId);
        return (
          exercise && (
            <ExerciseCard
              key={`${item.exerciseId}-${exerciseIndex}`}
              item={item}
              exerciseIndex={exerciseIndex}
              exercise={exercise}
              past={ghosts?.[exercise.id]}
              prs={prs}
              isExpanded={isOpen(item.exerciseId, exerciseIndex)}
              actions={exerciseActions}
            />
          )
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  center: { textAlign: 'center' },
  status: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  dot: { width: 8, height: 8, borderRadius: radius.full },
  rest: { alignItems: 'center', paddingVertical: space.xl },
  throttle: { gap: space.sm },
  throttleLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  // Makes up for the space around each tile, so the grid lines up with the cards.
  muscles: { flexDirection: 'row', flexWrap: 'wrap', margin: -4 },
});
