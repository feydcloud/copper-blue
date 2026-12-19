import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card, CardHeader } from '@/components/card';
import { Chip, ChipRow } from '@/components/chip';
import { ExercisePicker } from '@/components/exercise-picker';
import { Icon } from '@/components/icon';
import { Screen } from '@/components/screen';
import { Segmented } from '@/components/segmented';
import { Tap } from '@/components/tap';
import { Txt } from '@/components/text';
import {
  beatLastSet,
  getGhostSets,
  stepToDumbbell,
  stepWeight,
  WEIGHT_STEPS,
  type GhostSet,
} from '@/db/helpers';
import type { Exercise } from '@/db/schema';
import { useApp, useQuery } from '@/state/app-state';
import { colors, radius, space } from '@/theme';
import { formatMuscles, formatShortDate, formatTick } from '@/utils/format';

import { SetRow } from './set-row';
import { useWorkoutDraft, type SaveStatus } from './use-workout-draft';

const STATUS_TEXT: Record<SaveStatus, string> = {
  ready: 'Auto-saved • Session Recovery active',
  unsaved: 'Saving…',
  saved: 'Saved just now • Session Recovery active',
  locked: 'Set locked • Auto-saved',
  editing: 'Editing set • Check it off to log it',
  failed: 'Not saved yet • Trying again',
};

/** Snap to the weights in "My 2 Dumbbells" instead of moving by a fixed step. */
const RACK = 'rack';

export function Log() {
  const { equipment, exercises: library, splits, profile, theme } = useApp();
  const { unit, dumbbellsKg, benchTicks } = equipment;
  const { draft, isLoaded, prs, status, ...actions } = useWorkoutDraft();
  const [stepIndex, setStepIndex] = useState<number | typeof RACK>(1);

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
    const entries: [number, GhostSet[]][] = [];
    for (const id of exerciseIds) entries.push([id, await getGhostSets(db, id, draft?.date)]);
    return new Map(entries);
  });

  if (!isLoaded) return <Screen title="Log Workout">{null}</Screen>;

  const split = splits.find(({ id }) => id === (draft?.splitId ?? profile.activeSplitId));
  const isRestDay = split?.days.some((day) => day.isRest && day.name === draft?.title) ?? false;
  const byId = new Map(library.map((exercise) => [exercise.id, exercise]));

  function getNextWeight(exercise: Exercise, weightKg: number, direction: 1 | -1): number {
    if (stepIndex !== RACK) {
      return stepWeight(weightKg, direction * WEIGHT_STEPS[unit][stepIndex], unit);
    }
    const next = stepToDumbbell(weightKg, direction, dumbbellsKg);
    // Added weight is optional on bodyweight exercises, so they can go below the lightest pair.
    return next === weightKg && direction === -1 && exercise.equipment === 'bodyweight' ? 0 : next;
  }

  function cycleTick(exerciseIndex: number, currentId: string | null) {
    const current = benchTicks.findIndex((tick) => tick.id === currentId);
    actions.setBenchTick(exerciseIndex, benchTicks[(current + 1) % benchTicks.length].id);
  }

  return (
    <Screen
      eyebrow={split?.name ?? 'No Split Selected'}
      title={draft?.title ?? 'Log Workout'}
      trailing={
        <Button
          icon="swap-horiz"
          label="Switch/Edit"
          onPress={() => setIsPanelOpen(!isPanelOpen)}
        />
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
              : 'Add some for today with Switch/Edit, or add them to this day in your split.'}
          </Txt>
        </Card>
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

      {draft?.exercises.map((item, exerciseIndex) => {
        const exercise = byId.get(item.exerciseId);
        if (!exercise) return null;
        const past = ghosts?.get(exercise.id) ?? [];
        const tickLabel = formatTick(benchTicks, item.benchTickId);
        return (
          <Card key={`${item.exerciseId}-${exerciseIndex}`}>
            <View style={styles.exerciseHeader}>
              <View style={styles.grow}>
                <Txt variant="titleLg" accessibilityRole="header">
                  {exercise.name}
                </Txt>
                <Txt variant="labelMd" color={colors.textMuted}>
                  {formatMuscles(exercise.primaryMuscles)}
                </Txt>
              </View>
              {tickLabel ? (
                <Chip
                  label={tickLabel}
                  tone="primary"
                  accessibilityLabel={`Bench angle, ${tickLabel}. Tap for the next angle`}
                  onPress={() => cycleTick(exerciseIndex, item.benchTickId)}
                />
              ) : (
                exercise.setup && <Chip label={exercise.setup} />
              )}
            </View>

            <View style={styles.columns}>
              <Txt variant="labelSm" color={colors.textFaint} style={styles.grow}>
                {exercise.equipment === 'dumbbell' ? `Dumbbell (${unit})` : `Added (${unit})`}
              </Txt>
              <Txt variant="labelSm" color={colors.textFaint} style={styles.repsColumn}>
                {exercise.tracking === 'seconds' ? 'Sec' : 'Reps'}
              </Txt>
              <Txt variant="labelSm" color={colors.textFaint} style={styles.actionsColumn}>
                Actions
              </Txt>
            </View>

            {item.sets.map((set, setIndex) => {
              const ghost = past.at(setIndex);
              const toBeat = ghost ?? past.at(-1) ?? (setIndex > 0 ? item.sets[setIndex - 1] : null);
              return (
                <SetRow
                  key={setIndex}
                  number={setIndex + 1}
                  exercise={exercise}
                  set={set}
                  ghost={ghost}
                  pr={set.entryId === null ? undefined : prs.get(set.entryId)}
                  onBeatLast={
                    toBeat &&
                    (() =>
                      actions.updateSet(
                        exerciseIndex,
                        setIndex,
                        beatLastSet(toBeat, exercise, dumbbellsKg),
                      ))
                  }
                  onStep={(direction) =>
                    actions.updateSet(exerciseIndex, setIndex, {
                      weightKg: getNextWeight(exercise, set.weightKg, direction),
                    })
                  }
                  onChange={(patch) => actions.updateSet(exerciseIndex, setIndex, patch)}
                  onComplete={() => actions.complete(exerciseIndex, setIndex)}
                  onReopen={() => actions.reopen(exerciseIndex, setIndex)}
                  onDelete={() => actions.deleteSet(exerciseIndex, setIndex)}
                />
              );
            })}

            <Tap
              accessibilityLabel={`Add set to ${exercise.name}`}
              onPress={() => actions.addSet(exerciseIndex)}
              style={styles.addSet}
            >
              <Icon name="add" size={18} color={theme.primary.bright} />
              <Txt variant="labelMd" color={theme.primary.bright}>
                Add Set
              </Txt>
            </Tap>
          </Card>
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
  exerciseHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  columns: { flexDirection: 'row', gap: space.sm, paddingHorizontal: 11 },
  repsColumn: { width: 56, textAlign: 'center' },
  actionsColumn: { width: 84, textAlign: 'center' },
  addSet: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 42,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.outline,
    backgroundColor: colors.panel,
  },
});
