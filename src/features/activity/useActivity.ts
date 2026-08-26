import { useQuery } from '@tanstack/react-query';

import { useSessionStore } from '../../hooks/useSession';
import { buildEmployerActivity, buildSeekerActivity } from './activity';

export function useSeekerActivity() {
  const userId = useSessionStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['activity', 'seeker', userId],
    queryFn: () => buildSeekerActivity(userId as string),
    enabled: Boolean(userId),
  });
}

export function useEmployerActivity() {
  const userId = useSessionStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['activity', 'employer', userId],
    queryFn: () => buildEmployerActivity(userId as string),
    enabled: Boolean(userId),
  });
}
