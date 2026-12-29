import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { Tap } from '@/components/tap';
import { Txt } from '@/components/text';
import { useTheme } from '@/state/app-state';
import { colors, radius } from '@/theme';

type Tone = 'neutral' | 'primary' | 'secondary' | 'success';

interface Props {
  label: string;
  tone?: Tone;
  icon?: IconName;
  /** Makes the chip a button. */
  onPress?: () => void;
  accessibilityLabel?: string;
  selected?: boolean;
  disabled?: boolean;
}

export function Chip({
  label,
  tone = 'neutral',
  icon,
  onPress,
  accessibilityLabel,
  selected,
  disabled,
}: Props) {
  const { primary, secondary } = useTheme();
  const [background, color] = {
    neutral: [colors.input, colors.text],
    primary: [primary.container, primary.onContainer],
    secondary: [secondary.container, secondary.onContainer],
    success: [colors.successContainer, colors.onSuccessContainer],
  }[tone];
  const content = (
    <>
      {icon && <Icon name={icon} size={14} color={color} />}
      <Txt variant="labelSm" color={color}>
        {label}
      </Txt>
    </>
  );
  if (!onPress) return <View style={[styles.chip, { backgroundColor: background }]}>{content}</View>;
  return (
    <Tap
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={[styles.chip, styles.action, { backgroundColor: background }]}
    >
      {content}
    </Tap>
  );
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outline,
  },
  action: { paddingVertical: 8, paddingHorizontal: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
