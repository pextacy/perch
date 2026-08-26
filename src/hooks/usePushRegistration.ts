import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { registerPushToken } from '../api/push';
import { useSessionStore } from './useSession';

function easProjectId(): string | undefined {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

// Best-effort device push registration (F14). Runs when a user is signed in; failures
// (simulator, denied permission, no EAS projectId) are swallowed so they never block
// the app. The Edge Function `notify` delivers match/message pushes to the token.
async function register(userId: string): Promise<void> {
  const existing = await Notifications.getPermissionsAsync();
  const granted = existing.granted || (await Notifications.requestPermissionsAsync()).granted;
  if (!granted) return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Default',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const projectId = easProjectId();
  const { data: token } = await Notifications.getExpoPushTokenAsync(
    projectId ? { projectId } : undefined,
  );
  await registerPushToken(userId, token, Platform.OS);
}

export function usePushRegistration(): void {
  const userId = useSessionStore((s) => s.session?.user.id);
  useEffect(() => {
    if (!userId) return;
    void register(userId).catch(() => {
      // Push is non-critical; ignore registration failures.
    });
  }, [userId]);
}
