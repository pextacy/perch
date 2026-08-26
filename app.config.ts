import type { ExpoConfig } from 'expo/config';

// Env is read here and forwarded via `extra`, then consumed through
// `expo-constants` (see src/lib/env.ts). Never hard-code keys (CLAUDE.md §0.4).
const config: ExpoConfig = {
  name: 'Perch',
  slug: 'perch',
  scheme: 'perch',
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  assetBundlePatterns: ['**/*'],
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.perch.app',
  },
  android: {
    package: 'com.perch.app',
  },
  plugins: ['expo-router', 'expo-status-bar', 'expo-image', 'expo-notifications'],
  experiments: {
    // Typed routes need generated route types (.expo/types) to be present for
    // `tsc`; kept off so typecheck/CI is stable on a clean checkout.
    typedRoutes: false,
  },
  extra: {
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  },
};

export default config;
