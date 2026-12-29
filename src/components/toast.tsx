import { StyleSheet } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Txt } from '@/components/text';
import { duration, easeOut } from '@/motion';
import { useMessage } from '@/state/app-state';
import { colors, radius, space } from '@/theme';

/** Shows the app's current message over every screen. */
export function Toast() {
  const insets = useSafeAreaInsets();
  const message = useMessage();
  if (!message) return null;
  return (
    <Animated.View
      key={message}
      entering={FadeInUp.duration(duration.slow).easing(easeOut)}
      exiting={FadeOutUp.duration(duration.press).easing(easeOut)}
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
    borderRadius: radius.full,
    backgroundColor: colors.raised,
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
    pointerEvents: 'none',
  },
});
