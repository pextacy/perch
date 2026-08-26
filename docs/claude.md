# CLAUDE.md

Instructions for any AI agent (Claude Code, etc.) working in this repository.
Read this file fully before writing or changing code.

This is **Perch**, a swipe-based, two-sided job marketplace. Mobile only, built with Expo.
(Brand metaphor: a bird settling onto the right branch — "find your perch." Tagline: _Find your perch._)
Product details live in `PRD.md`. Architecture and schema live in `DOCS.md`.

---

## 0. Golden rules (non-negotiable)

These override convenience, speed, and any default behavior. If a task seems to require breaking
one of these, **stop and ask** instead of breaking it.

1. **NO GRADIENTS. ANYWHERE.** Every fill is a solid color. Do not use `expo-linear-gradient`,
   `react-native-svg` gradient defs, `LinearGradient`, `RadialGradient`, CSS-like gradient strings,
   or any gradient via shadow/overlay tricks. If you reach for a gradient, use a solid token instead.
   Do not install any gradient package.
2. **NO MOCK DATA. EVER.** No hard-coded sample arrays, no `faker`, no lorem ipsum, no placeholder
   images, no fabricated fit scores, no in-memory fake stores, no `if (DEV) return fakeData`.
   The app reads and writes **real data from Supabase** in every environment, including local dev.
   To see data locally, seed the real dev database (`supabase/seed.sql`) — those are real rows, not mocks.
   Empty/loading/error states handle the no-data case; they are not a substitute for real data.
3. **TypeScript strict.** No `any`, no `@ts-ignore`, no `as unknown as`. Fix the types.
4. **No secrets in the repo.** Keys come from environment variables only.
5. **No seeker photos.** Seeker cards must never render a profile photo (bias/legal). See PRD §6.
6. **Don't widen scope.** Implement exactly what the task asks. Note follow-ups instead of building them.

---

## 1. Tech stack (do not swap without approval)

| Concern                      | Choice                                                                   |
| ---------------------------- | ------------------------------------------------------------------------ |
| Framework                    | Expo (managed) + React Native + TypeScript (strict)                      |
| Routing                      | Expo Router (file-based)                                                 |
| Backend                      | Supabase — Postgres, Auth, Realtime, Storage                             |
| Server state / data fetching | TanStack Query (`@tanstack/react-query`) over the Supabase client        |
| Local/UI state               | Zustand                                                                  |
| Gestures / swipe deck        | `react-native-reanimated` + `react-native-gesture-handler` (custom deck) |
| Images                       | `expo-image`                                                             |
| Forms/validation             | `react-hook-form` + `zod`                                                |
| Lists                        | `@shopify/flash-list`                                                    |
| Notifications                | `expo-notifications`                                                     |
| Build/deploy                 | EAS Build + EAS Submit                                                   |

Do not add a UI kit that ships gradient components by default. Styling is a local token system
(see `src/theme`) using `StyleSheet`.

---

## 2. Commands

```bash
# install
npm install

# run dev (Expo)
npx expo start

# type check (must pass before commit)
npm run typecheck        # tsc --noEmit

# lint + format
npm run lint             # eslint
npm run format           # prettier --write

# tests (run against the test Supabase project, never against in-memory mocks)
npm run test

# Supabase (local schema + seed of REAL rows for dev)
supabase db reset        # applies migrations + seed.sql

# production builds
eas build --platform ios
eas build --platform android
```

A change is not done until `npm run typecheck` and `npm run lint` both pass.

---

## 3. Repository structure

```
app/                     # Expo Router routes (screens)
  (auth)/                # sign-in, onboarding
  (tabs)/                # discover, matches, chats, activity, profile
  match/[id].tsx
  chat/[matchId].tsx
src/
  api/                   # Supabase queries/mutations (the ONLY place that talks to the DB)
  components/            # reusable UI (SwipeCard, ActionBar, EmptyState, ...)
  features/              # feature modules (discover, matches, chat, profile)
  hooks/                 # shared hooks
  lib/                   # supabase client, query client, utils
  theme/                 # tokens.ts, typography.ts (SOLID colors only)
  types/                 # generated DB types + domain types
supabase/
  migrations/            # SQL migrations (source of truth for schema)
  seed.sql               # real seed rows for dev
```

Rules:

- Components never call Supabase directly. All DB access goes through `src/api/*` and is consumed via TanStack Query hooks.
- Never put colors as literals in components. Import from `src/theme/tokens.ts`.

---

## 4. Coding conventions

- Components: function components, named exports, one component per file, PascalCase filenames.
- Hooks: `useThing`, return objects not positional tuples for >2 values.
- Files/folders: kebab-case for folders, PascalCase for component files, camelCase for utils.
- No default exports except Expo Router route files (which require them).
- Keep components presentational; data/logic lives in hooks and `src/api`.
- Prefer `zod` schemas for any external/DB data; infer TS types from the schema.
- Handle the three states explicitly everywhere data is fetched: **loading, error, empty.**

---

## 5. Design system rules

Full token table is in `DOCS.md §Design`. Enforced rules:

- **Solid colors only.** Backgrounds, buttons, cards, badges, overlays — all flat.
- Use tokens: `tokens.color.bg`, `tokens.color.surface`, `tokens.color.primary`,
  `tokens.color.success` (interested), `tokens.color.danger` (pass), `tokens.color.accent` (priority).
- Spacing on a 4px scale via `tokens.space`.
- Radii via `tokens.radius`. Elevation via flat shadows (subtle, single solid shadow color) — never a gradient.
- Typography via `tokens.type` (defined weights/sizes/line-heights).
- Respect reduced-motion and visible keyboard/focus states.

---

## 6. Data layer rules

- Single Supabase client in `src/lib/supabase.ts`.
- Every read/write is a typed function in `src/api/<entity>.ts` returning typed data.
- Wrap reads in `useQuery` and writes in `useMutation`; invalidate the right query keys on success.
- DB types are generated from the schema (`supabase gen types typescript`) into `src/types/database.ts`. Do not hand-write row types.
- The **fit score is computed from real columns** (skills, seniority, work type, salary) using the formula in PRD §11 — never stored as a fabricated constant and never randomized.

---

## 7. Do / Don't

**Do**

- Read from real Supabase data in all states.
- Add a migration for every schema change.
- Write empty/loading/error states for every data screen.
- Ask before adding a dependency.

**Don't**

- Don't use any gradient, ever.
- Don't introduce mock/stub/fake data, fixtures-as-app-data, or random fit scores.
- Don't render seeker photos.
- Don't put DB calls in components.
- Don't commit secrets or `.env`.

---

## 8. Definition of done

- [ ] Implements exactly the requested task, nothing extra.
- [ ] `npm run typecheck` passes (no `any`, no ignores).
- [ ] `npm run lint` passes.
- [ ] No gradients introduced.
- [ ] No mock/placeholder data introduced; reads real data from Supabase.
- [ ] Loading, error, and empty states handled for any data UI.
- [ ] Schema changes have a migration + updated generated types.

---

## 9. When unsure — ask

Stop and ask the maintainer if a task seems to need: a gradient, any mock/placeholder data,
a seeker photo, a new dependency, a schema change with unclear ownership, or a change to the
tech stack in §1.
