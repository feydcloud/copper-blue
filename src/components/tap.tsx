import type { ReactNode } from 'react';
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { tick } from '@/utils/haptics';

interface Props extends Omit<PressableProps, 'style' | 'children'> {
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  /** Off for controls that trigger their own haptics. */
  haptic?: boolean;
}

/** The base of every button: press feedback, a light haptic click and a dimmed disabled state. */
export function Tap({ style, haptic = true, onPress, disabled, ...props }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={4}
      {...props}
      disabled={disabled}
      onPress={(event) => {
        if (haptic) tick();
        onPress?.(event);
      }}
      style={({ pressed }) => [
        style,
        pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] },
        disabled && { opacity: 0.4 },
      ]}
    />
  );
}
