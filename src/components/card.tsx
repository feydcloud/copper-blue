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

/** A lighter box inside a card. */
export function Panel({ children, style }: Props) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

interface HeaderProps {
  title: string;
  subtitle?: string;
  children?: ReactNode;
}

/** A card title with something on the right. */
export function CardHeader({ title, subtitle, children }: HeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.title}>
        <Txt variant="titleLg" accessibilityRole="header">
          {title}
        </Txt>
        {subtitle !== undefined && (
          <Txt variant="labelMd" color={colors.textMuted}>
            {subtitle}
          </Txt>
        )}
      </View>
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
    padding: 18,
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
