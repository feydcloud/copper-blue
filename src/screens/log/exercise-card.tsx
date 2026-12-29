import { memo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { Card, Panel } from '@/components/card';
import { Chevron } from '@/components/chevron';
import { Chip } from '@/components/chip';
import { Icon } from '@/components/icon';
import { Tap } from '@/components/tap';
import { Txt } from '@/components/text';
import { countSets, summarizeSets, type DraftExercise, type GhostSet } from '@/db/helpers';
import type { DraftSet, Exercise, PRRecord } from '@/db/schema';
import { duration, easeOut } from '@/motion';
import { useApp } from '@/state/app-state';
import { colors, radius, space } from '@/theme';
import { formatMuscles, formatTick } from '@/utils/format';

import { SetRow } from './set-row';

/** Cards glide when one opens or closes. Browsers would stretch the text, so they don't get it. */
const REFLOW =
  Platform.OS === 'web'
    ? undefined
    : LinearTransition.duration(duration.slow).easing(easeOut);

/** Everything a card and its rows can do. Has to stay the same object, see `useStable`. */
export interface ExerciseActions {
  toggle: (exerciseId: number, isExpanded: boolean) => void;
  nextTick: (exerciseIndex: number) => void;
  logExercise: (exerciseIndex: number) => void;
  addSet: (exerciseIndex: number) => void;
  step: (exerciseIndex: number, setIndex: number, direction: 1 | -1) => void;
  beatLast: (exerciseIndex: number, setIndex: number, toBeat: GhostSet | DraftSet) => void;
  updateSet: (exerciseIndex: number, setIndex: number, patch: Partial<DraftSet>) => void;
  copyDown: (exerciseIndex: number, setIndex: number) => void;
  completeSet: (exerciseIndex: number, setIndex: number) => void;
  reopen: (exerciseIndex: number, setIndex: number) => void;
  deleteSet: (exerciseIndex: number, setIndex: number) => void;
}

interface Props {
  item: DraftExercise;
  exerciseIndex: number;
  exercise: Exercise;
  /** The sets from the last session with this exercise. */
  past: GhostSet[] | undefined;
  prs: Map<number, PRRecord>;
  isExpanded: boolean;
  actions: ExerciseActions;
}

/** One exercise of today's workout. Only drawn again when something about it changes. */
export const ExerciseCard = memo(function ExerciseCard({
  item,
  exerciseIndex,
  exercise,
  past,
  prs,
  isExpanded,
  actions,
}: Props) {
  const { equipment, theme } = useApp();
  const { unit, benchTicks } = equipment;
  const tickLabel = formatTick(benchTicks, item.benchTickId);
  const sets = countSets([item]);
  const isDone = sets.done === sets.total;
  const prCount = item.sets.filter(({ entryId }) => entryId !== null && prs.has(entryId)).length;
  const toggle = () => actions.toggle(item.exerciseId, isExpanded);
  return (
    <Animated.View layout={REFLOW}>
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
              onPress={() => actions.nextTick(exerciseIndex)}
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
              onPress={() => actions.logExercise(exerciseIndex)}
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
          <Animated.View entering={FadeIn.duration(duration.slow)} style={styles.sets}>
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
              const ghost = past?.at(setIndex);
              return (
                <SetRow
                  key={setIndex}
                  exerciseIndex={exerciseIndex}
                  setIndex={setIndex}
                  exercise={exercise}
                  set={set}
                  ghost={ghost}
                  toBeat={ghost ?? past?.at(-1) ?? (setIndex > 0 ? item.sets[setIndex - 1] : undefined)}
                  pr={set.entryId === null ? undefined : prs.get(set.entryId)}
                  canCopyDown={
                    !set.locked &&
                    item.sets.some(
                      (other, j) =>
                        j > setIndex &&
                        !other.locked &&
                        (other.weightKg !== set.weightKg || other.reps !== set.reps),
                    )
                  }
                  actions={actions}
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
});

const styles = StyleSheet.create({
  grow: { flex: 1 },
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
