import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { StyleSheet } from 'react-native';

import { TabBar } from '@/components/tab-bar';

export default function TabsLayout() {
  return (
    <Tabs>
      <TabSlot style={styles.slot} />
      {/* Only declares the routes. `TabBar` draws the buttons in the order the user picked. */}
      <TabList style={styles.hidden}>
        <TabTrigger name="home" href="/" />
        <TabTrigger name="log" href="/log" />
        <TabTrigger name="muscle" href="/muscle" />
        <TabTrigger name="history" href="/history" />
        <TabTrigger name="profile" href="/profile" />
      </TabList>
      <TabBar />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  // The slot grows with its content by default, which would leave nothing to scroll.
  slot: { flexGrow: 1, flexShrink: 1, flexBasis: 0 },
  hidden: { display: 'none' },
});
