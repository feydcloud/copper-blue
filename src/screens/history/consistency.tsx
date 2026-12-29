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
  getPeriodRange,
  type CalendarDay,
  type Period,
  type PeriodStats,
  type WorkoutDetail,
} from '@/db/helpers';
import { useApp } from '@/state/app-state';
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

/** Everything the card shows for one day, month or year. */
export interface HistoryView {
  period: Period;
  date: string;
  stats: PeriodStats;
  /** Every day of the period. */
  days: CalendarDay[];
  /** The workouts of `date`. Left out for a year. */
  workouts: WorkoutDetail[];
}

interface Props {
  period: Period;
  onPeriodChange: (period: Period) => void;
  date: string;
  onDateChange: (date: string) => void;
  /** What is on screen. It trails `period` and `date` for a moment, while the next view loads. */
  view: HistoryView;
}

export function Consistency({ period, onPeriodChange, date, onDateChange, view }: Props) {
  const { theme } = useApp();
  const percent = view.stats.consistencyPercent;
  const shown = view.period;
  return (
    <Card>
      <CardHeader title="Consistency">
        <Txt variant="labelMd" color={theme.primary.bright}>
          {percent === null ? 'Nothing planned yet' : `${percent}% this ${PERIOD_NAMES[shown]}`}
        </Txt>
      </CardHeader>
      <Segmented
        label="Heatmap timeframe"
        options={PERIODS}
        value={period}
        onChange={onPeriodChange}
      />
      {shown === 'year' ? (
        <YearPanel
          year={view.date.slice(0, 4)}
          days={view.days}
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
              label={`Previous ${PERIOD_NAMES[shown]}`}
              onPress={() =>
                onDateChange(
                  addDays(shown === 'day' ? date : getPeriodRange('month', date).from, -1),
                )
              }
            />
            <Txt variant="titleMd" style={styles.heading}>
              {shown === 'day' ? formatFullDate(view.date) : formatMonth(view.date)}
            </Txt>
            <IconButton
              icon="chevron-right"
              label={`Next ${PERIOD_NAMES[shown]}`}
              onPress={() =>
                onDateChange(addDays(shown === 'day' ? date : getPeriodRange('month', date).to, 1))
              }
            />
          </View>
          {shown === 'month' && (
            <MonthGrid days={view.days} selected={date} onSelect={onDateChange} />
          )}
          <DayDetail view={view} />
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

interface MonthGridProps {
  days: CalendarDay[];
  selected: string;
  onSelect: (date: string) => void;
}

function MonthGrid({ days, selected, onSelect }: MonthGridProps) {
  const { theme, today } = useApp();
  const byDate = new Map(days.map((day) => [day.date, day]));
  return (
    <View>
      <WeekdayHeader />
      <View style={styles.grid}>
        {getMonthCells(days[0].date).map((cell, i) => {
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
                accessibilityState={{ selected: cell === selected }}
                hitSlop={2}
                onPress={() => onSelect(cell)}
                style={[
                  styles.day,
                  cellStyle(day, theme),
                  cell === selected && { borderColor: colors.text },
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

function DayDetail({ view: { date, days, workouts } }: { view: HistoryView }) {
  if (workouts.length > 0) {
    return workouts.map((workout) => <WorkoutCard key={workout.id} workout={workout} />);
  }
  const status = days.find((day) => day.date === date)!.status;
  return (
    <Panel style={styles.header}>
      <View style={styles.grow}>
        <Txt variant="labelSm" color={colors.textMuted}>
          {formatShortDate(date)}
        </Txt>
        <Txt variant="titleMd">{STATUS_LABELS[status]}</Txt>
      </View>
      <Chip
        label={status === 'upcoming' ? 'Upcoming' : 'No sets'}
        tone={status === 'upcoming' ? 'primary' : 'neutral'}
      />
    </Panel>
  );
}

function YearPanel({
  year,
  days,
  onOpenMonth,
}: {
  year: string;
  days: CalendarDay[];
  onOpenMonth: (date: string) => void;
}) {
  const { theme } = useApp();
  const sessions = days.reduce((sum, day) => sum + day.workouts, 0);
  return (
    <>
      <Txt variant="labelSm" color={colors.textMuted}>
        Jan – Dec {year} • {sessions} {sessions === 1 ? 'session' : 'sessions'}
      </Txt>
      <View style={styles.months}>
        {MONTHS.map((name, i) => {
          const month = `${year}-${String(i + 1).padStart(2, '0')}`;
          const own = days.filter((day) => day.date.startsWith(month));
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
