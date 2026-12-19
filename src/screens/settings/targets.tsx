import { StyleSheet, View } from 'react-native';

import { Card, CardHeader } from '@/components/card';
import { Chip } from '@/components/chip';
import { Segmented } from '@/components/segmented';
import { Txt } from '@/components/text';
import { setMuscleTarget, updateProfile } from '@/db/helpers';
import { MUSCLES, MUSCLE_IDS } from '@/db/schema';
import { DEFAULT_PRIMARY_TARGETS, DEFAULT_SECONDARY_TARGETS } from '@/db/seed';
import { useApp } from '@/state/app-state';
import { colors, radius, space } from '@/theme';

const OPTIONS = [
  { value: 'primary', label: 'Primary' },
  { value: 'secondary', label: 'Secondary' },
  { value: 'off', label: 'Off' },
] as const;

export function TargetsPanel() {
  const { profile, theme, run } = useApp();
  const { primaryTargets, secondaryTargets } = profile;
  return (
    <>
      <Card>
        <CardHeader title="Complementary Color Logic">
          <Chip label="High Contrast" tone="secondary" />
        </CardHeader>
        <Explainer
          color={theme.primary.base}
          title="Primary Movers"
          text="Muscles that carry the main load."
        />
        <Explainer
          color={theme.secondary.base}
          title="Secondary Synergists"
          text="Muscles that help out, in an opposite color so they stand apart at a glance."
        />
        <Explainer
          color={colors.raised}
          title="Rested / Unselected"
          text="A neutral slate, so your targets stay in focus."
        />
      </Card>
      <Card>
        <CardHeader title="Assign Muscle Targets">
          <Chip
            label="Reset Default"
            onPress={() =>
              run((db) =>
                updateProfile(db, {
                  primaryTargets: DEFAULT_PRIMARY_TARGETS,
                  secondaryTargets: DEFAULT_SECONDARY_TARGETS,
                }),
              )
            }
          />
        </CardHeader>
        {MUSCLE_IDS.map((muscle) => (
          <View key={muscle} style={styles.target}>
            <Txt variant="labelLg">{MUSCLES[muscle].label}</Txt>
            <Segmented
              label={`${MUSCLES[muscle].label} target`}
              options={OPTIONS}
              value={
                primaryTargets.includes(muscle)
                  ? 'primary'
                  : secondaryTargets.includes(muscle)
                    ? 'secondary'
                    : 'off'
              }
              onChange={(target) => run((db) => setMuscleTarget(db, muscle, target))}
            />
          </View>
        ))}
      </Card>
    </>
  );
}

function Explainer({ color, title, text }: { color: string; title: string; text: string }) {
  return (
    <View style={styles.explainer}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <View style={styles.grow}>
        <Txt variant="labelLg">{title}</Txt>
        <Txt color={colors.textMuted}>{text}</Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  target: { gap: 6 },
  explainer: { flexDirection: 'row', gap: space.md },
  swatch: { width: 20, height: 20, marginTop: 2, borderRadius: radius.sm },
});
