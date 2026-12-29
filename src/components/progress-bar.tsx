import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { cssEaseOut, duration } from '@/motion';
import { useTheme } from '@/state/app-state';
import { colors, radius } from '@/theme';

/** A thin bar in an outlined track. `percent` runs from 0 to 100. */
export function ProgressBar({ percent, color }: { percent: number; color?: string }) {
  const { primary, art } = useTheme();
  const clamped = Math.min(100, Math.max(0, percent));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped) }}
      style={styles.track}
    >
      <Animated.View
        style={[
          styles.fill,
          {
            // Slides a full bar into view. Changing the width would lay the page out every frame.
            transform: [{ translateX: `${clamped - 100}%` }],
            backgroundColor: color ?? primary.base,
            transitionTimingFunction: cssEaseOut,
          },
          !color && {
            backgroundImage: `linear-gradient(90deg, ${primary.bright}, ${art[1]})`,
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
    borderWidth: 1,
    borderColor: colors.outlineStrong,
    backgroundColor: colors.panel,
    overflow: 'hidden',
  },
  fill: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.full,
    transitionProperty: 'transform',
    transitionDuration: duration.gauge,
  },
});
