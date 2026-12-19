import { StyleSheet, View } from 'react-native';

import { CardHeader } from '@/components/card';
import { CalendarPicker } from '@/components/calendar-picker';
import { Field, NumberField } from '@/components/field';
import { Segmented } from '@/components/segmented';
import { fromKg, toKg } from '@/db/helpers';
import type { Unit, UserProfile } from '@/db/schema';
import { space } from '@/theme';
import { fromFeetAndInches, toFeetAndInches } from '@/utils/format';

export const UNIT_OPTIONS = [
  { value: 'kg', label: 'Metric' },
  { value: 'lbs', label: 'Imperial' },
] as const;

export type BodyValues = Pick<UserProfile, 'name' | 'startDate' | 'heightCm' | 'weightKg'>;

interface Props {
  values: BodyValues;
  onChange: (values: BodyValues) => void;
  unit: Unit;
  onUnitChange: (unit: Unit) => void;
}

/**
 * Name, start date, height and weight. Values stay metric underneath, so switching units only
 * changes what is shown.
 */
export function BodyFields({ values, onChange, unit, onUnitChange }: Props) {
  const set = (patch: Partial<BodyValues>) => onChange({ ...values, ...patch });
  const height = values.heightCm === null ? null : toFeetAndInches(values.heightCm);
  const setHeight = (feet: number | null, inches: number | null) =>
    set({
      heightCm:
        feet === null && inches === null ? null : fromFeetAndInches(feet ?? 0, inches ?? 0),
    });

  return (
    <>
      <CardHeader title="Athlete Details">
        <View style={styles.units}>
          <Segmented
            label="Measurement units"
            options={UNIT_OPTIONS}
            value={unit}
            onChange={onUnitChange}
          />
        </View>
      </CardHeader>
      <View>
        <Field
          label="Name"
          value={values.name}
          onChangeText={(name) => set({ name })}
          placeholder="Enter your name"
          autoCapitalize="words"
          autoComplete="name"
          maxLength={40}
        />
      </View>
      <CalendarPicker
        label="Start Date"
        value={values.startDate}
        onChange={(startDate) => set({ startDate })}
      />
      <View style={styles.row}>
        {unit === 'kg' ? (
          <NumberField
            label="Height (cm)"
            suffix="cm"
            placeholder="178"
            allowDecimals
            value={values.heightCm === null ? null : Math.round(values.heightCm * 10) / 10}
            onChange={(heightCm) => set({ heightCm })}
          />
        ) : (
          <>
            <NumberField
              label="Height (ft)"
              suffix="ft"
              placeholder="5"
              value={height?.feet ?? null}
              onChange={(feet) => setHeight(feet, height?.inches ?? null)}
            />
            <NumberField
              label="(in)"
              suffix="in"
              placeholder="10"
              value={height?.inches ?? null}
              onChange={(inches) => setHeight(height?.feet ?? null, inches)}
            />
          </>
        )}
        <NumberField
          label={`Weight (${unit})`}
          suffix={unit}
          placeholder={unit === 'kg' ? '78.5' : '173'}
          allowDecimals
          value={values.weightKg === null ? null : fromKg(values.weightKg, unit)}
          onChange={(weight) => set({ weightKg: weight === null ? null : toKg(weight, unit) })}
        />
      </View>
    </>
  );
}

/** The reason the details can't be saved, or null if they are fine. */
export function checkBodyValues({ heightCm, weightKg }: BodyValues): string | null {
  if (heightCm !== null && (heightCm < 90 || heightCm > 250)) {
    return 'Check your height. It should be between 90 and 250 cm.';
  }
  if (weightKg !== null && (weightKg < 25 || weightKg > 350)) {
    return 'Check your weight. It should be between 25 and 350 kg.';
  }
  return null;
}

const styles = StyleSheet.create({
  units: { width: 160 },
  row: { flexDirection: 'row', gap: space.md },
});
