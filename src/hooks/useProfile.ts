import { useQuery } from '@tanstack/react-query';

import { getMyProfile } from '../api/profiles';
import { useSessionStore } from './useSession';

export function useProfile() {
  const userId = useSessionStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['profile', userId],
    queryFn: () => getMyProfile(userId as string),
    enabled: Boolean(userId),
  });
}
