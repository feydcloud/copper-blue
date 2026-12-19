import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Txt } from '@/components/text';
import { colors, radius, space } from '@/theme';

interface Props {
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Shown in place before anything is deleted. */
export function Confirm({ message, confirmLabel, onConfirm, onCancel }: Props) {
  return (
    <View accessibilityRole="alert" style={styles.box}>
      <Txt color={colors.onErrorContainer}>{message}</Txt>
      <View style={styles.row}>
        <Button label="Cancel" onPress={onCancel} style={styles.button} />
        <Button label={confirmLabel} kind="danger" onPress={onConfirm} style={styles.button} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: space.md,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: `${colors.error}66`,
    backgroundColor: colors.panel,
  },
  row: { flexDirection: 'row', gap: space.sm },
  button: { flex: 1 },
});
