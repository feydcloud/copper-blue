import { StyleSheet, View } from 'react-native';

import { Card, CardHeader } from '@/components/card';
import { Txt } from '@/components/text';
import type { VolumeSplit } from '@/db/helpers';
import type { Unit } from '@/db/schema';
import { useTheme } from '@/state/app-state';
import { colors, radius } from '@/theme';
import { formatVolume } from '@/utils/format';

/** How the year's volume divides between primary and secondary muscles. */
export function VolumeSplitBar({ split, unit }: { split: VolumeSplit; unit: Unit }) {
  const { primary, secondary } = useTheme();
  return (
    <Card>
      <CardHeader title="Primary vs. Secondary">
        <Txt variant="labelMd">
          {split.primaryPercent}% / {split.secondaryPercent}%
        </Txt>
      </CardHeader>
      <View style={styles.bar}>
        <View style={{ flex: split.primaryPercent, backgroundColor: primary.base }} />
        <View style={{ flex: split.secondaryPercent, backgroundColor: secondary.base }} />
      </View>
      <View style={styles.row}>
        <Txt variant="labelSm" color={primary.bright}>
          Primary: {formatVolume(split.primaryKg, unit)}
        </Txt>
        <Txt variant="labelSm" color={secondary.bright}>
          Secondary: {formatVolume(split.secondaryKg, unit)}
        </Txt>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    gap: 2,
    height: 10,
    borderRadius: radius.full,
    overflow: 'hidden',
    backgroundColor: colors.input,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
});
