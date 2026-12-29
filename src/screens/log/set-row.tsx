import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { IconButton } from '@/components/button';
import { NumberInput } from '@/components/field';
import { Icon } from '@/components/icon';
import { Tap } from '@/components/tap';
import { Txt } from '@/components/text';
import { formatWeight, fromKg, MAX_WEIGHT, toKg, type GhostSet } from '@/db/helpers';
import type { DraftSet, Exercise, PRRecord } from '@/db/schema';
import { duration, easeOut } from '@/motion';
import { useApp } from '@/state/app-state';
import { colors, radius, space } from '@/theme';
import { formatPR } from '@/utils/format';

import type { ExerciseActions } from './exercise-card';

interface Props {
  exerciseIndex: number;
  setIndex: number;
  exercise: Exercise;
  set: DraftSet;
  /** The same set last time, shown dimmed. */
  ghost: GhostSet | undefined;
  /** What "Beat Last" goes one better than. */
  toBeat: GhostSet | DraftSet | undefined;
  pr: PRRecord | undefined;
  /** False when the sets after this one already match, or there are none left to do. */
  canCopyDown: boolean;
  actions: ExerciseActions;
}

export const SetRow = memo(function SetRow({
  exerciseIndex,
  setIndex,
  exercise,
  set,
  ghost,
  toBeat,
  pr,
  canCopyDown,
  actions,
}: Props) {
  const { theme, equipment } = useApp();
  const { unit } = equipment;
  const { primary, secondary } = theme;
  const isTimed = exercise.tracking === 'seconds';
  const label = `set ${setIndex + 1}`;
  const numberColor = set.locked ? colors.text : colors.textMuted;

  return (
    <View
      style={[
        styles.row,
        set.locked && { backgroundColor: `${primary.container}80` },
        pr && { borderColor: secondary.base },
      ]}
    >
      <View style={styles.top}>
        <Txt variant="labelSm" color={numberColor}>
          Set {setIndex + 1}
        </Txt>
        {ghost && (
          <Txt variant="labelSm" color={colors.textFaint} style={styles.ghost} numberOfLines={1}>
            Last: {ghost.weightKg > 0 ? `${formatWeight(ghost.weightKg, unit)} × ` : ''}
            {ghost.reps}
            {isTimed ? ' sec' : ''}
          </Txt>
        )}
        <View style={styles.spacer} />
        {pr && (
          <Animated.View
            entering={ZoomIn.duration(duration.slow)
              .easing(easeOut)
              .withInitialValues({ transform: [{ scale: 0.9 }] })}
            style={[styles.pr, { backgroundColor: secondary.base }]}
          >
            <Icon name="emoji-events" size={14} color={secondary.on} />
            <Txt variant="labelSm" color={secondary.on}>
              {formatPR(pr, unit, isTimed)}
            </Txt>
          </Animated.View>
        )}
        {!set.locked && toBeat && (
          <Tap
            accessibilityLabel={`Beat last set, ${label}`} hitSlop={10}
            onPress={() => actions.beatLast(exerciseIndex, setIndex, toBeat)}
          >
            <Txt variant="labelSm" color={primary.bright}>
              Beat Last
            </Txt>
          </Tap>
        )}
        {canCopyDown && (
          <Tap
            accessibilityLabel={`Copy ${label} to the sets below`}
            hitSlop={10}
            onPress={() => actions.copyDown(exerciseIndex, setIndex)}
            style={styles.copy}
          >
            <Icon name="south" size={13} color={primary.bright} />
            <Txt variant="labelSm" color={primary.bright}>
              Copy Down
            </Txt>
          </Tap>
        )}
      </View>

      <View style={styles.controls}>
        <View style={[styles.stepper, set.locked && styles.locked]}>
          <IconButton
            icon="remove"
            label={`Decrease weight, ${label}`}
            size={36}
            background={colors.card}
            color={colors.text}
            disabled={set.locked}
            onPress={() => actions.step(exerciseIndex, setIndex, -1)}
          />
          <NumberInput
            label={`Weight in ${unit}, ${label}`}
            allowDecimals
            editable={!set.locked}
            value={fromKg(set.weightKg, unit)}
            onChange={(weight) =>
              actions.updateSet(exerciseIndex, setIndex, {
                weightKg: toKg(Math.min(weight ?? 0, MAX_WEIGHT[unit]), unit),
              })
            }
            style={[styles.weight, { color: numberColor }]}
          />
          <IconButton
            icon="add"
            label={`Increase weight, ${label}`}
            size={36}
            background={colors.card}
            color={primary.bright}
            disabled={set.locked}
            onPress={() => actions.step(exerciseIndex, setIndex, 1)}
          />
        </View>
        <NumberInput
          label={`${isTimed ? 'Seconds' : 'Reps'}, ${label}`}
          editable={!set.locked}
          value={set.reps}
          onChange={(reps) =>
            actions.updateSet(exerciseIndex, setIndex, {
              reps: Math.min(Math.round(reps ?? 0), 999),
            })
          }
          style={[styles.reps, set.locked && styles.locked, { color: numberColor }]}
        />
        <View style={styles.actions}>
          {set.locked ? (
            <>
              <View
                accessible
                accessibilityLabel={`Completed, ${label}`}
                style={[styles.done, { backgroundColor: primary.base }]}
              >
                <Icon name="check" color={primary.on} />
              </View>
              <IconButton icon="edit" label={`Edit ${label}`} onPress={() => actions.reopen(exerciseIndex, setIndex)} />
            </>
          ) : (
            <>
              <IconButton icon="delete" label={`Delete ${label}`} onPress={() => actions.deleteSet(exerciseIndex, setIndex)} />
              <IconButton
                icon="check"
                label={`Complete ${label}`}
                haptic={false}
                color={primary.bright}
                background={primary.container}
                onPress={() => actions.completeSet(exerciseIndex, setIndex)}
              />
            </>
          )}
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    gap: 6,
    padding: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: colors.panel,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 22 },
  ghost: { flexShrink: 1 },
  copy: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  spacer: { flex: 1 },
  pr: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  controls: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  stepper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    borderRadius: radius.md,
    backgroundColor: colors.input,
  },
  locked: { opacity: 0.7 },
  weight: { flex: 1, height: 36 },
  reps: { width: 56, height: 44, borderRadius: radius.md, backgroundColor: colors.input },
  actions: { flexDirection: 'row', gap: 4 },
  done: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
