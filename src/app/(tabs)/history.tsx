import { useLocalSearchParams } from 'expo-router';

import { History } from '@/screens/history';

/** `date` opens a certain day. `at` changes on every link, so the same day can be opened twice. */
export default function HistoryRoute() {
  const { date, at } = useLocalSearchParams<{ date?: string; at?: string }>();
  return <History key={`${date}-${at}`} initialDate={date} />;
}
