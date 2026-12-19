import { useLocalSearchParams } from 'expo-router';

import { SettingsPanel } from '@/screens/settings';

export default function SettingsRoute() {
  const { panel } = useLocalSearchParams<{ panel: string }>();
  return <SettingsPanel id={panel} />;
}
