import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';

import { queryClient } from '../lib/queryClient';
import { supabase } from '../lib/supabase';

// Supabase session as local UI state (Zustand). The single subscription below keeps
// it in sync with sign-in / sign-out / token refresh across the whole app.
type SessionState = {
  session: Session | null;
  initialized: boolean;
};

export const useSessionStore = create<SessionState>(() => ({
  session: null,
  initialized: false,
}));

let started = false;

/** Start the auth listener once (called from the root layout). */
export function initAuthListener(): void {
  if (started) return;
  started = true;

  void supabase.auth.getSession().then(({ data }) => {
    useSessionStore.setState({ session: data.session, initialized: true });
  });

  supabase.auth.onAuthStateChange((event, session) => {
    useSessionStore.setState({ session, initialized: true });
    // Tie the cache lifecycle to the session, not just the Sign-Out button: any way
    // a session ends (token-refresh failure, server-side revocation, deletion on
    // another device) must drop the previous user's cached data so it can't bleed
    // into the next account on this install.
    if (event === 'SIGNED_OUT') queryClient.clear();
  });
}

export function useSession(): Session | null {
  return useSessionStore((state) => state.session);
}
