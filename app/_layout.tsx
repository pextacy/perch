import { QueryClientProvider } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorBoundary } from '../src/components/ErrorBoundary';
import { initAuthListener } from '../src/hooks/useSession';
import { usePushRegistration } from '../src/hooks/usePushRegistration';
import { queryClient } from '../src/lib/queryClient';
import { tokens } from '../src/theme/tokens';

// Show pushes while the app is foregrounded (F14).
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Root providers (DOCS §4): gestures, safe-area, query cache, theme background.
export default function RootLayout() {
  const router = useRouter();

  useEffect(() => {
    initAuthListener();
  }, []);

  usePushRegistration();

  // Deep-link a tapped notification to its match/chat (F14). The `notify` Edge
  // Function sets `data.path` (e.g. "/chat/<matchId>") on each push.
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as { path?: string };
      // The push payload is external (and the notify endpoint is forgeable in the
      // worst case), so only navigate to the known match/chat routes — never push an
      // arbitrary path string straight into the router.
      const path = data?.path;
      if (typeof path === 'string' && /^\/(chat|match)\/[\w-]+$/.test(path)) {
        try {
          router.push(path as Parameters<typeof router.push>[0]);
        } catch {
          // ignore a malformed route rather than crash the listener
        }
      }
    });
    return () => sub.remove();
  }, [router]);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ErrorBoundary>
            <StatusBar style="dark" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: tokens.color.bg },
              }}
            >
              <Stack.Screen name="match/[id]" options={{ presentation: 'modal' }} />
            </Stack>
          </ErrorBoundary>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = { root: { flex: 1 } } as const;
