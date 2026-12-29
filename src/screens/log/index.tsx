import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { Art } from '@/components/art';
import { Button } from '@/components/button';
import { Card, CardHeader, Panel } from '@/components/card';
import { Chevron } from '@/components/chevron';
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
  summarizeSets,
  trainsMuscle,
  updateProfile,
  WEIGHT_STEPS,
  type GhostSet,
} from '@/db/helpers';
import { MUSCLES, type Exercise } from '@/db/schema';
import { duration, easeOut } from '@/motion';
import { useApp, useQuery } from '@/state/app-state';
import { colors, radius, space } from '@/theme';
import {
  formatMuscles,
  formatNumber,
  formatShortDate,
  formatTick,
  formatVolume,
} from '@/utils/format';

import { RestBar } from './rest-bar';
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

/** Cards glide when one opens or closes. Browsers would stretch the text, so they don't get it. */
const REFLOW =
  Platform.OS === 'web'
    ? undefined
    : LinearTransition.duration(duration.slow).easing(easeOut);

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
    const entries: [number, GhostSet[]][] = [];
    for (const id of exerciseIds) entries.push([id, await getGhostSets(db, id, draft?.date)]);
    return new Map(entries);
  });

  const logged = useQuery(`logged-${draft?.date}-${draft?.title}`, async (db, today) => {
    const date = draft?.date ?? today;
    return (await getWorkouts(db, date, date)).find(({ title }) => title === draft?.title);
  });

  if (!isLoaded) return <Screen title="Log Workout">{null}</Screen>;

  const split = splits.find(({ id }) => id === (draft?.splitId ?? profile.activeSplitId));
  const isRestDay = split?.days.some((day) => day.isRest && day.name === draft?.title) ?? false;
  const byId = new Map(library.map((exercise) => [exercise.id, exercise]));

  const progress = countSets(draft?.exercises ?? []);
  const muscles = draft ? getMuscleProgress(draft, library) : [];
  const current = draft?.exercises.findIndex((item) => item.sets.some((set) => !set.locked)) ?? -1;
  const isOpen = (exerciseId: number, index: number) => openIds[exerciseId] ?? index === current;
  /** Drops the choice made by hand, so a finished exercise closes and the next one opens. */
  const moveOn = (exerciseId: number) =>
    setOpenIds(({ [exerciseId]: finished, ...others }) => others);
  const areAllOpen = draft?.exercises.every((item, i) => isOpen(item.exerciseId, i)) ?? false;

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
            {muscles.map(({ muscle, done, total }) => {
              const label = muscle ? MUSCLES[muscle].label : 'Full Body';
              const isDone = done === total;
              const isMine = (id: number) => trainsMuscle(byId.get(id), muscle);
              return (
                <View key={label} style={styles.muscleCell}>
                  <Tap
                    accessibilityLabel={
                      isDone
                        ? `${label}, all sets logged. Tap to undo`
                        : `Log all ${label} sets, ${total - done} left`
                    }
                    onPress={() =>
                      isDone ? actions.reopenAll(isMine) : actions.completeAll(isMine)
                    }
                    style={styles.muscle}
                  >
                    <View style={styles.muscleTop}>
                      <Art />
                      <Txt variant="titleMd" numberOfLines={1}>
                        {label}
                      </Txt>
                      <Txt variant="labelSm" color={theme.primary.onContainer}>
                        {done} / {total} sets
                      </Txt>
                    </View>
                    <View style={styles.muscleAction}>
                      <Icon
                        name={isDone ? 'check-circle' : 'done-all'}
                        size={16}
                        color={isDone ? colors.success : theme.primary.bright}
                      />
                      <Txt variant="labelSm" style={styles.grow}>
                        {isDone ? 'Logged' : `Log ${total - done}`}
                      </Txt>
                      {isDone && <Icon name="undo" size={16} color={colors.textMuted} />}
                    </View>
                  </Tap>
                </View>
              );
            })}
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
        if (!exercise) return null;
        const past = ghosts?.get(exercise.id) ?? [];
        const tickLabel = formatTick(benchTicks, item.benchTickId);
        const isExpanded = isOpen(item.exerciseId, exerciseIndex);
        const sets = countSets([item]);
        const isDone = sets.done === sets.total;
        const prCount = item.sets.filter(
          ({ entryId }) => entryId !== null && prs.has(entryId),
        ).length;
        const toggle = () => setOpenIds({ ...openIds, [item.exerciseId]: !isExpanded });
        return (
          <Animated.View key={`${item.exerciseId}-${exerciseIndex}`} layout={REFLOW}>
            <Card>
              <View style={styles.exerciseHeader}>
                <Tap
                  accessibilityLabel={`${exercise.name}, ${sets.done} of ${sets.total} sets logged`}
                  accessibilityState={{ expanded: isExpanded }}
                  onPress={toggle}
                  style={styles.grow}
                >
                  <Txt variant="titleLg">{exercise.name}</Txt>
                  <Txt variant="labelMd" color={colors.textMuted}>
                    {formatMuscles(exercise.primaryMuscles)}
                  </Txt>
                </Tap>
                <Tap
                  accessibilityLabel={`${isExpanded ? 'Hide' : 'Show'} sets of ${exercise.name}`}
                  onPress={toggle}
                  style={styles.toggle}
                >
                  <Chevron isOpen={isExpanded} size={22} />
                </Tap>
              </View>

              <View style={styles.exerciseBar}>
                <Chip
                  label={`${sets.done}/${sets.total} sets`}
                  tone={isDone ? 'success' : 'neutral'}
                  icon={isDone ? 'check' : undefined}
                />
                {prCount > 0 && (
                  <Chip
                    icon="emoji-events"
                    label={prCount === 1 ? 'PR' : `${prCount} PRs`}
                    tone="secondary"
                  />
                )}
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
                <View style={styles.grow} />
                {!isDone && (
                  <Chip
                    icon="done-all"
                    label="Log Sets"
                    tone="primary"
                    accessibilityLabel={`Log all sets of ${exercise.name}`}
                    onPress={() => {
                      moveOn(item.exerciseId);
                      actions.completeAll((_, index) => index === exerciseIndex);
                    }}
                  />
                )}
              </View>

              {!isExpanded && (
                <Panel>
                  <Txt variant="labelMd" color={colors.textMuted}>
                    {summarizeSets(exercise, item.sets, unit)}
                  </Txt>
                </Panel>
              )}

              {isExpanded && (
                <Animated.View entering={FadeIn.duration(duration.fast)} style={styles.sets}>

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
                        onCopyDown={
                          !set.locked &&
                          item.sets.some(
                            (other, j) =>
                              j > setIndex &&
                              !other.locked &&
                              (other.weightKg !== set.weightKg || other.reps !== set.reps),
                          )
                            ? () => actions.copyDown(exerciseIndex, setIndex)
                            : null
                        }
                        onComplete={() => {
                          if (sets.total - sets.done === 1) moveOn(item.exerciseId);
                          actions.complete(exerciseIndex, setIndex);
                        }}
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
                </Animated.View>
              )}
            </Card>
          </Animated.View>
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
  exerciseHeader: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  exerciseBar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  toggle: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outline,
    backgroundColor: colors.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sets: { gap: space.sm },
  // Lets the tiles scroll to the edge of the screen.
  // Makes up for the space around each tile, so the grid lines up with the cards.
  muscles: { flexDirection: 'row', flexWrap: 'wrap', margin: -4 },
  muscleCell: { width: `${100 / 3}%`, padding: 4 },
  muscle: {
    overflow: 'hidden',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.outlineStrong,
    backgroundColor: colors.input,
  },
  muscleTop: { gap: 2, padding: space.md, paddingBottom: 18, overflow: 'hidden' },
  muscleAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.md,
    paddingVertical: 10,
  },
  columns: { flexDirection: 'row', gap: space.sm, paddingHorizontal: 11 },
  repsColumn: { width: 56, textAlign: 'center' },
  actionsColumn: { width: 84, textAlign: 'center' },
  addSet: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 46,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outlineStrong,
  },
});
