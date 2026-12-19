import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card, CardHeader } from '@/components/card';
import { Chip, ChipRow } from '@/components/chip';
import { Field, NumberField } from '@/components/field';
import { Segmented } from '@/components/segmented';
import { Txt } from '@/components/text';
import {
  createCustomExercise,
  fromKg,
  toKg,
  updateCustomExercise,
  type ExerciseInput,
} from '@/db/helpers';
import { MUSCLES, MUSCLE_IDS, type Exercise, type MuscleId } from '@/db/schema';
import { useApp } from '@/state/app-state';
import { colors, space } from '@/theme';

const EQUIPMENT = [
  { value: 'dumbbell', label: 'Dumbbell' },
  { value: 'bodyweight', label: 'Bodyweight' },
] as const;
const TRACKING = [
  { value: 'reps', label: 'Reps' },
  { value: 'seconds', label: 'Seconds' },
] as const;
const COUNTS = [
  { value: 2, label: '2 Dumbbells' },
  { value: 1, label: '1 Dumbbell' },
] as const;

interface Props {
  /** Null to create a new exercise. */
  exercise: Exercise | null;
  onClose: () => void;
}

export function ExerciseForm({ exercise, onClose }: Props) {
  const { equipment, run } = useApp();
  const { unit, benchTicks } = equipment;
  const [name, setName] = useState(exercise?.name ?? '');
  const [kind, setKind] = useState<Exercise['equipment']>(exercise?.equipment ?? 'dumbbell');
  const [tracking, setTracking] = useState<Exercise['tracking']>(exercise?.tracking ?? 'reps');
  const [count, setCount] = useState<1 | 2>(exercise?.dumbbellCount === 1 ? 1 : 2);
  const [isCompound, setIsCompound] = useState(exercise?.isCompound ?? false);
  const [tickId, setTickId] = useState(exercise?.defaultBenchTickId ?? null);
  const [weightKg, setWeightKg] = useState<number | null>(exercise?.defaultWeightKg || null);
  const [primary, setPrimary] = useState<MuscleId[]>(exercise?.primaryMuscles ?? []);
  const [secondary, setSecondary] = useState<MuscleId[]>(exercise?.secondaryMuscles ?? []);

  /** Off, then primary, then secondary, then off again. */
  function cycleMuscle(muscle: MuscleId) {
    const without = (list: MuscleId[]) => list.filter((id) => id !== muscle);
    if (primary.includes(muscle)) {
      setPrimary(without(primary));
      setSecondary([...secondary, muscle]);
    } else if (secondary.includes(muscle)) {
      setSecondary(without(secondary));
    } else {
      setPrimary([...primary, muscle]);
    }
  }

  async function save() {
    const input: ExerciseInput = {
      name,
      equipment: kind,
      tracking,
      dumbbellCount: kind === 'dumbbell' ? count : 0,
      isCompound,
      defaultBenchTickId: tickId,
      setup: exercise?.setup ?? null,
      defaultWeightKg: weightKg ?? 15,
      primaryMuscles: primary,
      secondaryMuscles: secondary,
    };
    const isSaved = await run(async (db) => {
      if (exercise) await updateCustomExercise(db, exercise.id, input);
      else await createCustomExercise(db, input);
      return true;
    });
    if (isSaved) onClose();
  }

  return (
    <Card>
      <CardHeader title={exercise ? 'Edit Exercise' : 'New Custom Exercise'} />
      <View>
        <Field
          label="Exercise Name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Zottman Curl"
          maxLength={40}
        />
      </View>
      <Segmented label="Equipment" options={EQUIPMENT} value={kind} onChange={setKind} />
      <Segmented label="Count sets in" options={TRACKING} value={tracking} onChange={setTracking} />
      {kind === 'dumbbell' && (
        <>
          <Segmented label="Dumbbells held" options={COUNTS} value={count} onChange={setCount} />
          <View>
            <NumberField
              label={`Default Weight (${unit})`}
              suffix={unit}
              allowDecimals
              placeholder={String(fromKg(15, unit))}
              value={weightKg === null ? null : fromKg(weightKg, unit)}
              onChange={(weight) => setWeightKg(weight === null ? null : toKg(weight, unit))}
            />
          </View>
        </>
      )}

      <Txt variant="labelMd" color={colors.textMuted}>
        Muscles: tap once for primary, twice for secondary. None means full body.
      </Txt>
      <ChipRow>
        {MUSCLE_IDS.map((muscle) => {
          const role = primary.includes(muscle)
            ? 'primary'
            : secondary.includes(muscle)
              ? 'secondary'
              : 'neutral';
          return (
            <Chip
              key={muscle}
              label={MUSCLES[muscle].label}
              accessibilityLabel={`${MUSCLES[muscle].label}, ${role === 'neutral' ? 'off' : role}`}
              tone={role}
              onPress={() => cycleMuscle(muscle)}
            />
          );
        })}
      </ChipRow>

      <Txt variant="labelMd" color={colors.textMuted}>
        Bench Angle
      </Txt>
      <ChipRow>
        <Chip
          label="No Bench"
          tone={tickId === null ? 'primary' : 'neutral'}
          selected={tickId === null}
          onPress={() => setTickId(null)}
        />
        {benchTicks.map((tick, i) => (
          <Chip
            key={tick.id}
            label={`Tick ${i} • ${tick.degrees}°`}
            tone={tickId === tick.id ? 'primary' : 'neutral'}
            selected={tickId === tick.id}
            onPress={() => setTickId(tick.id)}
          />
        ))}
      </ChipRow>

      <ChipRow>
        <Chip
          icon={isCompound ? 'check-circle' : 'radio-button-unchecked'}
          label="Compound lift (counts toward strength ratio)"
          tone={isCompound ? 'primary' : 'neutral'}
          selected={isCompound}
          onPress={() => setIsCompound(!isCompound)}
        />
      </ChipRow>

      <View style={styles.row}>
        <Button label="Cancel" onPress={onClose} style={styles.grow} />
        <Button kind="primary" label="Save Exercise" onPress={save} style={styles.grow} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  row: { flexDirection: 'row', gap: space.sm },
});
