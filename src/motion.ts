import { Easing as CoreEasing } from 'react-native';
import { cubicBezier, Easing } from 'react-native-reanimated';

/** Milliseconds. Nothing in the interface takes longer than `slow`, apart from the gauge. */
export const duration = { press: 120, fast: 180, slow: 240, gauge: 600 } as const;

/** Starts fast and settles gently. For `withTiming` and `entering`. */
export const easeOut = Easing.bezier(0.23, 1, 0.32, 1);

/** The same curve for `transitionTimingFunction` in styles. */
export const cssEaseOut = cubicBezier(0.23, 1, 0.32, 1);

/** The same curve for the built-in `Animated`, which only `Tap` uses. */
export const pressEaseOut = CoreEasing.bezier(0.23, 1, 0.32, 1);
