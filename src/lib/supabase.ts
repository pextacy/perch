import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

import type { Database } from '../types/database';
import { env } from './env';

// The ONE Supabase client (CLAUDE.md §6, DOCS.md §2). All DB access funnels through
// src/api/*; components never import this directly. No service-role key ships here.
// Typed with the generated Database so every query is end-to-end typed.
export const supabase = createClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
