import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BodyFields, checkBodyValues, type BodyValues } from '@/components/body-fields';
import { Button } from '@/components/button';
import { Card, CardHeader } from '@/components/card';
import { Chip } from '@/components/chip';
import { Screen } from '@/components/screen';
import { SplitOptions } from '@/components/split-options';
import { Txt } from '@/components/text';
import { completeOnboarding } from '@/db/helpers';
import { useApp } from '@/state/app-state';
import { colors } from '@/theme';

/** "Log Your Profile", the first screen after installing the app or resetting its data. */
export function Onboarding() {
  const { profile, equipment, splits, today, run, showMessage } = useApp();
  const [unit, setUnit] = useState(equipment.unit);
  const [splitId, setSplitId] = useState(profile.activeSplitId ?? splits[0].id);
  const [values, setValues] = useState<BodyValues>({
    name: profile.name,
    startDate: today,
    heightCm: null,
    weightKg: null,
  });

  function start() {
    const problem = checkBodyValues(values);
    if (problem) showMessage(problem);
    else run((db) => completeOnboarding(db, { ...values, unit, splitId }));
  }

  return (
    <Screen
      hasNav={false}
      eyebrow="Copper Blue • First App Use"
      title="Log Your Profile"
      trailing={<Chip icon="cloud-off" label="Offline" />}
    >
      <Card>
        <BodyFields values={values} onChange={setValues} unit={unit} onUnitChange={setUnit} />
      </Card>
      <View style={styles.section}>
        <CardHeader title="Default Workout Split">
          <Txt variant="labelMd" color={colors.textMuted}>
            Select 1
          </Txt>
        </CardHeader>
        <SplitOptions value={splitId} onChange={setSplitId} />
      </View>
      <Button
        kind="primary"
        icon="arrow-forward"
        iconLast
        label="Start Copper Blue"
        onPress={start}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({ section: { gap: 12 } });
