import { Redirect } from 'expo-router';
import type { ComponentType } from 'react';

import { IconButton } from '@/components/button';
import { Screen } from '@/components/screen';
import { goBack } from '@/utils/navigation';

import { AppearancePanel } from './appearance';
import { BenchPanel } from './bench';
import { DumbbellsPanel } from './dumbbells';
import { LayoutPanel } from './layout';
import { LibraryPanel } from './library';
import { ProfilePanel } from './profile';
import { SplitPanel } from './split';
import { TargetsPanel } from './targets';
import { YearlyPanel } from './yearly';

const PANELS: Record<string, { title: string; Panel: ComponentType }> = {
  profile: { title: 'Profile & Bio', Panel: ProfilePanel },
  yearly: { title: 'Yearly Tracking & Stats', Panel: YearlyPanel },
  split: { title: 'Default Workout Split', Panel: SplitPanel },
  targets: { title: 'Primary & Secondary Targets', Panel: TargetsPanel },
  library: { title: 'Split & Exercise Library', Panel: LibraryPanel },
  dumbbells: { title: 'My 2 Dumbbells', Panel: DumbbellsPanel },
  bench: { title: 'Bench Angle Ticks', Panel: BenchPanel },
  appearance: { title: 'Appearance & Navigation', Panel: AppearancePanel },
  layout: { title: 'Layout & Tab Order', Panel: LayoutPanel },
};

export function SettingsPanel({ id }: { id: string }) {
  const entry = PANELS[id];
  if (!entry) return <Redirect href="/profile" />;
  const { title, Panel } = entry;
  return (
    <Screen
      hasNav={false}
      eyebrow="Settings • Customize"
      title={title}
      leading={<IconButton icon="arrow-back" label="Back" size={44} onPress={goBack} />}
    >
      <Panel />
    </Screen>
  );
}
