import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/button';
import { Chevron } from '@/components/chevron';
import { Chip } from '@/components/chip';
import { Icon } from '@/components/icon';
import { Panel } from '@/components/card';
import { Tap } from '@/components/tap';
import { Txt } from '@/components/text';
import { addDays, daysBetween, getPeriodRange, startOfWeek } from '@/db/helpers';
import { useApp } from '@/state/app-state';
import { colors, radius, space } from '@/theme';
import { formatFullDate, MONTHS, WEEKDAY_INITIALS } from '@/utils/format';

/** The Monday-first grid for a month. Null for the cells before the 1st. */
export function getMonthCells(date: string): (string | null)[] {
  const { from, to } = getPeriodRange('month', date);
  const blanks = daysBetween(startOfWeek(from), from);
  const days = daysBetween(from, to) + 1;
  return [
    ...Array.from({ length: blanks }, () => null),
    ...Array.from({ length: days }, (_, i) => addDays(from, i)),
  ];
}

export function formatMonth(date: string): string {
  return `${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;
}

export function WeekdayHeader() {
  return (
    <View style={styles.grid}>
      {WEEKDAY_INITIALS.map((initial, i) => (
        <View key={i} style={styles.cell}>
          <Txt variant="labelSm" color={colors.textFaint}>
            {initial}
          </Txt>
        </View>
      ))}
    </View>
  );
}

interface Props {
  label: string;
  value: string;
  onChange: (date: string) => void;
}

/** A date field that opens a month calendar underneath. */
export function CalendarPicker({ label, value, onChange }: Props) {
  const { theme, today } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [month, setMonth] = useState(value);

  function pick(date: string) {
    onChange(date);
    setMonth(date);
    setIsOpen(false);
  }

  return (
    <View style={styles.field}>
      <Txt variant="labelMd" color={colors.textMuted}>
        {label}
      </Txt>
      <Tap
        accessibilityLabel={`${label}, ${formatFullDate(value)}`}
        accessibilityState={{ expanded: isOpen }}
        onPress={() => {
          setMonth(value);
          setIsOpen(!isOpen);
        }}
        style={styles.trigger}
      >
        <Icon name="calendar-today" size={18} color={theme.primary.bright} />
        <Txt variant="labelLg" style={styles.value}>
          {formatFullDate(value)}
        </Txt>
        {value === today && <Chip label="Today" tone="primary" />}
        <Chevron isOpen={isOpen} color={colors.textMuted} />
      </Tap>
      {isOpen && (
        <Panel>
          <View style={styles.header}>
            <IconButton
              icon="chevron-left"
              label="Previous month"
              onPress={() => setMonth(addDays(getPeriodRange('month', month).from, -1))}
            />
            <Txt variant="labelLg" style={styles.month}>
              {formatMonth(month)}
            </Txt>
            <Chip label="Today" tone="primary" onPress={() => pick(today)} />
            <IconButton
              icon="chevron-right"
              label="Next month"
              onPress={() => setMonth(addDays(getPeriodRange('month', month).to, 1))}
            />
          </View>
          <WeekdayHeader />
          <View style={styles.grid}>
            {getMonthCells(month).map((date, i) => {
              if (!date) return <View key={i} style={styles.cell} />;
              const isSelected = date === value;
              return (
                <View key={i} style={styles.cell}>
                  <Tap
                    accessibilityLabel={formatFullDate(date)}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => pick(date)}
                    style={[
                      styles.day,
                      date === today && { borderColor: theme.secondary.base },
                      isSelected && { backgroundColor: theme.primary.base },
                    ]}
                  >
                    <Txt variant="labelMd" color={isSelected ? theme.primary.on : colors.text}>
                      {Number(date.slice(8))}
                    </Txt>
                  </Tap>
                </View>
              );
            })}
          </View>
        </Panel>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 46,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.input,
  },
  value: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  month: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', justifyContent: 'center', padding: 2 },
  day: {
    width: '100%',
    height: 36,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
