import { useQueryClient } from '@tanstack/react-query';
import { Redirect } from 'expo-router';

import { Button } from '../src/components/Button';
import { EmptyState } from '../src/components/EmptyState';
import { Loading } from '../src/components/Loading';
import { Screen } from '../src/components/Screen';
import { useAuthStatus } from '../src/hooks/useAuthStatus';

// Entry dispatcher: routes the user to the right place from real DB state (DOCS §7).
// Every onboarding step navigates back here (router.replace('/')) to re-evaluate.
export default function Index() {
  const { status, error } = useAuthStatus();
  const queryClient = useQueryClient();

  const retry = () => {
    // Re-run the auth-status reads (profile → role → onboarding row) so a
    // transient failure can recover without restarting the app.
    void queryClient.invalidateQueries({ queryKey: ['profile'] });
    void queryClient.invalidateQueries({ queryKey: ['seekerProfile'] });
    void queryClient.invalidateQueries({ queryKey: ['company'] });
  };

  switch (status) {
    case 'signedOut':
      return <Redirect href="/(auth)/sign-in" />;
    case 'needsRole':
      return <Redirect href="/(auth)/role" />;
    case 'onboardSeeker':
      return <Redirect href="/(auth)/onboarding-seeker" />;
    case 'onboardEmployer':
      return <Redirect href="/(auth)/onboarding-employer" />;
    case 'ready':
      return <Redirect href="/(tabs)/discover" />;
    case 'error':
      return (
        <Screen>
          <EmptyState
            title="Something went wrong"
            message={error?.message ?? 'Could not load your account.'}
            action={<Button title="Try again" variant="secondary" onPress={retry} />}
          />
        </Screen>
      );
    case 'loading':
    default:
      return (
        <Screen>
          <Loading />
        </Screen>
      );
  }
}
