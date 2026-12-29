import Animated from 'react-native-reanimated';

import { Icon } from '@/components/icon';
import { cssEaseOut, duration } from '@/motion';

interface Props {
  isOpen: boolean;
  size?: number;
  color?: string;
}

/** Points down, and turns over when its section opens. */
export function Chevron({ isOpen, size, color }: Props) {
  return (
    <Animated.View
      style={{
        transform: [{ rotate: isOpen ? '180deg' : '0deg' }],
        transitionProperty: 'transform',
        transitionDuration: duration.fast,
        transitionTimingFunction: cssEaseOut,
      }}
    >
      <Icon name="expand-more" size={size} color={color} />
    </Animated.View>
  );
}
