import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, IconButton } from '@/components/button';
import { Card, CardHeader, Panel } from '@/components/card';
import { Chip } from '@/components/chip';
import { Confirm } from '@/components/confirm';
import { Field } from '@/components/field';
import { Txt } from '@/components/text';
import { deleteCustomExercise, formatWeight } from '@/db/helpers';
import type { Exercise } from '@/db/schema';
import { useApp } from '@/state/app-state';
import { colors, space } from '@/theme';
import { formatMuscles, formatTick } from '@/utils/format';

import { ExerciseForm } from './exercise-form';
import { NewSplit } from './split';

export function LibraryPanel() {
  const { exercises } = useApp();
  const [isAdding, setIsAdding] = useState(false);
  const [search, setSearch] = useState('');
  const custom = exercises.filter((exercise) => exercise.isCustom);
  const words = search.trim().toLowerCase().split(/\s+/);
  const builtIn = exercises.filter((exercise) => {
    const text = `${exercise.name} ${formatMuscles(exercise.primaryMuscles)}`.toLowerCase();
    return !exercise.isCustom && words.every((word) => text.includes(word));
  });

  return (
    <>
      <NewSplit label="New Split" />
      {isAdding ? (
        <ExerciseForm exercise={null} onClose={() => setIsAdding(false)} />
      ) : (
        <Button icon="add" label="Add Custom Exercise" onPress={() => setIsAdding(true)} />
      )}
      <Card>
        <CardHeader title="My Exercises">
          <Txt variant="labelMd" color={colors.textMuted}>
            {custom.length}
          </Txt>
        </CardHeader>
        {custom.length === 0 && (
          <Txt color={colors.textMuted}>Exercises you add show up here and on the Log tab.</Txt>
        )}
        {custom.map((exercise) => (
          <CustomExercise key={exercise.id} exercise={exercise} />
        ))}
      </Card>
      <Card>
        <CardHeader title="Built-In Exercises">
          <Txt variant="labelMd" color={colors.textMuted}>
            {builtIn.length}
          </Txt>
        </CardHeader>
        <View>
          <Field
            label="Search built-in exercises"
            hideLabel
            value={search}
            onChangeText={setSearch}
            placeholder="Search by name or muscle"
            autoCorrect={false}
          />
        </View>
        {builtIn.map((exercise) => (
          <Panel key={exercise.id}>
            <ExerciseSummary exercise={exercise} />
          </Panel>
        ))}
      </Card>
    </>
  );
}

function ExerciseSummary({ exercise }: { exercise: Exercise }) {
  const { benchTicks, unit } = useApp().equipment;
  const place = formatTick(benchTicks, exercise.defaultBenchTickId) ?? exercise.setup;
  return (
    <View style={styles.row}>
      <View style={styles.grow}>
        <Txt variant="labelLg">{exercise.name}</Txt>
        <Txt variant="labelSm" color={colors.textMuted}>
          {formatMuscles(exercise.primaryMuscles)}
          {exercise.defaultWeightKg > 0 && ` • ${formatWeight(exercise.defaultWeightKg, unit)}`}
        </Txt>
      </View>
      {place && <Chip label={place} />}
    </View>
  );
}

function CustomExercise({ exercise }: { exercise: Exercise }) {
  const { run } = useApp();
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view');
  if (mode === 'edit') return <ExerciseForm exercise={exercise} onClose={() => setMode('view')} />;
  return (
    <Panel>
      <View style={styles.row}>
        <View style={styles.grow}>
          <ExerciseSummary exercise={exercise} />
        </View>
        <IconButton icon="edit" label={`Edit ${exercise.name}`} onPress={() => setMode('edit')} />
        <IconButton
          icon="close"
          label={`Remove ${exercise.name}`}
          onPress={() => setMode('delete')}
        />
      </View>
      {mode === 'delete' && (
        <Confirm
          message={`Remove ${exercise.name} from your library and every split? Past workouts keep it.`}
          confirmLabel="Remove"
          onCancel={() => setMode('view')}
          onConfirm={() => run((db) => deleteCustomExercise(db, exercise.id))}
        />
      )}
    </Panel>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
