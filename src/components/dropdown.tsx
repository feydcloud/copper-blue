import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Chip, ChipRow } from '@/components/chip';
import { Icon } from '@/components/icon';
import { Tap } from '@/components/tap';
import { Txt } from '@/components/text';
import { useTheme } from '@/state/app-state';
import { colors, radius, space } from '@/theme';

interface Props {
  eyebrow?: string;
  title: string;
  /** Short facts that stay visible while the section is closed. */
  facts: string[];
  children: ReactNode;
}

export function Dropdown({ eyebrow, title, facts, children }: Props) {
  const { primary } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <View style={styles.section}>
      <Tap
        accessibilityLabel={title}
        accessibilityState={{ expanded: isOpen }}
        onPress={() => setIsOpen(!isOpen)}
        style={[styles.toggle, { borderColor: `${primary.base}59` }]}
      >
        <View style={styles.row}>
          <View style={styles.titles}>
            {eyebrow && (
              <Txt variant="labelSm" color={primary.bright}>
                {eyebrow}
              </Txt>
            )}
            <Txt variant="titleLg">{title}</Txt>
          </View>
          <View style={[styles.chevron, { backgroundColor: primary.container }]}>
            <Icon name={isOpen ? 'expand-less' : 'expand-more'} color={primary.bright} />
          </View>
        </View>
        <ChipRow>
          {facts.map((fact) => (
            <Chip key={fact} label={fact} />
          ))}
        </ChipRow>
      </Tap>
      {isOpen && (
        <Animated.View entering={FadeIn.duration(220)} style={styles.section}>
          {children}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.md },
  toggle: {
    gap: space.sm,
    padding: space.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    backgroundColor: colors.card,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  titles: { flex: 1, gap: 2 },
  chevron: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
