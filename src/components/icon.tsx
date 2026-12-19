import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ComponentProps } from 'react';

import { colors } from '@/theme';

export type IconName = ComponentProps<typeof MaterialIcons>['name'];

interface Props {
  name: IconName;
  size?: number;
  color?: string;
}

/** Decorative: the control around it carries the accessibility label. */
export function Icon({ name, size = 20, color = colors.text }: Props) {
  return <MaterialIcons name={name} size={size} color={color} importantForAccessibility="no" />;
}
