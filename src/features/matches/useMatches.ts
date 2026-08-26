import { useQuery } from '@tanstack/react-query';

import { useProfile } from '../../hooks/useProfile';
import { useSessionStore } from '../../hooks/useSession';
import { buildMatchList } from './matches';

export function useMatches() {
  const userId = useSessionStore((s) => s.session?.user.id);
  const profile = useProfile();
  const role = profile.data?.role;
  return useQuery({
    queryKey: ['matches', userId],
    queryFn: () => buildMatchList(role as 'seeker' | 'employer'),
    enabled: Boolean(userId) && Boolean(role),
  });
}
