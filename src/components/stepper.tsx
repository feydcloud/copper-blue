import { StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/button';
import { NumberInput } from '@/components/field';
import { colors, radius } from '@/theme';

interface Props {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
}

/** A whole number with minus and plus buttons. The number can be typed too. */
export function Stepper({ label, value, onChange, min = 0, max = 999, step = 1 }: Props) {
  const set = (next: number) => onChange(Math.min(max, Math.max(min, Math.round(next))));
  return (
    <View style={styles.stepper}>
      <IconButton
        icon="remove"
        label={`Decrease ${label}`}
        size={34}
        background={colors.card}
        disabled={value <= min}
        onPress={() => set(value - step)}
      />
      <NumberInput
        label={label}
        value={value}
        onChange={(next) => next !== null && set(next)}
        style={styles.value}
      />
      <IconButton
        icon="add"
        label={`Increase ${label}`}
        size={34}
        background={colors.card}
        disabled={value >= max}
        onPress={() => set(value + step)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    borderRadius: radius.md,
    backgroundColor: colors.input,
  },
  value: { width: 40, height: 34 },
});
