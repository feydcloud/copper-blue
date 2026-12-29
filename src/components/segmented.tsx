import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Tap } from '@/components/tap';
import { Txt } from '@/components/text';
import { cssEaseOut, duration } from '@/motion';
import { useTheme } from '@/state/app-state';
import { colors, radius } from '@/theme';

const GAP = 4;

interface Props<T extends string | number> {
  label: string;
  /** `weight` is the share of the width an option gets, 1 by default. Above 1, its text grows too. */
  options: readonly { value: T; label: string; weight?: number }[];
  value: T;
  onChange: (value: T) => void;
}

/** Pick one of a few options. `label` is for screen readers. */
export function Segmented<T extends string | number>({ label, options, value, onChange }: Props<T>) {
  const { primary } = useTheme();
  const [width, setWidth] = useState(0);
  const index = options.findIndex((option) => option.value === value);
  const weights = options.map(({ weight = 1 }) => weight);
  const sum = (values: number[]) => values.reduce((total, next) => total + next, 0);
  const unit = (width - GAP * (options.length + 1)) / sum(weights);
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={styles.group}
    >
      {width > 0 && index >= 0 && (
        <Animated.View
          style={[
            styles.thumb,
            {
              width: unit * weights[index],
              transform: [{ translateX: unit * sum(weights.slice(0, index)) + GAP * index }],
              transitionTimingFunction: cssEaseOut,
              backgroundColor: primary.base,
              backgroundImage: `linear-gradient(90deg, ${primary.base}, ${primary.bright})`,
            },
          ]}
        />
      )}
      {options.map((option, i) => {
        const isActive = option.value === value;
        return (
          <Tap
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: isActive }}
            onPress={() => onChange(option.value)}
            style={[styles.option, { flexGrow: weights[i] }]}
          >
            <Txt
              variant={weights[i] > 1 ? 'titleMd' : 'labelMd'}
              color={isActive ? primary.on : colors.textMuted}
              numberOfLines={1}
              style={styles.label}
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
    gap: GAP,
    padding: GAP,
    borderRadius: radius.full,
    backgroundColor: colors.input,
  },
  thumb: {
    position: 'absolute',
    top: GAP,
    bottom: GAP,
    left: GAP,
    borderRadius: radius.full,
    transitionProperty: ['transform', 'width'],
    transitionDuration: duration.fast,
  },
  option: {
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    minHeight: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Padding on the option itself would throw off its share of the width.
  label: { paddingHorizontal: 6 },
});
