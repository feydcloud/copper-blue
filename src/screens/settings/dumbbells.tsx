import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Chip, ChipRow } from '@/components/chip';
import { Field } from '@/components/field';
import { Txt } from '@/components/text';
import { addDumbbell, formatWeight, removeDumbbell, toKg } from '@/db/helpers';
import { useApp } from '@/state/app-state';
import { colors, space } from '@/theme';
import { parseNumber } from '@/utils/format';

export function DumbbellsPanel() {
  const { equipment, run, showMessage } = useApp();
  const { unit, dumbbellsKg } = equipment;
  const [text, setText] = useState('');

  async function add() {
    const weight = parseNumber(text);
    if (weight === null) {
      showMessage('Type a weight first.');
      return;
    }
    if (await run((db) => addDumbbell(db, toKg(weight, unit)))) setText('');
  }

  return (
    <Card>
      <View style={styles.row}>
        <Txt color={colors.textMuted} style={styles.grow}>
          Weights for “My DBs” and the AI export. Tap one to remove it.
        </Txt>
        <Txt variant="labelMd">
          {dumbbellsKg.length} {dumbbellsKg.length === 1 ? 'pair' : 'pairs'}
        </Txt>
      </View>
      <ChipRow>
        {dumbbellsKg.map((kg) => (
          <Chip
            key={kg}
            icon="close"
            label={formatWeight(kg, unit)}
            accessibilityLabel={`Remove ${formatWeight(kg, unit)}`}
            onPress={() => run((db) => removeDumbbell(db, kg))}
          />
        ))}
      </ChipRow>
      <View style={styles.row}>
        <Field
          label="Custom dumbbell weight"
          hideLabel
          value={text}
          onChangeText={setText}
          onSubmitEditing={add}
          placeholder="Custom weight"
          inputMode="decimal"
          returnKeyType="done"
          suffix={unit}
        />
        <Button kind="primary" icon="add" label="Add Weight" onPress={add} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
