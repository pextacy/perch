const expoFlat = require('eslint-config-expo/flat');
const prettierRecommended = require('eslint-plugin-prettier/recommended');

const perch = require('./eslint-rules');

module.exports = [
  {
    ignores: [
      'node_modules/**',
      '.expo/**',
      'dist/**',
      'coverage/**',
      'eslint-rules/**',
      'supabase/functions/**',
      'babel.config.js',
      'metro.config.js',
    ],
  },
  ...expoFlat,
  {
    // Perch golden-rule enforcement (CLAUDE.md §0).
    plugins: { perch },
    rules: {
      'perch/no-gradients': 'error',
      'perch/no-color-literals': 'error',
      'perch/no-seeker-photo': 'error',
    },
  },
  {
    // The token file is the ONE place color literals are allowed to live.
    files: ['src/theme/**'],
    rules: { 'perch/no-color-literals': 'off' },
  },
  {
    // Reanimated mutates shared values via `.value =` on the UI thread — the
    // correct idiom, but the React-Compiler immutability rule flags it.
    files: ['src/components/SwipeDeck.tsx'],
    rules: { 'react-hooks/immutability': 'off', 'react-hooks/refs': 'off' },
  },
  prettierRecommended,
];
