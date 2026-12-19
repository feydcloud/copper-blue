import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Txt } from '@/components/text';
import { colors, radius, space } from '@/theme';

interface Props {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Card({ children, style }: Props) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** A darker box inside a card. */
export function Panel({ children, style }: Props) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

/** A card title with something on the right. */
export function CardHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <View style={styles.header}>
      <Txt variant="titleLg" accessibilityRole="header" style={styles.title}>
        {title}
      </Txt>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.outline,
    padding: space.lg,
    gap: space.md,
  },
  panel: {
    backgroundColor: colors.panel,
    borderRadius: radius.md,
    padding: space.md,
    gap: space.sm,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  title: { flex: 1 },
});
