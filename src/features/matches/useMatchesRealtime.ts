import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { getMatch } from '../../api/matches';
import { useSessionStore } from '../../hooks/useSession';
import { supabase } from '../../lib/supabase';

// Match ids we've already surfaced, kept at module scope so the dedupe survives
// hook remounts (sign-in/out, layout churn) and never re-opens the same match.
const openedMatches = new Set<string>();

// Live match events (DOCS §13). On a new match the list refreshes and the match
// screen opens on both sides without a manual refresh; RLS is the visibility filter
// (getMatch returns null for matches the caller may not see).
export function useMatchesRealtime() {
  const userId = useSessionStore((s) => s.session?.user.id);
  const queryClient = useQueryClient();
  const router = useRouter();

  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel('matches-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'matches' },
        async (payload) => {
          const id = (payload.new as { id?: string }).id;
          if (!id) return;
          const match = await getMatch(id);
          if (!match) return; // not visible to this user (RLS)
          queryClient.invalidateQueries({ queryKey: ['matches', userId] });
          queryClient.invalidateQueries({ queryKey: ['chats', userId] });
          if (!openedMatches.has(match.id)) {
            openedMatches.add(match.id);
            router.push(`/match/${match.id}`);
          }
        },
      )
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'matches' }, () => {
        queryClient.invalidateQueries({ queryKey: ['matches', userId] });
        // The chat list embeds the match (status/expiry), so it must refresh too.
        queryClient.invalidateQueries({ queryKey: ['chats', userId] });
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, queryClient, router]);
}
