import { useState, type ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { cssEaseOut, duration } from '@/motion';
import { tick } from '@/utils/haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface Props extends Omit<PressableProps, 'style' | 'children'> {
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  /** Off for controls that trigger their own haptics. */
  haptic?: boolean;
}

/** The base of every button: press feedback, a light haptic click and a dimmed disabled state. */
export function Tap({
  style,
  haptic = true,
  onPress,
  onPressIn,
  onPressOut,
  disabled,
  ...props
}: Props) {
  const [isPressed, setIsPressed] = useState(false);
  const isDown = isPressed && !disabled;
  return (
    <AnimatedPressable
      accessibilityRole="button"
      hitSlop={4}
      {...props}
      disabled={disabled}
      onPressIn={(event) => {
        setIsPressed(true);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setIsPressed(false);
        onPressOut?.(event);
      }}
      onPress={(event) => {
        if (haptic) tick();
        onPress?.(event);
      }}
      style={[
        style,
        {
          opacity: disabled ? 0.4 : isDown ? 0.85 : 1,
          transform: [{ scale: isDown ? 0.97 : 1 }],
          transitionProperty: ['opacity', 'transform'],
          transitionDuration: duration.press,
          transitionTimingFunction: cssEaseOut,
        },
      ]}
    />
  );
}
