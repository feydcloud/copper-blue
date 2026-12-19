import { Redirect, useIsFocused } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, IconButton } from '@/components/button';
import { Card, CardHeader, Panel } from '@/components/card';
import { Chip } from '@/components/chip';
import { Confirm } from '@/components/confirm';
import { ExercisePicker } from '@/components/exercise-picker';
import { Field } from '@/components/field';
import { moveItem } from '@/components/reorder-list';
import { Screen } from '@/components/screen';
import { Segmented } from '@/components/segmented';
import { Stepper } from '@/components/stepper';
import { Txt } from '@/components/text';
import {
  createSplitDay,
  deleteCustomSplit,
  duplicateSplit,
  setActiveSplit,
  updateSplit,
} from '@/db/helpers';
import type { Split, SplitDay, SplitExercise } from '@/db/schema';
import { useApp } from '@/state/app-state';
import { colors, space } from '@/theme';
import { goBack } from '@/utils/navigation';

const DAY_KINDS = [
  { value: 'train', label: 'Training' },
  { value: 'rest', label: 'Rest' },
] as const;

export function SplitEditor({ splitId }: { splitId: number }) {
  const split = useApp().splits.find(({ id }) => id === splitId);
  const isFocused = useIsFocused();
  if (split) return <Editor split={split} />;
  // A split deleted here is gone while this page is still sliding away.
  return isFocused ? <Redirect href="/profile" /> : null;
}

/** Changes stay on this page until "Save Split". */
function Editor({ split }: { split: Split }) {
  const { profile, run, showMessage } = useApp();
  const [name, setName] = useState(split.name);
  const [description, setDescription] = useState(split.description);
  const [days, setDays] = useState(split.days);
  const [openDayId, setOpenDayId] = useState<string | null>(null);
  const [question, setQuestion] = useState<'delete' | 'discard' | null>(null);
  const isActive = profile.activeSplitId === split.id;
  const hasChanges =
    name.trim() !== split.name ||
    description.trim() !== split.description ||
    JSON.stringify(days) !== JSON.stringify(split.days);

  function updateDay(id: string, patch: Partial<SplitDay>) {
    setDays(days.map((day) => (day.id === id ? { ...day, ...patch } : day)));
  }

  async function save(): Promise<boolean> {
    const isSaved = await run(async (db) => {
      await updateSplit(db, split.id, { name, description, days });
      return true;
    });
    if (isSaved) showMessage('Split saved.');
    return isSaved === true;
  }

  async function duplicate() {
    const id = await run((db) => duplicateSplit(db, split.id));
    if (id !== undefined) showMessage(`“${split.name} Copy” is in your splits.`);
  }

  function remove() {
    goBack();
    run((db) => deleteCustomSplit(db, split.id));
  }

  return (
    <Screen
      hasNav={false}
      eyebrow={split.isCustom ? 'Custom Split' : 'Built-In Split'}
      title="Edit Split"
      leading={
        <IconButton
          icon="arrow-back"
          label="Back"
          size={44}
          onPress={() => (hasChanges ? setQuestion('discard') : goBack())}
        />
      }
      trailing={isActive ? <Chip label="Active" tone="primary" /> : undefined}
    >
      {question === 'discard' && (
        <Confirm
          message="Leave without saving your changes?"
          confirmLabel="Discard"
          onCancel={() => setQuestion(null)}
          onConfirm={goBack}
        />
      )}
      <Card>
        <View>
          <Field label="Split Name" value={name} onChangeText={setName} maxLength={40} />
        </View>
        <View>
          <Field
            label="Schedule & Focus"
            value={description}
            onChangeText={setDescription}
            placeholder="e.g. 4 days/week • Balanced"
            maxLength={80}
          />
        </View>
        <Txt variant="labelSm" color={colors.textMuted}>
          The {days.length} {days.length === 1 ? 'day repeats' : 'days repeat'} in this order, rest
          days included.
        </Txt>
      </Card>

      {days.map((day, i) => (
        <DayCard
          key={day.id}
          day={day}
          number={i + 1}
          isOpen={openDayId === day.id}
          onToggle={() => setOpenDayId(openDayId === day.id ? null : day.id)}
          onChange={(patch) => updateDay(day.id, patch)}
          onMoveUp={i > 0 ? () => setDays(moveItem(days, i, -1)) : null}
          onMoveDown={i < days.length - 1 ? () => setDays(moveItem(days, i, 1)) : null}
          onDelete={
            days.length > 1 ? () => setDays(days.filter((item) => item.id !== day.id)) : null
          }
        />
      ))}

      <View style={styles.row}>
        <Button
          icon="add"
          label="Training Day"
          style={styles.grow}
          onPress={() => {
            const day = createSplitDay(`Day ${days.length + 1}`);
            setDays([...days, day]);
            setOpenDayId(day.id);
          }}
        />
        <Button
          icon="hotel"
          label="Rest Day"
          style={styles.grow}
          onPress={() => setDays([...days, createSplitDay('Rest Day', true)])}
        />
      </View>

      <Button
        kind="primary"
        icon="check-circle"
        label="Save Split"
        disabled={!hasChanges}
        onPress={save}
      />
      <View style={styles.row}>
        <Button
          label={isActive ? 'Active Split' : 'Set Active'}
          disabled={isActive || hasChanges}
          style={styles.grow}
          onPress={() => run((db) => setActiveSplit(db, split.id))}
        />
        <Button
          icon="content-copy"
          label="Duplicate"
          disabled={hasChanges}
          style={styles.grow}
          onPress={duplicate}
        />
      </View>
      {split.isCustom && question !== 'delete' && (
        <Button
          kind="danger"
          icon="delete"
          label="Delete Split"
          onPress={() => setQuestion('delete')}
        />
      )}
      {question === 'delete' && (
        <Confirm
          message={`Delete “${split.name}”? Workouts you logged with it stay in your history.`}
          confirmLabel="Delete"
          onCancel={() => setQuestion(null)}
          onConfirm={remove}
        />
      )}
    </Screen>
  );
}

interface DayCardProps {
  day: SplitDay;
  number: number;
  isOpen: boolean;
  onToggle: () => void;
  onChange: (patch: Partial<SplitDay>) => void;
  onMoveUp: (() => void) | null;
  onMoveDown: (() => void) | null;
  onDelete: (() => void) | null;
}

function DayCard({
  day,
  number,
  isOpen,
  onToggle,
  onChange,
  onMoveUp,
  onMoveDown,
  onDelete,
}: DayCardProps) {
  const { exercises: library } = useApp();
  const [isAdding, setIsAdding] = useState(false);
  const { exercises } = day;
  const summary = day.isRest
    ? 'Rest'
    : `${exercises.length} ${exercises.length === 1 ? 'exercise' : 'exercises'}`;

  function updateExercise(index: number, patch: Partial<SplitExercise>) {
    onChange({
      exercises: exercises.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    });
  }

  return (
    <Card>
      <View style={styles.row}>
        <View style={styles.grow}>
          <Txt variant="labelSm" color={colors.textMuted}>
            Day {number} • {summary}
          </Txt>
          <Txt variant="titleLg">{day.name}</Txt>
        </View>
        <IconButton
          icon="arrow-upward"
          label={`Move ${day.name} up`}
          size={36}
          disabled={!onMoveUp}
          onPress={() => onMoveUp?.()}
        />
        <IconButton
          icon="arrow-downward"
          label={`Move ${day.name} down`}
          size={36}
          disabled={!onMoveDown}
          onPress={() => onMoveDown?.()}
        />
        <IconButton
          icon={isOpen ? 'expand-less' : 'edit'}
          label={isOpen ? `Close ${day.name}` : `Edit ${day.name}`}
          size={36}
          onPress={onToggle}
        />
      </View>

      {isOpen && (
        <>
          <View>
            <Field
              label="Day Name"
              value={day.name}
              onChangeText={(name) => onChange({ name })}
              maxLength={40}
            />
          </View>
          <Segmented
            label="Kind of day"
            options={DAY_KINDS}
            value={day.isRest ? 'rest' : 'train'}
            onChange={(kind) =>
              onChange(kind === 'rest' ? { isRest: true, exercises: [] } : { isRest: false })
            }
          />
          {exercises.map((item, i) => {
            const exercise = library.find(({ id }) => id === item.exerciseId);
            const name = exercise?.name ?? 'Removed exercise';
            const isTimed = exercise?.tracking === 'seconds';
            return (
              <Panel key={`${item.exerciseId}-${i}`}>
                <View style={styles.row}>
                  <Txt variant="labelLg" style={styles.grow}>
                    {name}
                  </Txt>
                  <IconButton
                    icon="arrow-upward"
                    label={`Move ${name} up`}
                    size={32}
                    disabled={i === 0}
                    onPress={() => onChange({ exercises: moveItem(exercises, i, -1) })}
                  />
                  <IconButton
                    icon="arrow-downward"
                    label={`Move ${name} down`}
                    size={32}
                    disabled={i === exercises.length - 1}
                    onPress={() => onChange({ exercises: moveItem(exercises, i, 1) })}
                  />
                  <IconButton
                    icon="close"
                    label={`Remove ${name}`}
                    size={32}
                    onPress={() => onChange({ exercises: exercises.filter((_, j) => j !== i) })}
                  />
                </View>
                <View style={styles.numbers}>
                  <View style={styles.number}>
                    <Txt variant="labelSm" color={colors.textMuted}>
                      Sets
                    </Txt>
                    <Stepper
                      label={`sets of ${name}`}
                      min={1}
                      max={20}
                      value={item.sets}
                      onChange={(sets) => updateExercise(i, { sets })}
                    />
                  </View>
                  <View style={styles.number}>
                    <Txt variant="labelSm" color={colors.textMuted}>
                      {isTimed ? 'Seconds' : 'Reps'}
                    </Txt>
                    <Stepper
                      label={`${isTimed ? 'seconds' : 'reps'} of ${name}`}
                      min={1}
                      max={600}
                      step={isTimed ? 5 : 1}
                      value={item.reps}
                      onChange={(reps) => updateExercise(i, { reps })}
                    />
                  </View>
                </View>
              </Panel>
            );
          })}
          {!day.isRest && isAdding && (
            <>
              <CardHeader title="Add Exercises">
                <Chip label="Done" tone="primary" onPress={() => setIsAdding(false)} />
              </CardHeader>
              <ExercisePicker
                addedIds={exercises.map(({ exerciseId }) => exerciseId)}
                onAdd={({ id, tracking }) =>
                  onChange({
                    exercises: [
                      ...exercises,
                      { exerciseId: id, sets: 3, reps: tracking === 'seconds' ? 30 : 10 },
                    ],
                  })
                }
              />
            </>
          )}
          {!day.isRest && !isAdding && (
            <Button icon="add" label="Add Exercises" onPress={() => setIsAdding(true)} />
          )}
          {onDelete && (
            <Button kind="danger" icon="delete" label="Remove Day" onPress={onDelete} />
          )}
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  numbers: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  number: { gap: 4 },
});
