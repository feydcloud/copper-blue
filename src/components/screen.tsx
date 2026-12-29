import { useEffect, useRef, type ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glow } from '@/components/glow';
import { NAV_HEIGHT, NAV_MARGIN } from '@/components/tab-bar';
import { Txt } from '@/components/text';
import { useApp } from '@/state/app-state';
import { colors, space } from '@/theme';

/** Keeps the end of the page reachable while an overlay is up. */
const OVERLAY_SPACE = 100;

interface Props {
  eyebrow?: string;
  title: string;
  /** Shown to the left of the title, such as a back button. */
  leading?: ReactNode;
  /** Shown to the right of the title. */
  trailing?: ReactNode;
  /** False for screens outside the tabs, which have no navigation bar to leave room for. */
  hasNav?: boolean;
  /** A bar that floats over the bottom of the page and stays put while it scrolls. */
  overlay?: ReactNode;
  /** The page goes back to the top when this changes. */
  scrollKey?: string;
  children: ReactNode;
}

/** A scrolling page with the standard header, clear of the status bar and the navigation bar. */
export function Screen({
  eyebrow,
  title,
  leading,
  trailing,
  hasNav = true,
  overlay,
  scrollKey,
  children,
}: Props) {
  const insets = useSafeAreaInsets();
  const { profile, theme } = useApp();
  const { navPosition } = profile;
  const navSpace = hasNav ? NAV_HEIGHT + NAV_MARGIN * 2 : 0;
  const isTop = navPosition === 'top';
  const scroller = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ y: 0, animated: false });
  }, [scrollKey]);

  return (
    <View
      style={[
        styles.screen,
        {
          paddingTop: insets.top,
          backgroundColor: theme.glow.surface,
          backgroundImage: `linear-gradient(180deg, ${theme.glow.surface}, ${theme.glow.lift})`,
        },
      ]}
    >
      <Glow />
      <ScrollView
        ref={scroller}
        automaticallyAdjustKeyboardInsets
        // Browsers would count the scroll that brings a box into view as a drag.
        keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: space.md + (isTop ? navSpace : 0),
            paddingBottom:
              insets.bottom + space.xl + (isTop ? 0 : navSpace) + (overlay ? OVERLAY_SPACE : 0),
          },
        ]}
      >
        <View style={styles.header}>
          {leading}
          <View style={styles.titles}>
            {eyebrow !== undefined && (
              <Txt variant="labelMd" color={colors.textMuted} numberOfLines={1}>
                {eyebrow}
              </Txt>
            )}
            <Txt variant="headlineLg" accessibilityRole="header" numberOfLines={2}>
              {title}
            </Txt>
          </View>
          {trailing}
        </View>
        {children}
      </ScrollView>
      {overlay}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: space.lg,
    gap: space.lg,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 },
  titles: { flex: 1, gap: 2 },
});
