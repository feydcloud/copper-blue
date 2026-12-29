import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { Tap } from '@/components/tap';
import { Txt } from '@/components/text';
import { useTheme } from '@/state/app-state';
import { colors, radius, space } from '@/theme';

type Kind = 'primary' | 'secondary' | 'danger';

interface ButtonProps {
  label: string;
  onPress: () => void;
  kind?: Kind;
  icon?: IconName;
  /** Puts the icon after the label. */
  iconLast?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  onPress,
  kind = 'secondary',
  icon,
  iconLast,
  disabled,
  style,
}: ButtonProps) {
  const { primary } = useTheme();
  const looks = {
    primary: {
      color: primary.on,
      box: {
        backgroundColor: primary.base,
        backgroundImage: `linear-gradient(90deg, ${primary.bright}, ${primary.base})`,
        boxShadow: `0 8px 24px ${primary.base}33`,
      },
    },
    secondary: {
      color: colors.text,
      box: { backgroundColor: colors.panel, borderColor: colors.outlineStrong },
    },
    danger: { color: colors.onErrorContainer, box: { backgroundColor: colors.errorContainer } },
  }[kind];
  const iconView = icon && <Icon name={icon} size={18} color={looks.color} />;

  return (
    <Tap
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, looks.box, style]}
    >
      {!iconLast && iconView}
      <Txt variant="labelLg" color={looks.color} numberOfLines={1} style={styles.label}>
        {label}
      </Txt>
      {iconLast && iconView}
    </Tap>
  );
}

interface IconButtonProps {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  background?: string;
  size?: number;
  disabled?: boolean;
  haptic?: boolean;
}

export function IconButton({
  icon,
  label,
  onPress,
  color = colors.textMuted,
  background = colors.input,
  size = 40,
  disabled,
  haptic,
}: IconButtonProps) {
  return (
    <Tap
      accessibilityLabel={label}
      disabled={disabled}
      haptic={haptic}
      onPress={onPress}
      style={[styles.icon, { width: size, height: size, backgroundColor: background }]}
    >
      <Icon name={icon} size={Math.round(size * 0.5)} color={color} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: space.lg,
    borderRadius: radius.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  label: { flexShrink: 1 },
  icon: {
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
