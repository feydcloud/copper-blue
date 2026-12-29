import { useState, type ReactNode } from 'react';
import {
  Animated,
  Keyboard,
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { duration, pressEaseOut } from '@/motion';
import { tick } from '@/utils/haptics';

// The built-in `Animated`, not Reanimated: a screen can hold a hundred of these, and it costs
// nothing until the first press. It then runs on the UI thread as well.
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface Props extends Omit<PressableProps, 'style' | 'children'> {
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  /** Off for controls that trigger their own haptics. */
  haptic?: boolean;
}

function createPress() {
  const value = new Animated.Value(0);
  return {
    value,
    opacity: value.interpolate({ inputRange: [0, 1], outputRange: [1, 0.85] }),
    transform: [{ scale: value.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] }) }],
  };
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
  const [press] = useState(createPress);

  function animate(toValue: 0 | 1) {
    Animated.timing(press.value, {
      toValue,
      duration: toValue ? duration.press : duration.fast,
      easing: pressEaseOut,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }

  return (
    <AnimatedPressable
      accessibilityRole="button"
      hitSlop={4}
      {...props}
      disabled={disabled}
      onPressIn={(event) => {
        animate(1);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        animate(0);
        onPressOut?.(event);
      }}
      onPress={(event) => {
        // Without this, Android moves the focus to the next number box when the one in use goes
        // away or gets locked, and opens the keyboard again.
        Keyboard.dismiss();
        if (haptic) tick();
        onPress?.(event);
      }}
      style={[
        style,
        disabled ? { opacity: 0.4 } : { opacity: press.opacity, transform: press.transform },
      ]}
    />
  );
}
