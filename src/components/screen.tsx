import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NAV_HEIGHT, NAV_MARGIN } from '@/components/tab-bar';
import { Txt } from '@/components/text';
import { useApp } from '@/state/app-state';
import { colors, space } from '@/theme';

interface Props {
  eyebrow?: string;
  title: string;
  /** Shown to the left of the title, such as a back button. */
  leading?: ReactNode;
  /** Shown to the right of the title. */
  trailing?: ReactNode;
  /** False for screens outside the tabs, which have no navigation bar to leave room for. */
  hasNav?: boolean;
  children: ReactNode;
}

/** A scrolling page with the standard header, clear of the status bar and the navigation bar. */
export function Screen({ eyebrow, title, leading, trailing, hasNav = true, children }: Props) {
  const insets = useSafeAreaInsets();
  const { navPosition } = useApp().profile;
  const navSpace = hasNav ? NAV_HEIGHT + NAV_MARGIN * 2 : 0;
  const isTop = navPosition === 'top';

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: space.md + (isTop ? navSpace : 0),
            paddingBottom: insets.bottom + space.xl + (isTop ? 0 : navSpace),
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: space.lg,
    gap: space.lg,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  titles: { flex: 1, gap: 2 },
});
