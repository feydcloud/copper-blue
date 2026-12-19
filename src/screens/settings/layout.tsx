import { Card, CardHeader } from '@/components/card';
import { Chip } from '@/components/chip';
import { ReorderList } from '@/components/reorder-list';
import { TABS } from '@/components/tab-bar';
import { updateProfile, type ProfilePatch } from '@/db/helpers';
import {
  DEFAULT_CATEGORY_ORDERS,
  DEFAULT_TAB_ORDER,
  type CategoryOrders,
  type TabId,
} from '@/db/schema';
import { useApp } from '@/state/app-state';

const TAB_LABELS = Object.fromEntries(
  Object.entries(TABS).map(([id, { label }]) => [id, label]),
) as Record<TabId, string>;

const CARD_LABELS: Record<keyof CategoryOrders, Record<string, string>> = {
  home: {
    'days-worked': 'Days Worked Out',
    'today-split': 'Today’s Split',
    stats: 'Statistics Overview',
    'week-strip': 'Workout Days',
  },
  history: {
    consistency: 'Consistency',
    summary: 'Summary Stats',
    upcoming: 'When Workouts Hit',
    analytics: 'Real Analytics',
    'ai-export': 'AI Coaching Export',
  },
  profile: {
    hero: 'Profile Summary',
    statistics: 'Detailed Statistics',
    'ai-export': 'AI Coaching Export',
    settings: 'Settings',
  },
};

const SCREENS = [
  { id: 'home', title: 'Home Cards' },
  { id: 'history', title: 'History Cards' },
  { id: 'profile', title: 'Profile Cards' },
] as const;

export function LayoutPanel() {
  const { profile, run } = useApp();
  const update = (patch: ProfilePatch) => run((db) => updateProfile(db, patch));
  return (
    <>
      <Card>
        <CardHeader title="Navigation Tabs">
          <Chip
            label="Reset Order"
            onPress={() =>
              update({ tabOrder: [...DEFAULT_TAB_ORDER], categoryOrders: DEFAULT_CATEGORY_ORDERS })
            }
          />
        </CardHeader>
        <ReorderList
          items={profile.tabOrder}
          labels={TAB_LABELS}
          onChange={(tabOrder) => update({ tabOrder })}
        />
      </Card>
      {SCREENS.map(({ id, title }) => (
        <Card key={id}>
          <CardHeader title={title} />
          <ReorderList
            items={profile.categoryOrders[id]}
            labels={CARD_LABELS[id]}
            onChange={(order) => update({ categoryOrders: { [id]: order } })}
          />
        </Card>
      ))}
    </>
  );
}
