import Constants from 'expo-constants';

// Reads public env forwarded by app.config.ts → expo-constants (DOCS.md §5).
// Throws lazily (only when the Supabase client is first used) so the foundation
// app can boot before a real backend is wired in.
type Extra = {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
};

function required(value: string | undefined, name: string): string {
  if (!value) {
    throw new Error(
      `Missing environment variable: ${name}. Copy .env.example to .env and fill it in.`,
    );
  }
  return value;
}

const extra = (Constants.expoConfig?.extra ?? {}) as Extra;

export const env = {
  get supabaseUrl(): string {
    return required(extra.supabaseUrl, 'EXPO_PUBLIC_SUPABASE_URL');
  },
  get supabaseAnonKey(): string {
    return required(extra.supabaseAnonKey, 'EXPO_PUBLIC_SUPABASE_ANON_KEY');
  },
} as const;
