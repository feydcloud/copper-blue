import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card, CardHeader } from '@/components/card';
import { Field } from '@/components/field';
import { SplitOptions } from '@/components/split-options';
import { Txt } from '@/components/text';
import { createCustomSplit, setActiveSplit } from '@/db/helpers';
import { useApp } from '@/state/app-state';
import { colors, space } from '@/theme';

const openSplit = (id: number) =>
  router.push({ pathname: '/split/[id]', params: { id } });

export function SplitPanel() {
  const { profile, run } = useApp();
  return (
    <>
      <Txt color={colors.textMuted}>
        The split you pick starts today with its first day. Tap the pencil to change its days and
        exercises.
      </Txt>
      <SplitOptions
        value={profile.activeSplitId}
        onChange={(id) => {
          if (id !== profile.activeSplitId) run((db) => setActiveSplit(db, id));
        }}
        onEdit={openSplit}
      />
      <NewSplit label="Add Workout Split" />
    </>
  );
}

/** A button that opens the new split form. Saving makes the split active and opens its editor. */
export function NewSplit({ label }: { label: string }) {
  const { run } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  async function save() {
    const id = await run(async (db) => {
      const newId = await createCustomSplit(db, { name, description });
      await setActiveSplit(db, newId);
      return newId;
    });
    if (id === undefined) return;
    setIsOpen(false);
    setName('');
    setDescription('');
    openSplit(id);
  }

  if (!isOpen) return <Button icon="add" label={label} onPress={() => setIsOpen(true)} />;
  return (
    <Card>
      <CardHeader title="New Workout Split" />
      <View>
        <Field
          label="Split Name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Push / Pull / Legs"
          maxLength={40}
        />
      </View>
      <View>
        <Field
          label="Schedule & Focus"
          value={description}
          onChangeText={setDescription}
          placeholder="e.g. 3 days/week • Custom rotation"
          maxLength={80}
        />
      </View>
      <View style={styles.row}>
        <Button label="Cancel" onPress={() => setIsOpen(false)} style={styles.grow} />
        <Button kind="primary" label="Save Split" onPress={save} style={styles.grow} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm },
  grow: { flex: 1 },
});
