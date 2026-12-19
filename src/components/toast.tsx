import { StyleSheet } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Txt } from '@/components/text';
import { useApp } from '@/state/app-state';
import { colors, radius, space } from '@/theme';

/** Shows the app's current message over every screen. */
export function Toast() {
  const insets = useSafeAreaInsets();
  const { message } = useApp();
  if (!message) return null;
  return (
    <Animated.View
      key={message}
      entering={FadeInUp.duration(220)}
      exiting={FadeOutUp.duration(150)}
      accessibilityLiveRegion="polite"
      style={[styles.toast, { top: insets.top + space.sm }]}
    >
      <Txt variant="labelLg">{message}</Txt>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: '90%',
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.raised,
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
    pointerEvents: 'none',
  },
});
