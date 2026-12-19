import { StyleSheet, View } from 'react-native';

import { Button, IconButton } from '@/components/button';
import { Card, CardHeader } from '@/components/card';
import { Segmented } from '@/components/segmented';
import { Txt } from '@/components/text';
import {
  clearYearlyDayOffset,
  getYearlyStats,
  setYearlyDayCount,
  updateProfile,
} from '@/db/helpers';
import { DaysWorkedPanel } from '@/screens/profile';
import { useApp, useQuery } from '@/state/app-state';
import { colors, space } from '@/theme';
import { formatFullDate, formatSigned } from '@/utils/format';

/** The manual count is kept next to the logs as an offset, so workouts are never changed. */
export function YearlyPanel() {
  const { profile, today, run } = useApp();
  const year = profile.trackingYear;
  const thisYear = Number(today.slice(0, 4));
  const stats = useQuery(`yearly-${year}`, (db) => getYearlyStats(db, year));
  const years = [...new Set([thisYear - 1, thisYear, thisYear + 1, year])].sort();
  const setCount = (count: number) => run((db) => setYearlyDayCount(db, year, count));

  return (
    <>
      {stats && <DaysWorkedPanel stats={stats} />}
      <Card>
        <Txt variant="labelMd" color={colors.textMuted}>
          Tracking Year
        </Txt>
        <Segmented
          label="Tracking year"
          options={years.map((value) => ({ value, label: String(value) }))}
          value={year}
          onChange={(trackingYear) => run((db) => updateProfile(db, { trackingYear }))}
        />
      </Card>
      {stats && (
        <Card>
          <CardHeader title="Adjust Days Logged">
            <Txt variant="labelSm" color={colors.textMuted}>
              Started {formatFullDate(profile.startDate)}
            </Txt>
          </CardHeader>
          <View style={styles.stepper}>
            <IconButton
              icon="remove"
              label="Decrease days"
              size={48}
              disabled={stats.daysWorked <= 0}
              onPress={() => setCount(stats.daysWorked - 1)}
            />
            <Txt variant="statLg">{stats.daysWorked}</Txt>
            <IconButton
              icon="add"
              label="Increase days"
              size={48}
              disabled={stats.daysWorked >= stats.daysInYear}
              onPress={() => setCount(stats.daysWorked + 1)}
            />
          </View>
          <Txt variant="labelSm" color={colors.textMuted} style={styles.center}>
            {stats.loggedDays} logged in the app
            {stats.dayOffset !== 0 && ` • ${formatSigned(stats.dayOffset)} added by hand`}
          </Txt>
          <View style={styles.row}>
            <Button label="Reset Year (0)" onPress={() => setCount(0)} style={styles.grow} />
            <Button
              label={`Restore ${stats.loggedDays}`}
              disabled={stats.dayOffset === 0}
              onPress={() => run((db) => clearYearlyDayOffset(db, year))}
              style={styles.grow}
            />
          </View>
          <Txt variant="labelSm" color={colors.textFaint}>
            This only changes the day count. Your workouts stay as they are.
          </Txt>
        </Card>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  center: { textAlign: 'center' },
  row: { flexDirection: 'row', gap: space.sm },
  grow: { flex: 1 },
});
