import { StyleSheet, View } from 'react-native';

import { Tap } from '@/components/tap';
import { Txt } from '@/components/text';
import { useTheme } from '@/state/app-state';
import { colors, radius } from '@/theme';

interface Props<T extends string | number> {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Pick one of a few options. `label` is for screen readers. */
export function Segmented<T extends string | number>({ label, options, value, onChange }: Props<T>) {
  const { primary } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.group}>
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <Tap
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: isActive }}
            onPress={() => onChange(option.value)}
            style={[styles.option, isActive && { backgroundColor: primary.base }]}
          >
            <Txt
              variant="labelMd"
              color={isActive ? primary.on : colors.textMuted}
              numberOfLines={1}
            >
              {option.label}
            </Txt>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: radius.full,
    backgroundColor: colors.input,
  },
  option: {
    flex: 1,
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
