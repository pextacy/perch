import { useQuery } from '@tanstack/react-query';

import { useDeckFilters } from '../../hooks/useDeckFilters';
import { useSessionStore } from '../../hooks/useSession';
import { buildEmployerDeck, buildSeekerDeck } from './deck';

export function useSeekerDeck() {
  const userId = useSessionStore((s) => s.session?.user.id);
  const filters = useDeckFilters((s) => s.filters);
  return useQuery({
    queryKey: ['deck', 'seeker', userId, filters],
    queryFn: () => buildSeekerDeck(userId as string, filters),
    enabled: Boolean(userId),
  });
}

export function useEmployerDeck() {
  const userId = useSessionStore((s) => s.session?.user.id);
  const filters = useDeckFilters((s) => s.filters);
  return useQuery({
    queryKey: ['deck', 'employer', userId, filters],
    queryFn: () => buildEmployerDeck(userId as string, filters),
    enabled: Boolean(userId),
  });
}
