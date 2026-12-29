import { useEffect, useEffectEvent, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { NAV_HEIGHT, NAV_MARGIN } from '@/components/tab-bar';
import { Txt } from '@/components/text';
import { duration, easeOut } from '@/motion';
import { useApp } from '@/state/app-state';
import { colors, radius, space } from '@/theme';
import { celebrate } from '@/utils/haptics';

/** How long "Rest is over" stays up. */
const LINGER_MS = 4000;

interface Props {
  startedAt: number;
  seconds: number;
  onClose: () => void;
}

/**
 * Counts down between sets. It works from the clock, so it stays right after the phone was locked
 * or another app was open. Give it a new `key` to start again.
 */
export function RestBar({ startedAt, seconds, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const { profile, theme } = useApp();
  const [extra, setExtra] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(seconds);
  const total = (seconds + extra) * 1000;
  const endsAt = startedAt + total;
  const isOver = secondsLeft === 0;

  // Checks often to stay on time, but only draws again when the number changes.
  useEffect(() => {
    const update = () => setSecondsLeft(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
    update();
    const timer = setInterval(update, 250);
    return () => clearInterval(timer);
  }, [endsAt]);

  // The bar runs down by itself, without drawing the component again.
  const share = useSharedValue(1);
  useEffect(() => {
    const left = Math.max(0, endsAt - Date.now());
    share.set(left / total);
    share.set(
      withTiming(0, {
        duration: left,
        easing: Easing.linear,
        // It shows the time, so it also runs with reduced motion.
        reduceMotion: ReduceMotion.Never,
      }),
    );
  }, [endsAt, share, total]);
  // A full bar slides out of view. Changing its width would lay the page out on every frame.
  const fill = useAnimatedStyle(() => ({
    transform: [{ translateX: `${(share.get() - 1) * 100}%` }],
  }));

  const close = useEffectEvent(onClose);
  useEffect(() => {
    if (!isOver) return;
    celebrate();
    const timer = setTimeout(() => close(), LINGER_MS);
    return () => clearTimeout(timer);
  }, [isOver]);

  const clock = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`;
  const navSpace = profile.navPosition === 'bottom' ? NAV_HEIGHT + NAV_MARGIN : 0;

  return (
    <Animated.View
      entering={FadeInDown.duration(duration.slow).easing(easeOut)}
      style={[
        styles.bar,
        { bottom: insets.bottom + NAV_MARGIN + navSpace, backgroundColor: theme.glow.lift },
      ]}
    >
      <View style={styles.row}>
        <View style={styles.time}>
          <Txt variant="labelSm" color={colors.textMuted} accessibilityLiveRegion="polite">
            {isOver ? 'Rest is over' : 'Rest'}
          </Txt>
          <Txt variant="statMd" accessibilityRole="timer">
            {isOver ? 'Next set' : clock}
          </Txt>
        </View>
        {!isOver && (
          <Button label="+15 s" onPress={() => setExtra(extra + 15)} style={styles.button} />
        )}
        <Button
          kind="primary"
          label={isOver ? 'Close' : 'Skip'}
          onPress={onClose}
          style={styles.button}
        />
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, { backgroundColor: theme.primary.base }, fill]} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: space.lg,
    right: space.lg,
    maxWidth: 528,
    marginHorizontal: 'auto',
    gap: space.md,
    padding: space.md,
    paddingLeft: 18,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.outlineStrong,
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  time: { flex: 1 },
  button: { minHeight: 44 },
  track: {
    height: 8,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outlineStrong,
    backgroundColor: colors.panel,
    overflow: 'hidden',
  },
  fill: { ...StyleSheet.absoluteFill, borderRadius: radius.full },
});
