import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AIExportCard } from '@/components/ai-export-card';
import { UNIT_OPTIONS } from '@/components/body-fields';
import { Button, IconButton } from '@/components/button';
import { Card, CardHeader, Panel } from '@/components/card';
import { Chip } from '@/components/chip';
import { Confirm } from '@/components/confirm';
import { Dropdown } from '@/components/dropdown';
import { Field } from '@/components/field';
import { Icon, type IconName } from '@/components/icon';
import { ProgressBar } from '@/components/progress-bar';
import { Screen } from '@/components/screen';
import { Segmented } from '@/components/segmented';
import { Tap } from '@/components/tap';
import { Txt } from '@/components/text';
import { VolumeSplitBar } from '@/components/volume-split-bar';
import {
  formatWeight,
  getStrengthAnalytics,
  getTrophyShelf,
  getYearlyStats,
  resetAppData,
  setUnit,
  type StrengthAnalytics,
  type Trophy,
  type YearlyStats,
} from '@/db/helpers';
import { MUSCLES } from '@/db/schema';
import { useApp, useQuery } from '@/state/app-state';
import { colors, radius, space } from '@/theme';
import {
  formatFullDate,
  formatHeight,
  formatMuscles,
  formatNumber,
  formatSigned,
  MONTHS,
} from '@/utils/format';

export function Profile() {
  const { profile, equipment, today } = useApp();
  const { unit } = equipment;
  const data = useQuery('profile', async (db, date) => ({
    stats: await getYearlyStats(db, Number(date.slice(0, 4)), date),
    strength: await getStrengthAnalytics(db, date),
    trophies: await getTrophyShelf(db),
  }));
  const header = { eyebrow: 'Copper Blue • Customization', title: 'Profile & Settings' };
  if (!data) return <Screen {...header}>{null}</Screen>;
  const { stats } = data;

  const body = [
    `Started ${formatFullDate(profile.startDate)}`,
    profile.heightCm !== null && formatHeight(profile.heightCm, unit),
    profile.weightKg !== null && formatWeight(profile.weightKg, unit),
  ];
  const cards: Record<string, ReactNode> = {
    hero: (
      <Card key="hero">
        <View style={styles.row}>
          <View style={styles.grow}>
            <Txt variant="titleLg">{profile.name || 'Athlete'}</Txt>
            <Txt variant="labelSm" color={colors.textMuted}>
              {body.filter(Boolean).join(' • ')}
            </Txt>
          </View>
          <Chip
            icon="local-fire-department"
            label={`${stats.currentStreak}d Streak`}
            tone="secondary"
          />
        </View>
        <DaysWorkedPanel stats={stats} />
      </Card>
    ),
    statistics: (
      <Statistics
        key="statistics"
        stats={stats}
        strength={data.strength}
        trophies={data.trophies}
        today={today}
      />
    ),
    'ai-export': <AIExportCard key="ai-export" sessions={stats.workouts} />,
    settings: <SettingsMenu key="settings" stats={stats} />,
  };
  return <Screen {...header}>{profile.categoryOrders.profile.map((id) => cards[id])}</Screen>;
}

/** The large "142 / 365 days" figure. Also used on the Yearly Tracking page. */
export function DaysWorkedPanel({ stats }: { stats: YearlyStats }) {
  const { primary, secondary } = useApp().theme;
  return (
    <Panel
      style={{
        borderWidth: 1,
        borderColor: `${primary.base}4D`,
        backgroundImage: `linear-gradient(135deg, ${primary.container}, ${colors.panel})`,
      }}
    >
      <View style={styles.row}>
        <View style={styles.grow}>
          <Txt variant="labelSm" color={primary.onContainer}>
            Days Worked Out in {stats.year}
          </Txt>
          <View style={styles.baseline}>
            <Txt variant="statLg">{stats.daysWorked}</Txt>
            <Txt variant="labelSm" color={colors.textMuted}>
              / {stats.daysInYear} days
            </Txt>
          </View>
        </View>
        <View style={styles.end}>
          <Txt variant="statMd" color={secondary.bright}>
            {stats.percentOfYear.toFixed(1)}%
          </Txt>
          <Txt variant="labelSm" color={colors.textMuted}>
            Best: {stats.bestStreak}d
          </Txt>
        </View>
      </View>
      <ProgressBar percent={stats.percentOfYear} />
    </Panel>
  );
}

interface StatisticsProps {
  stats: YearlyStats;
  strength: StrengthAnalytics;
  trophies: Trophy[];
  today: string;
}

function Statistics({ stats, strength, trophies, today }: StatisticsProps) {
  const { equipment, theme } = useApp();
  const { unit } = equipment;
  const week = Math.max(1, (Date.parse(today) - Date.parse(`${stats.year}-01-01`)) / 604_800_000);
  const perWeek = `${(stats.workouts / week).toFixed(1)} / wk`;
  const busiest = Math.max(1, ...stats.months.map((month) => month.workouts));
  const topMuscles = stats.muscleSplit.slice(0, 4);

  return (
    <Dropdown
      eyebrow={`${stats.year} Season`}
      title="Detailed Statistics"
      facts={[perWeek, `${formatNumber(stats.sets)} sets`, `${stats.prs} PRs`]}
    >
      <Card>
        <CardHeader title="Volume & Frequency">
          <Txt variant="labelMd" color={theme.primary.bright}>
            {perWeek} avg
          </Txt>
        </CardHeader>
        <View style={styles.chart}>
          {stats.months.map((month, i) => (
            <View
              key={i}
              accessible
              accessibilityLabel={`${MONTHS[i]}, ${month.workouts} workouts`}
              style={styles.chartColumn}
            >
              <Txt variant="labelSm" color={colors.textMuted}>
                {month.workouts || ''}
              </Txt>
              <View
                style={{
                  width: '100%',
                  height: Math.max(4, (month.workouts / busiest) * 72),
                  borderRadius: 4,
                  backgroundColor: month.workouts > 0 ? theme.primary.base : colors.input,
                }}
              />
              <Txt variant="labelSm" color={colors.textFaint}>
                {MONTHS[i][0]}
              </Txt>
            </View>
          ))}
        </View>
        <View style={styles.row}>
          <Total label="Total Sets Logged" value={`${formatNumber(stats.sets)} sets`} />
          <Total label="Total Reps Logged" value={`${formatNumber(stats.reps)} reps`} />
        </View>
      </Card>

      <VolumeSplitBar split={stats.volumeSplit} unit={unit} />
      {topMuscles.length > 0 && (
        <Card>
          <CardHeader title="Most Trained Muscles" />
          {topMuscles.map(({ muscle, percent }) => (
            <View key={muscle} style={styles.muscle}>
              <View style={styles.row}>
                <Txt variant="labelMd" style={styles.grow}>
                  {MUSCLES[muscle].label}
                </Txt>
                <Txt variant="labelMd" color={colors.textMuted}>
                  {Math.round(percent)}%
                </Txt>
              </View>
              <ProgressBar
                percent={(percent / topMuscles[0].percent) * 100}
                color={theme.primary.base}
              />
            </View>
          ))}
        </Card>
      )}

      <Card>
        <CardHeader title="Strength Analytics">
          {strength.trendPercent !== null && (
            <Txt variant="labelMd" color={theme.primary.bright}>
              {formatSigned(strength.trendPercent, 1)}% 7d
            </Txt>
          )}
        </CardHeader>
        <View style={styles.row}>
          <Txt color={colors.textMuted} style={styles.grow}>
            Compound-Median Ratio
          </Txt>
          <Txt variant="labelLg">
            {strength.strengthRatio === null ? '–' : `${strength.strengthRatio.toFixed(2)}× BW`}
          </Txt>
        </View>
        <View style={styles.row}>
          <Icon name="emoji-events" color={theme.secondary.bright} />
          <Txt variant="titleMd" style={styles.grow}>
            PR Trophy Shelf
          </Txt>
          <Txt variant="labelSm" color={colors.textMuted}>
            Best Lifts
          </Txt>
        </View>
        {trophies.length === 0 && (
          <Txt color={colors.textMuted}>Check off your first set to start the shelf.</Txt>
        )}
        {trophies.map(({ exercise, weightKg, reps, achievedOn }) => (
          <Panel
            key={exercise.id}
            style={[styles.trophy, { borderColor: `${theme.secondary.base}59` }]}
          >
            <View style={styles.grow}>
              <Txt variant="labelLg">{exercise.name}</Txt>
              <Txt variant="labelSm" color={colors.textMuted}>
                {formatFullDate(achievedOn)}
              </Txt>
            </View>
            <Txt variant="labelLg" color={theme.secondary.bright}>
              {weightKg > 0 ? `${formatWeight(weightKg, unit)} × ` : ''}
              {reps}
              {exercise.tracking === 'seconds' ? ' sec' : weightKg > 0 ? '' : ' reps'}
            </Txt>
          </Panel>
        ))}
      </Card>
    </Dropdown>
  );
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <Panel style={styles.grow}>
      <Txt variant="labelSm" color={colors.textMuted}>
        {label}
      </Txt>
      <Txt variant="labelLg">{value}</Txt>
    </Panel>
  );
}

interface Setting {
  id: string;
  group: 'Athlete & Progress' | 'Training & Equipment' | 'App Settings';
  icon: IconName;
  title: string;
  subtitle: string;
  keywords: string;
}

const GROUPS = ['Athlete & Progress', 'Training & Equipment', 'App Settings'] as const;

function SettingsMenu({ stats }: { stats: YearlyStats }) {
  const { profile, equipment, splits, exercises, theme, run } = useApp();
  const { unit, dumbbellsKg, benchTicks } = equipment;
  const [search, setSearch] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  const customCount = exercises.filter((exercise) => exercise.isCustom).length;
  const range = (values: number[], format: (value: number) => string) =>
    values.length > 0 ? ` (${format(values[0])} – ${format(values[values.length - 1])})` : '';

  const settings: Setting[] = [
    {
      id: 'profile',
      group: 'Athlete & Progress',
      icon: 'person',
      title: 'Profile & Bio',
      subtitle: [
        profile.name || 'Athlete',
        profile.heightCm !== null && formatHeight(profile.heightCm, unit),
        profile.weightKg !== null && formatWeight(profile.weightKg, unit),
      ]
        .filter(Boolean)
        .join(' • '),
      keywords: 'name height weight metric imperial kg lbs cm ft in bio athlete units start date',
    },
    {
      id: 'yearly',
      group: 'Athlete & Progress',
      icon: 'event-available',
      title: 'Yearly Tracking & Stats',
      subtitle: `${stats.daysWorked} days logged in ${stats.year}`,
      keywords: 'year days logged streak start date tracking calendar stats adjust',
    },
    {
      id: 'split',
      group: 'Training & Equipment',
      icon: 'calendar-view-week',
      title: 'Default Workout Split',
      subtitle: splits.find(({ id }) => id === profile.activeSplitId)?.name ?? 'None selected',
      keywords: 'split upper lower push pull legs full body custom schedule duplicate',
    },
    {
      id: 'targets',
      group: 'Training & Equipment',
      icon: 'accessibility-new',
      title: 'Primary & Secondary Targets',
      subtitle: `Primary: ${profile.primaryTargets.length > 0 ? formatMuscles(profile.primaryTargets, ', ') : 'None'}`,
      keywords: `muscle targets ${Object.values(MUSCLES)
        .map(({ label }) => label)
        .join(' ')}`,
    },
    {
      id: 'library',
      group: 'Training & Equipment',
      icon: 'library-books',
      title: 'Split & Exercise Library',
      subtitle: `${exercises.length} exercises • ${customCount} custom`,
      keywords: 'library custom exercise new split movements add',
    },
    {
      id: 'dumbbells',
      group: 'Training & Equipment',
      icon: 'fitness-center',
      title: 'My 2 Dumbbells',
      subtitle: `${dumbbellsKg.length} pairs${range(dumbbellsKg, (kg) => formatWeight(kg, unit))}`,
      keywords: 'dumbbell weight rack pairs kg lbs custom equipment',
    },
    {
      id: 'bench',
      group: 'Training & Equipment',
      icon: 'chair',
      title: 'Bench Angle Ticks',
      subtitle: `${benchTicks.length} presets${range(
        benchTicks.map(({ degrees }) => degrees),
        (degrees) => `${degrees}°`,
      )}`,
      keywords: 'bench angle incline decline flat notch ticks degrees',
    },
    {
      id: 'units',
      group: 'App Settings',
      icon: 'straighten',
      title: 'Units',
      subtitle: unit === 'kg' ? 'kg / cm' : 'lbs / ft',
      keywords: 'units metric imperial kg lbs cm ft in measurement weight height system',
    },
    {
      id: 'appearance',
      group: 'App Settings',
      icon: 'palette',
      title: 'Appearance & Navigation',
      subtitle: `${theme.label} • ${profile.navPosition === 'top' ? 'Top' : 'Bottom'} Nav`,
      keywords: 'theme color accent navigation bottom top male female anatomy model',
    },
    {
      id: 'layout',
      group: 'App Settings',
      icon: 'drag-indicator',
      title: 'Layout & Tab Order',
      subtitle: '5 tabs • Card order',
      keywords: 'layout tab order home cards reorder app',
    },
    {
      id: 'reset',
      group: 'App Settings',
      icon: 'restart-alt',
      title: 'Reset App Data',
      subtitle: 'Clear logs, custom splits & settings',
      keywords: 'reset clear delete wipe data factory default erase',
    },
  ];

  const words = search.trim().toLowerCase().split(/\s+/);
  const matches = settings.filter(({ title, subtitle, keywords }) => {
    const text = `${title} ${subtitle} ${keywords}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });

  function open(id: string) {
    if (id === 'reset') setIsResetting(!isResetting);
    else if (id !== 'units') router.push({ pathname: '/settings/[panel]', params: { panel: id } });
  }

  return (
    <View style={styles.menu}>
      <View style={styles.row}>
        <Field
          label="Search settings"
          hideLabel
          value={search}
          onChangeText={setSearch}
          placeholder="Search settings…"
          autoCorrect={false}
          returnKeyType="go"
          onSubmitEditing={() => search.trim() && matches[0] && open(matches[0].id)}
        />
        {search !== '' && (
          <IconButton icon="close" label="Clear search" size={46} onPress={() => setSearch('')} />
        )}
      </View>

      {matches.length === 0 && (
        <Card style={styles.empty}>
          <Icon name="search-off" size={28} color={colors.textMuted} />
          <Txt color={colors.textMuted}>No matching settings found.</Txt>
          <Button label="Clear search" onPress={() => setSearch('')} />
        </Card>
      )}

      {GROUPS.map((group) => {
        const items = matches.filter((setting) => setting.group === group);
        if (items.length === 0) return null;
        return (
          <View key={group} style={styles.group}>
            <Txt variant="labelSm" color={colors.textMuted}>
              {group}
            </Txt>
            {items.map(({ id, icon, title, subtitle }) => {
              const content = (
                <>
                  <View style={[styles.badge, { backgroundColor: theme.primary.container }]}>
                    <Icon name={icon} color={theme.primary.bright} />
                  </View>
                  <View style={styles.grow}>
                    <Txt variant="titleMd">{title}</Txt>
                    <Txt variant="labelSm" color={colors.textMuted} numberOfLines={1}>
                      {subtitle}
                    </Txt>
                  </View>
                </>
              );
              if (id === 'units') {
                return (
                  <View key={id} style={[styles.setting, styles.wrap]}>
                    {content}
                    <View style={styles.units}>
                      <Segmented
                        label="Measurement units"
                        options={UNIT_OPTIONS}
                        value={unit}
                        onChange={(next) => run((db) => setUnit(db, next))}
                      />
                    </View>
                  </View>
                );
              }
              return (
                <Tap
                  key={id}
                  accessibilityLabel={`${title}, ${subtitle}`}
                  onPress={() => open(id)}
                  style={styles.setting}
                >
                  {content}
                  <Icon name="chevron-right" color={colors.textFaint} />
                </Tap>
              );
            })}
          </View>
        );
      })}

      {isResetting && (
        <Confirm
          message="Reset all saved workouts, custom dumbbells, splits, and preferences back to defaults? This can’t be undone."
          confirmLabel="Confirm Reset"
          onCancel={() => setIsResetting(false)}
          onConfirm={() => run((db) => resetAppData(db))}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  baseline: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  end: { alignItems: 'flex-end' },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 112 },
  chartColumn: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  muscle: { gap: 6 },
  trophy: { flexDirection: 'row', alignItems: 'center', borderWidth: 1 },
  menu: { gap: space.lg },
  empty: { alignItems: 'center' },
  group: { gap: space.sm },
  setting: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.outline,
    backgroundColor: colors.card,
  },
  wrap: { flexWrap: 'wrap' },
  units: { width: 170 },
  badge: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
