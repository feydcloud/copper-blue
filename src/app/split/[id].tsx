import { useLocalSearchParams } from 'expo-router';

import { SplitEditor } from '@/screens/split-editor';

export default function SplitRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SplitEditor key={id} splitId={Number(id)} />;
}
