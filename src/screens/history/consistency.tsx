import { StyleSheet, View } from 'react-native';

import { formatMonth, getMonthCells, WeekdayHeader } from '@/components/calendar-picker';
import { IconButton } from '@/components/button';
import { Card, CardHeader, Panel } from '@/components/card';
import { Chip } from '@/components/chip';
import { Segmented } from '@/components/segmented';
import { Tap } from '@/components/tap';
import { Txt } from '@/components/text';
import {
  addDays,
  getCalendar,
  getPeriodRange,
  getWorkouts,
  type CalendarDay,
  type Period,
  type PeriodStats,
} from '@/db/helpers';
import { useApp, useQuery } from '@/state/app-state';
import { colors, radius, space, type Theme } from '@/theme';
import { formatFullDate, formatShortDate, MONTHS } from '@/utils/format';

import { WorkoutCard } from './workout-card';

const PERIODS = [
  { value: 'day', label: 'Day' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
] as const;
const PERIOD_NAMES: Record<Period, string> = { day: 'day', month: 'month', year: 'year' };

const STATUS_LABELS: Record<CalendarDay['status'], string> = {
  worked: 'Workout',
  rest: 'Rest Day',
  missed: 'No Workout',
  open: 'Not Logged Yet',
  upcoming: 'Upcoming',
  'before-start': 'Before You Started',
};

function cellStyle(day: CalendarDay | undefined, { primary, secondary }: Theme) {
  if (day?.status === 'worked') {
    return { backgroundColor: day.prs > 0 ? secondary.base : primary.base };
  }
  if (day?.status === 'upcoming' || day?.status === 'open') {
    return { backgroundColor: 'transparent', borderColor: `${primary.base}80` };
  }
  return { backgroundColor: day?.status === 'before-start' ? 'transparent' : colors.input };
}

interface Props {
  period: Period;
  onPeriodChange: (period: Period) => void;
  date: string;
  onDateChange: (date: string) => void;
  stats: PeriodStats | undefined;
}

export function Consistency({ period, onPeriodChange, date, onDateChange, stats }: Props) {
  const { theme } = useApp();
  const percent = stats?.consistencyPercent ?? null;
  return (
    <Card>
      <CardHeader title="Consistency">
        <Txt variant="labelMd" color={theme.primary.bright}>
          {percent === null ? 'Nothing planned yet' : `${percent}% this ${PERIOD_NAMES[period]}`}
        </Txt>
      </CardHeader>
      <Segmented
        label="Heatmap timeframe"
        options={PERIODS}
        value={period}
        onChange={onPeriodChange}
      />
      {period === 'year' ? (
        <YearPanel
          year={date.slice(0, 4)}
          onOpenMonth={(month) => {
            onDateChange(month);
            onPeriodChange('month');
          }}
        />
      ) : (
        <>
          <View style={styles.header}>
            <IconButton
              icon="chevron-left"
              label={`Previous ${PERIOD_NAMES[period]}`}
              onPress={() =>
                onDateChange(
                  addDays(period === 'day' ? date : getPeriodRange('month', date).from, -1),
                )
              }
            />
            <Txt variant="titleMd" style={styles.heading}>
              {period === 'day' ? formatFullDate(date) : formatMonth(date)}
            </Txt>
            <IconButton
              icon="chevron-right"
              label={`Next ${PERIOD_NAMES[period]}`}
              onPress={() =>
                onDateChange(addDays(period === 'day' ? date : getPeriodRange('month', date).to, 1))
              }
            />
          </View>
          {period === 'month' && <MonthGrid date={date} onSelect={onDateChange} />}
          <DayDetail date={date} />
        </>
      )}
      <View style={styles.legend}>
        <LegendItem label="Workout" color={theme.primary.base} />
        <LegendItem label="PR" color={theme.secondary.base} />
        <LegendItem label="Rest" color={colors.input} />
        <LegendItem label="Next" color="transparent" border={theme.primary.base} />
      </View>
    </Card>
  );
}

function LegendItem({ label, color, border }: { label: string; color: string; border?: string }) {
  return (
    <View style={styles.legendItem}>
      <View
        style={[styles.swatch, { backgroundColor: color, borderColor: border ?? 'transparent' }]}
      />
      <Txt variant="labelSm" color={colors.textMuted}>
        {label}
      </Txt>
    </View>
  );
}

function MonthGrid({ date, onSelect }: { date: string; onSelect: (date: string) => void }) {
  const { theme, today } = useApp();
  const { from, to } = getPeriodRange('month', date);
  const days = useQuery(`calendar-${from}`, (db) => getCalendar(db, from, to));
  const byDate = new Map(days?.map((day) => [day.date, day]));
  return (
    <View>
      <WeekdayHeader />
      <View style={styles.grid}>
        {getMonthCells(date).map((cell, i) => {
          if (!cell) return <View key={i} style={styles.cell} />;
          const day = byDate.get(cell);
          const textColor =
            day?.status !== 'worked'
              ? colors.textMuted
              : day.prs > 0
                ? theme.secondary.on
                : theme.primary.on;
          return (
            <View key={i} style={styles.cell}>
              <Tap
                accessibilityLabel={`${formatShortDate(cell)}, ${day ? STATUS_LABELS[day.status] : ''}${
                  day && day.prs > 0 ? ', PR' : ''
                }`}
                accessibilityState={{ selected: cell === date }}
                hitSlop={2}
                onPress={() => onSelect(cell)}
                style={[
                  styles.day,
                  cellStyle(day, theme),
                  cell === date && { borderColor: colors.text },
                ]}
              >
                <Txt
                  variant="labelMd"
                  color={cell === today && day?.status !== 'worked' ? colors.text : textColor}
                >
                  {Number(cell.slice(8))}
                </Txt>
              </Tap>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function DayDetail({ date }: { date: string }) {
  const data = useQuery(`day-${date}`, async (db) => ({
    date,
    workouts: await getWorkouts(db, date, date),
    day: (await getCalendar(db, date, date))[0],
  }));
  // The old day stays in `data` until the new one has loaded.
  if (data?.date !== date) return null;
  if (data.workouts.length > 0) {
    return data.workouts.map((workout) => <WorkoutCard key={workout.id} workout={workout} />);
  }
  return (
    <Panel style={styles.header}>
      <View style={styles.grow}>
        <Txt variant="labelSm" color={colors.textMuted}>
          {formatShortDate(date)}
        </Txt>
        <Txt variant="titleMd">{STATUS_LABELS[data.day.status]}</Txt>
      </View>
      <Chip
        label={data.day.status === 'upcoming' ? 'Upcoming' : 'No sets'}
        tone={data.day.status === 'upcoming' ? 'primary' : 'neutral'}
      />
    </Panel>
  );
}

function YearPanel({
  year,
  onOpenMonth,
}: {
  year: string;
  onOpenMonth: (date: string) => void;
}) {
  const { theme } = useApp();
  const days = useQuery(`year-${year}`, (db) => getCalendar(db, `${year}-01-01`, `${year}-12-31`));
  const sessions = days?.reduce((sum, day) => sum + day.workouts, 0) ?? 0;
  return (
    <>
      <Txt variant="labelSm" color={colors.textMuted}>
        Jan – Dec {year} • {sessions} {sessions === 1 ? 'session' : 'sessions'}
      </Txt>
      <View style={styles.months}>
        {MONTHS.map((name, i) => {
          const month = `${year}-${String(i + 1).padStart(2, '0')}`;
          const own = days?.filter((day) => day.date.startsWith(month)) ?? [];
          const count = own.reduce((sum, day) => sum + day.workouts, 0);
          return (
            <Tap
              key={name}
              accessibilityLabel={`${name} ${year}, ${count} sessions`}
              onPress={() => onOpenMonth(`${month}-01`)}
              style={styles.monthCell}
            >
              <View style={styles.header}>
                <Txt variant="labelSm" style={styles.grow}>
                  {name.slice(0, 3)}
                </Txt>
                <Txt variant="labelSm" color={colors.textMuted}>
                  {count}
                </Txt>
              </View>
              <View style={styles.dots}>
                {own.map((day) => (
                  <View key={day.date} style={[styles.dayDot, cellStyle(day, theme)]} />
                ))}
              </View>
            </Tap>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  heading: { flex: 1, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, padding: 3 },
  day: {
    height: 40,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 12, height: 12, borderRadius: 4, borderWidth: 1.5 },
  months: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  monthCell: {
    flexGrow: 1,
    flexBasis: '30%',
    gap: 6,
    padding: space.sm,
    borderRadius: radius.md,
    backgroundColor: colors.panel,
  },
  dots: { flexDirection: 'row', flexWrap: 'wrap', gap: 3 },
  dayDot: {
    width: 8,
    height: 8,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: 'transparent',
  },
});
