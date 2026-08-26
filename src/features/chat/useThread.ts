import {
  useInfiniteQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';

import {
  listThreadPage,
  markThreadRead,
  THREAD_PAGE_SIZE,
  type Message,
  type ThreadCursor,
} from '../../api/messages';
import { useSessionStore } from '../../hooks/useSession';
import { supabase } from '../../lib/supabase';

type ThreadData = InfiniteData<Message[], ThreadCursor | undefined>;

const threadKey = (matchId: string) => ['thread', matchId] as const;

/**
 * Prepend a freshly-arrived/sent message to the newest page. Shared by the realtime
 * subscription and the send mutation so both speak the same paginated cache shape.
 */
export function appendThreadMessage(
  queryClient: QueryClient,
  matchId: string,
  message: Message,
): void {
  queryClient.setQueryData<ThreadData>(threadKey(matchId), (old) => {
    if (!old) return old;
    if (old.pages.some((page) => page.some((m) => m.id === message.id))) return old;
    const [newest, ...rest] = old.pages;
    return { ...old, pages: [[message, ...(newest ?? [])], ...rest] };
  });
}

// One thread, live + paginated. Pages load newest→oldest on demand (loadOlder);
// realtime INSERTs prepend to the cache (DOCS §13) and mark incoming messages read.
export function useThread(matchId: string) {
  const userId = useSessionStore((s) => s.session?.user.id);
  const queryClient = useQueryClient();

  const query = useInfiniteQuery({
    queryKey: threadKey(matchId),
    queryFn: ({ pageParam }) => listThreadPage(matchId, pageParam),
    initialPageParam: undefined as ThreadCursor | undefined,
    getNextPageParam: (lastPage) => {
      if (lastPage.length < THREAD_PAGE_SIZE) return undefined;
      const oldest = lastPage[lastPage.length - 1];
      return oldest ? { created_at: oldest.created_at, id: oldest.id } : undefined;
    },
    enabled: Boolean(matchId),
  });

  // Pages are descending (newest first); flatten + reverse to ascending for display.
  const messages = useMemo(() => (query.data?.pages.flat() ?? []).slice().reverse(), [query.data]);

  useEffect(() => {
    if (!matchId || !userId) return;

    const channel = supabase
      .channel(`thread-${matchId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `match_id=eq.${matchId}` },
        (payload) => {
          const message = payload.new as Message;
          const current = queryClient.getQueryData<ThreadData>(threadKey(matchId));
          if (!current) {
            // INSERT arrived before the initial fetch resolved — refetch, don't drop it.
            void queryClient.invalidateQueries({ queryKey: threadKey(matchId) });
          } else {
            appendThreadMessage(queryClient, matchId, message);
          }
          if (message.sender_user_id !== userId) {
            void markThreadRead(matchId, userId).catch(() => {});
          }
          queryClient.invalidateQueries({ queryKey: ['chats', userId] });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [matchId, userId, queryClient]);

  return {
    messages,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    hasOlder: query.hasNextPage,
    isLoadingOlder: query.isFetchingNextPage,
    loadOlder: query.fetchNextPage,
    refetch: query.refetch,
  };
}
