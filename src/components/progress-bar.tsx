import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/state/app-state';
import { colors, radius } from '@/theme';

/** `percent` from 0 to 100. Runs from the primary to the secondary accent unless `color` is set. */
export function ProgressBar({ percent, color }: { percent: number; color?: string }) {
  const { primary, secondary } = useTheme();
  const clamped = Math.min(100, Math.max(0, percent));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped) }}
      style={styles.track}
    >
      <View
        style={[
          styles.fill,
          { width: `${clamped}%`, backgroundColor: color ?? primary.base },
          !color && {
            backgroundImage: `linear-gradient(90deg, ${primary.base}, ${secondary.base})`,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.input,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radius.full },
});
