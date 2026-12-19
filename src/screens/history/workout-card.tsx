import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, IconButton } from '@/components/button';
import { Panel } from '@/components/card';
import { Chip, ChipRow } from '@/components/chip';
import { Confirm } from '@/components/confirm';
import { Txt } from '@/components/text';
import {
  createDraftFromWorkout,
  deleteWorkout,
  saveActiveDraft,
  summarizeSets,
  type WorkoutDetail,
} from '@/db/helpers';
import { MUSCLES } from '@/db/schema';
import { useApp } from '@/state/app-state';
import { colors, radius, space } from '@/theme';
import { formatNumber, formatShortDate, formatVolume } from '@/utils/format';

/** One past workout with its sets, totals, "Repeat" and delete. */
export function WorkoutCard({ workout }: { workout: WorkoutDetail }) {
  const { equipment, run } = useApp();
  const [isDeleting, setIsDeleting] = useState(false);
  const { totals } = workout;

  async function repeat() {
    const isSaved = await run(async (db) => {
      await saveActiveDraft(db, await createDraftFromWorkout(db, workout.id));
      return true;
    });
    if (isSaved) router.navigate('/log');
  }

  return (
    <Panel>
      <View style={styles.row}>
        <View style={styles.grow}>
          <Txt variant="labelSm" color={colors.textMuted}>
            {formatShortDate(workout.date)} • {workout.durationMinutes} min
          </Txt>
          <Txt variant="titleLg">{workout.title}</Txt>
        </View>
        {totals.prs > 0 && (
          <Chip
            icon="emoji-events"
            label={`${totals.prs} ${totals.prs === 1 ? 'PR' : 'PRs'} Hit`}
            tone="secondary"
          />
        )}
      </View>
      <ChipRow>
        {workout.muscles.map((muscle) => (
          <Chip key={muscle} label={MUSCLES[muscle].label} tone="primary" />
        ))}
      </ChipRow>
      {workout.exercises.map(({ exercise, sets }) => (
        <View key={exercise.id} style={styles.exercise}>
          <Txt variant="labelMd" style={styles.grow}>
            {exercise.name}
            {sets[0].benchTick !== null && ` • Tick ${sets[0].benchTick}`}
          </Txt>
          <Txt variant="labelMd" color={colors.textMuted} style={styles.sets}>
            {summarizeSets(exercise, sets, equipment.unit)}
          </Txt>
        </View>
      ))}
      <View style={styles.row}>
        <Txt variant="labelSm" color={colors.textMuted} style={styles.grow}>
          {totals.sets} {totals.sets === 1 ? 'set' : 'sets'} • {formatNumber(totals.reps)} reps
        </Txt>
        <Txt variant="labelSm" color={colors.textMuted}>
          {formatVolume(totals.volumeKg, equipment.unit)} vol
        </Txt>
      </View>
      {isDeleting ? (
        <Confirm
          message="Delete this workout? Its sets and PRs are removed for good."
          confirmLabel="Delete"
          onCancel={() => setIsDeleting(false)}
          onConfirm={() => run((db) => deleteWorkout(db, workout.id))}
        />
      ) : (
        <View style={styles.row}>
          <Button
            icon="replay"
            label="Repeat This Workout"
            onPress={repeat}
            style={styles.grow}
          />
          <IconButton
            icon="delete"
            label="Delete workout"
            size={46}
            onPress={() => setIsDeleting(true)}
          />
        </View>
      )}
    </Panel>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  exercise: {
    flexDirection: 'row',
    gap: space.sm,
    padding: space.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.input,
  },
  sets: { maxWidth: '50%', textAlign: 'right' },
});
