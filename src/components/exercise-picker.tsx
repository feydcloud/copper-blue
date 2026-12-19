import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Chip, ChipRow } from '@/components/chip';
import { Field } from '@/components/field';
import { Txt } from '@/components/text';
import type { Exercise } from '@/db/schema';
import { useApp } from '@/state/app-state';
import { colors, space } from '@/theme';
import { formatMuscles } from '@/utils/format';

const SHORT_LIST = 12;

interface Props {
  /** Exercises already in the list, marked with a tick. */
  addedIds: number[];
  onAdd: (exercise: Exercise) => void;
}

/** Quick-add chips with a search box. Custom exercises come first, in the secondary accent. */
export function ExercisePicker({ addedIds, onAdd }: Props) {
  const { exercises } = useApp();
  const [search, setSearch] = useState('');
  const [showAll, setShowAll] = useState(false);

  const words = search.trim().toLowerCase().split(/\s+/);
  const matches = exercises.filter((exercise) => {
    const muscles = [...exercise.primaryMuscles, ...exercise.secondaryMuscles];
    const text = `${exercise.name} ${formatMuscles(muscles)}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
  const visible = showAll || search.trim() ? matches : matches.slice(0, SHORT_LIST);
  const hidden = matches.length - visible.length;

  return (
    <View style={styles.picker}>
      <Field
        label="Search exercises"
        hideLabel
        value={search}
        onChangeText={setSearch}
        placeholder="Search by name or muscle"
        autoCorrect={false}
      />
      <ChipRow>
        {visible.map((exercise) => {
          const isAdded = addedIds.includes(exercise.id);
          return (
            <Chip
              key={exercise.id}
              label={`${isAdded ? '✓' : '+'} ${exercise.name}`}
              accessibilityLabel={isAdded ? `${exercise.name}, added` : `Add ${exercise.name}`}
              tone={isAdded ? 'success' : exercise.isCustom ? 'secondary' : 'neutral'}
              disabled={isAdded}
              onPress={() => onAdd(exercise)}
            />
          );
        })}
        {hidden > 0 && (
          <Chip label={`Show ${hidden} more`} tone="primary" onPress={() => setShowAll(true)} />
        )}
      </ChipRow>
      {matches.length === 0 && (
        <Txt color={colors.textMuted}>
          No exercise matches. You can add your own in Settings, under Split & Exercise Library.
        </Txt>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ picker: { gap: space.md } });
