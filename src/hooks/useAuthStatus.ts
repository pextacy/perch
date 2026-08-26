import { useQuery } from '@tanstack/react-query';

import { getMyCompany } from '../api/companies';
import { getMyProfile } from '../api/profiles';
import { getMySeekerProfile } from '../api/seekerProfiles';
import { useSessionStore } from './useSession';

// Where the current user belongs in the flow (DOCS §7), derived entirely from real
// DB state: session → profile (role) → role-specific onboarding row → ready.
export type AuthStatus =
  | 'loading'
  | 'signedOut'
  | 'needsRole'
  | 'onboardSeeker'
  | 'onboardEmployer'
  | 'ready'
  | 'error';

export type AuthStatusResult = {
  status: AuthStatus;
  error: Error | null;
};

export function useAuthStatus(): AuthStatusResult {
  const session = useSessionStore((s) => s.session);
  const initialized = useSessionStore((s) => s.initialized);
  const userId = session?.user.id;

  const profileQuery = useQuery({
    queryKey: ['profile', userId],
    queryFn: () => getMyProfile(userId as string),
    enabled: Boolean(userId),
  });
  const role = profileQuery.data?.role;

  const seekerQuery = useQuery({
    queryKey: ['seekerProfile', userId],
    queryFn: () => getMySeekerProfile(userId as string),
    enabled: Boolean(userId) && role === 'seeker',
  });

  const companyQuery = useQuery({
    queryKey: ['company', userId],
    queryFn: () => getMyCompany(userId as string),
    enabled: Boolean(userId) && role === 'employer',
  });

  const error =
    (profileQuery.error as Error | null) ??
    (seekerQuery.error as Error | null) ??
    (companyQuery.error as Error | null);

  if (!initialized) return { status: 'loading', error: null };
  if (!userId) return { status: 'signedOut', error: null };
  if (error) return { status: 'error', error };
  if (profileQuery.isLoading) return { status: 'loading', error: null };
  if (!profileQuery.data) return { status: 'needsRole', error: null };

  if (role === 'seeker') {
    if (seekerQuery.isLoading) return { status: 'loading', error: null };
    return { status: seekerQuery.data ? 'ready' : 'onboardSeeker', error: null };
  }

  if (companyQuery.isLoading) return { status: 'loading', error: null };
  return { status: companyQuery.data ? 'ready' : 'onboardEmployer', error: null };
}
