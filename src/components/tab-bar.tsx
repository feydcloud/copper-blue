import { TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { useEffect, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { Tap } from '@/components/tap';
import type { TabId } from '@/db/schema';
import { useApp, useTheme } from '@/state/app-state';
import { colors, radius, space } from '@/theme';

export const NAV_HEIGHT = 66;
export const NAV_MARGIN = 10;

export const TABS: Record<TabId, { label: string; icon: IconName }> = {
  home: { label: 'Home', icon: 'home' },
  log: { label: 'Log Workout', icon: 'add' },
  muscle: { label: 'Muscle Tracking', icon: 'accessibility-new' },
  history: { label: 'History & Stats', icon: 'calendar-month' },
  profile: { label: 'Profile & Settings', icon: 'person' },
};

function useIsKeyboardOpen(): boolean {
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setIsOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setIsOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return isOpen;
}

/** The floating pill. Its position and order come from Appearance and Layout in Settings. */
export function TabBar() {
  const insets = useSafeAreaInsets();
  const { profile, theme } = useApp();
  const { navPosition, tabOrder } = profile;
  // It would ride up on the keyboard and cover the box being typed in.
  const isHidden = useIsKeyboardOpen() && navPosition === 'bottom';
  const place =
    navPosition === 'top' ? { top: insets.top + NAV_MARGIN } : { bottom: insets.bottom + NAV_MARGIN };
  return (
    <View style={[styles.wrapper, place, isHidden && styles.hidden]}>
      <View accessibilityRole="tablist" style={[styles.pill, { backgroundColor: `${theme.glow.lift}F2` }]}>
        {tabOrder.map((id) => (
          <TabTrigger key={id} name={id} asChild>
            <TabButton id={id} />
          </TabTrigger>
        ))}
      </View>
    </View>
  );
}

/** `TabTrigger` passes the press handlers and `isFocused`. */
function TabButton({ id, isFocused, onPress }: TabTriggerSlotProps & { id: TabId }) {
  const { primary } = useTheme();
  const { label, icon } = TABS[id];
  return (
    <Tap
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      onPress={onPress}
      style={[
        styles.tab,
        isFocused && { backgroundColor: primary.base, borderColor: primary.bright },
      ]}
    >
      <Icon name={icon} size={22} color={isFocused ? primary.on : colors.textMuted} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: space.lg,
    right: space.lg,
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  hidden: { display: 'none' },
  pill: {
    flexDirection: 'row',
    gap: 6,
    height: NAV_HEIGHT,
    padding: 5,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outlineStrong,
  },
  tab: {
    width: 54,
    height: 54,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outline,
    backgroundColor: colors.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
