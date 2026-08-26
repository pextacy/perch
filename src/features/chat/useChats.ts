import { useQuery } from '@tanstack/react-query';

import { useProfile } from '../../hooks/useProfile';
import { useSessionStore } from '../../hooks/useSession';
import { buildChatList } from './chat';

export function useChats() {
  const userId = useSessionStore((s) => s.session?.user.id);
  const profile = useProfile();
  const role = profile.data?.role;
  return useQuery({
    // role is part of the key: the list is built per-role, so a role change must not
    // serve a list cached for the old role. ['chats', userId] invalidations still
    // match this as a prefix.
    queryKey: ['chats', userId, role],
    queryFn: () => buildChatList(role as 'seeker' | 'employer'),
    enabled: Boolean(userId) && Boolean(role),
  });
}
