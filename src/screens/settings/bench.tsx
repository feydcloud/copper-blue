import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, IconButton } from '@/components/button';
import { Card, CardHeader, Panel } from '@/components/card';
import { Field } from '@/components/field';
import { Txt } from '@/components/text';
import { addBenchTick, removeBenchTick, updateBenchTick } from '@/db/helpers';
import type { BenchTick } from '@/db/schema';
import { useApp } from '@/state/app-state';
import { colors, space } from '@/theme';

export function BenchPanel() {
  const { equipment, run } = useApp();
  const { benchTicks } = equipment;
  const [editing, setEditing] = useState<BenchTick | 'new' | null>(null);

  return (
    <>
      <Card>
        <Txt color={colors.textMuted}>
          The notches on your bench, lowest first. On the Log tab, tap an exercise’s angle to move to
          the next one.
        </Txt>
        {benchTicks.map((tick, i) => (
          <Panel key={tick.id} style={styles.row}>
            <View style={styles.grow}>
              <Txt variant="labelSm" color={colors.textMuted}>
                Tick {i}
              </Txt>
              <Txt variant="labelLg">
                {tick.label} ({tick.degrees}°)
              </Txt>
            </View>
            <IconButton icon="edit" label={`Edit ${tick.label}`} onPress={() => setEditing(tick)} />
            <IconButton
              icon="close"
              label={`Remove ${tick.label}`}
              disabled={benchTicks.length === 1}
              onPress={() => {
                setEditing(null);
                run((db) => removeBenchTick(db, tick.id));
              }}
            />
          </Panel>
        ))}
        {editing === null && (
          <Button icon="add" label="Add Tick" onPress={() => setEditing('new')} />
        )}
      </Card>
      {editing !== null && (
        <TickForm
          key={editing === 'new' ? 'new' : editing.id}
          tick={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function TickForm({ tick, onClose }: { tick: BenchTick | null; onClose: () => void }) {
  const { run, showMessage } = useApp();
  const [label, setLabel] = useState(tick?.label ?? '');
  const [degrees, setDegrees] = useState(tick ? String(tick.degrees) : '');

  async function save() {
    const angle = Number(degrees.replace(',', '.'));
    if (degrees.trim() === '' || Number.isNaN(angle)) {
      showMessage('Enter the angle in degrees.');
      return;
    }
    const values = { label, degrees: angle };
    const saved = await run((db) =>
      tick ? updateBenchTick(db, tick.id, values) : addBenchTick(db, values),
    );
    if (saved) onClose();
  }

  return (
    <Card>
      <CardHeader title={tick ? 'Edit Bench Tick' : 'Add Bench Tick'} />
      <View style={styles.row}>
        <Field
          label="Label"
          value={label}
          onChangeText={setLabel}
          placeholder="e.g. High Incline"
          maxLength={24}
        />
        <View style={styles.angle}>
          <Field
            label="Angle (-15 to 90)"
            value={degrees}
            onChangeText={setDegrees}
            placeholder="60"
            // The number pads on iOS have no minus sign, which a decline bench needs.
            keyboardType="numbers-and-punctuation"
            suffix="°"
          />
        </View>
      </View>
      <View style={styles.row}>
        <Button label="Cancel" onPress={onClose} style={styles.grow} />
        <Button kind="primary" label="Save Tick" onPress={save} style={styles.grow} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  angle: { width: 130 },
});
