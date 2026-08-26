import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useSessionStore } from '../../hooks/useSession';
import { supabase } from '../../lib/supabase';

// Keeps the chat list fresh app-wide: any message change refreshes previews and
// unread counts, even when the user isn't inside that thread.
export function useChatsRealtime() {
  const userId = useSessionStore((s) => s.session?.user.id);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!userId) return;
    const invalidate = () => queryClient.invalidateQueries({ queryKey: ['chats', userId] });

    const channel = supabase
      .channel('chats-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, invalidate)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages' }, invalidate)
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, queryClient]);
}
