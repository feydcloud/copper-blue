import { Text, type TextProps } from 'react-native';

import { colors, type } from '@/theme';

interface Props extends TextProps {
  variant?: keyof typeof type;
  color?: string;
}

/** Every piece of text in the app. Scales with the phone's font size, up to a point. */
export function Txt({ variant = 'bodyMd', color = colors.text, style, ...props }: Props) {
  return <Text maxFontSizeMultiplier={1.4} {...props} style={[type[variant], { color }, style]} />;
}
