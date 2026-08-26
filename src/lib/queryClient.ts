import { QueryClient } from '@tanstack/react-query';

// Central server-state cache (DOCS.md §12). Realtime subscriptions write into this cache.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});
