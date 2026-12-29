import { StyleSheet, View } from 'react-native';

import { Panel } from '@/components/card';
import { Icon, type IconName } from '@/components/icon';
import { Txt } from '@/components/text';
import { colors, radius, space } from '@/theme';

interface Props {
  icon: IconName;
  label: string;
  value: string;
  note?: string;
}

/** A small figure with an icon. Goes in a `StatRow`, three to a row. */
export function StatTile({ icon, label, value, note }: Props) {
  return (
    <Panel style={styles.tile}>
      <View style={styles.icon}>
        <Icon name={icon} size={16} />
      </View>
      <Txt variant="labelSm" color={colors.textMuted} numberOfLines={1}>
        {label}
      </Txt>
      <Txt variant="titleLg" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Txt>
      {note !== undefined && (
        <Txt variant="labelSm" color={colors.textFaint} numberOfLines={2}>
          {note}
        </Txt>
      )}
    </Panel>
  );
}

export function StatRow({ children }: { children: React.ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm },
  tile: { flex: 1, gap: 3, padding: 14 },
  icon: {
    width: 32,
    height: 32,
    marginBottom: 4,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outlineStrong,
    backgroundColor: colors.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
