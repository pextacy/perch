import { Redirect, Stack } from 'expo-router';

import { useAuthStatus } from '../../src/hooks/useAuthStatus';

// Guard: a fully-onboarded user never sees the auth flow. Sign-in / role /
// onboarding screens remain reachable while the user is mid-flow.
export default function AuthLayout() {
  const { status } = useAuthStatus();
  if (status === 'ready') {
    return <Redirect href="/(tabs)/discover" />;
  }
  return <Stack screenOptions={{ headerShown: false }} />;
}
