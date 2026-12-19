import { useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
} from 'react-native';

import { Txt } from '@/components/text';
import { useTheme } from '@/state/app-state';
import { colors, radius, space, type } from '@/theme';
import { parseNumber } from '@/utils/format';

interface FieldProps extends TextInputProps {
  label: string;
  /** Unit shown inside the box, such as "kg". */
  suffix?: string;
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean;
}

export function Field({ label, suffix, hideLabel, style, ...props }: FieldProps) {
  const { primary } = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  return (
    <View style={styles.field}>
      {!hideLabel && (
        <Txt variant="labelMd" color={colors.textMuted}>
          {label}
        </Txt>
      )}
      <View style={[styles.box, isFocused && { borderColor: primary.base }]}>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.textFaint}
          selectionColor={primary.base}
          maxFontSizeMultiplier={1.4}
          {...props}
          onFocus={(event) => {
            setIsFocused(true);
            props.onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            props.onBlur?.(event);
          }}
          style={[styles.input, style]}
        />
        {suffix && (
          <Txt variant="labelMd" color={colors.textMuted}>
            {suffix}
          </Txt>
        )}
      </View>
    </View>
  );
}

interface NumberInputProps {
  label: string;
  value: number | null;
  /** Called on every keystroke that leaves a valid number. Null when the box is emptied. */
  onChange: (value: number | null) => void;
  allowDecimals?: boolean;
  editable?: boolean;
  style?: StyleProp<TextStyle>;
}

/**
 * Keeps the text exactly as typed while the box is in use, so "22." isn't turned into "22", and
 * shows the stored value the rest of the time.
 */
function useNumberText({ value, onChange }: Pick<NumberInputProps, 'value' | 'onChange'>) {
  const [draft, setDraft] = useState<string | null>(null);
  return {
    value: draft ?? (value === null ? '' : String(value)),
    onFocus: () => setDraft(value === null ? '' : String(value)),
    onBlur: () => setDraft(null),
    onChangeText: (text: string) => {
      setDraft(text);
      const next = parseNumber(text);
      if (text.trim() === '') onChange(null);
      else if (next !== null && next >= 0) onChange(next);
    },
  };
}

/** A bare number box for set rows and steppers. */
export function NumberInput({
  label,
  value,
  onChange,
  allowDecimals,
  editable = true,
  style,
}: NumberInputProps) {
  const { primary } = useTheme();
  return (
    <TextInput
      {...useNumberText({ value, onChange })}
      accessibilityLabel={label}
      editable={editable}
      inputMode={allowDecimals ? 'decimal' : 'numeric'}
      selectTextOnFocus
      selectionColor={primary.base}
      maxFontSizeMultiplier={1.2}
      style={[styles.number, style]}
    />
  );
}

/** A labelled number box for forms. */
export function NumberField({
  allowDecimals,
  value,
  onChange,
  ...props
}: Omit<FieldProps, 'value' | 'onChange'> & Omit<NumberInputProps, 'editable' | 'style'>) {
  return (
    <Field
      {...props}
      {...useNumberText({ value, onChange })}
      inputMode={allowDecimals ? 'decimal' : 'numeric'}
      selectTextOnFocus
    />
  );
}

const styles = StyleSheet.create({
  field: { flex: 1, gap: 6 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 46,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: colors.input,
  },
  input: {
    ...type.bodyMd,
    lineHeight: undefined,
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    paddingVertical: 0,
    color: colors.text,
    outlineWidth: 0,
  },
  number: {
    ...type.labelLg,
    lineHeight: undefined,
    padding: 0,
    minWidth: 0,
    textAlign: 'center',
    color: colors.text,
    outlineWidth: 0,
  },
});
