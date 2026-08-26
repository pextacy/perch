import { Redirect, Tabs } from 'expo-router';

import { Loading } from '../../src/components/Loading';
import { Screen } from '../../src/components/Screen';
import type { ColorValue } from 'react-native';

import { TabIcon, type TabName } from '../../src/components/TabIcon';
import { useChatsRealtime } from '../../src/features/chat/useChatsRealtime';
import { useMatchesRealtime } from '../../src/features/matches/useMatchesRealtime';
import { useAuthStatus } from '../../src/hooks/useAuthStatus';
import { tokens } from '../../src/theme/tokens';

function tabIcon(name: TabName) {
  const Icon = ({ color, focused }: { color: ColorValue; focused: boolean }) => (
    <TabIcon name={name} color={color} focused={focused} />
  );
  Icon.displayName = `TabIcon(${name})`;
  return Icon;
}

// Bottom tabs: Discover · Matches · Chats · Activity · Profile (PRD §10).
// Guard: only fully-onboarded users reach the tabs; everyone else goes back to
// the dispatcher, which routes them to the right step.
// Mounts the realtime subscriptions only once the user is confirmed ready, so the
// channels (and match auto-navigation) never go live during the loading/redirect window.
function RealtimeSubscriptions() {
  useMatchesRealtime();
  useChatsRealtime();
  return null;
}

export default function TabsLayout() {
  const { status } = useAuthStatus();

  if (status === 'loading') {
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  }
  if (status !== 'ready') {
    return <Redirect href="/" />;
  }

  return (
    <>
      <RealtimeSubscriptions />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: tokens.color.primary,
          tabBarInactiveTintColor: tokens.color.textFaint,
          tabBarStyle: {
            backgroundColor: tokens.color.bg,
            borderTopColor: tokens.color.border,
            borderTopWidth: 1,
            height: 64,
            paddingTop: 8,
            paddingBottom: 10,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
            letterSpacing: 0.2,
            marginTop: 2,
          },
          tabBarItemStyle: { paddingTop: 2 },
        }}
      >
        <Tabs.Screen
          name="discover"
          options={{ title: 'Discover', tabBarIcon: tabIcon('discover') }}
        />
        <Tabs.Screen
          name="matches"
          options={{ title: 'Matches', tabBarIcon: tabIcon('matches') }}
        />
        <Tabs.Screen name="chats" options={{ title: 'Chats', tabBarIcon: tabIcon('chats') }} />
        <Tabs.Screen
          name="activity"
          options={{ title: 'Activity', tabBarIcon: tabIcon('activity') }}
        />
        <Tabs.Screen
          name="profile"
          options={{ title: 'Profile', tabBarIcon: tabIcon('profile') }}
        />
      </Tabs>
    </>
  );
}
