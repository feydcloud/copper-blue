import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { Txt } from '@/components/text';
import { duration } from '@/motion';
import { colors, radius, space } from '@/theme';

interface Props {
  /** Sets that aren't logged yet. */
  open: number;
  onLog: () => void;
  /** Set right after logging many sets at once, to take them back. */
  onUndo?: () => void;
}

/** Logs the whole workout with one tap, and says so once nothing is left. */
export function LogAll({ open, onLog, onUndo }: Props) {
  return (
    <View style={styles.row}>
      {open > 0 ? (
        <Button
          kind="primary"
          icon="done-all"
          // The full name doesn't fit beside Undo on a narrow phone.
          label={onUndo ? 'Log the Rest' : 'Log Whole Workout'}
          onPress={onLog}
          style={styles.main}
        />
      ) : (
        <Animated.View
          entering={FadeIn.duration(duration.slow)}
          style={[styles.main, styles.done]}
        >
          <Icon name="check-circle" size={18} color={colors.success} />
          <Txt variant="labelLg" color={colors.onSuccessContainer}>
            Workout Logged
          </Txt>
        </Animated.View>
      )}
      {onUndo && <Button icon="undo" label="Undo" onPress={onUndo} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm },
  main: { flex: 1 },
  done: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radius.full,
    backgroundColor: colors.successContainer,
  },
});
