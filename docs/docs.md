# DOCS.md — Technical Documentation

Architecture, data model, flows, and design system for **Perch**.
Product scope is in `PRD.md`; agent rules are in `CLAUDE.md`.

---

## 1. Overview

Perch is an Expo (React Native) mobile app backed by Supabase. Seekers swipe job cards,
employers swipe interested candidates, and a mutual right-swipe creates a match with a realtime
chat. All data is real and lives in Postgres (via Supabase); there is no mock layer and no gradient
anywhere in the UI.

---

## 2. Architecture

```
┌──────────────────────────────────────────────┐
│  Expo / React Native app (iOS + Android)       │
│                                                │
│  app/ (Expo Router screens)                    │
│        │ uses                                  │
│  src/features + src/components (UI, flat tokens)│
│        │ via hooks                             │
│  TanStack Query  ──►  src/api/*  ──► Supabase JS│
│  Zustand (local UI state)                       │
└───────────────┬────────────────────────────────┘
                │  HTTPS + WebSocket (realtime)
                ▼
┌──────────────────────────────────────────────┐
│  Supabase                                      │
│  - Auth (email/phone)                          │
│  - Postgres (schema below) + Row Level Security│
│  - Realtime (chat messages, matches)           │
│  - Storage (company logos, resume files)       │
└──────────────────────────────────────────────┘
```

Principles: components are presentational; all DB access is funneled through `src/api/*`; server
state is cached by TanStack Query; realtime subscriptions update the query cache.

---

## 3. Stack rationale

- **Supabase** gives real auth, Postgres, realtime chat, and storage out of the box, which is what
  makes "real data only" enforceable and removes any need for mocks.
- **TanStack Query** centralizes fetching/caching/invalidation, so UI never owns data logic.
- **Reanimated + Gesture Handler** give a 60fps custom swipe deck with full design control (no
  gradient-shipping deck library needed).
- **Expo Router** keeps navigation file-based and typed.

---

## 4. Folder structure

```
app/
  _layout.tsx                  # root providers (QueryClient, GestureHandlerRootView, theme)
  (auth)/
    sign-in.tsx
    role.tsx                   # choose seeker | employer
    onboarding-seeker.tsx
    onboarding-employer.tsx
  (tabs)/
    _layout.tsx                # bottom tabs
    discover.tsx
    matches.tsx
    chats.tsx
    activity.tsx
    profile.tsx
  match/[id].tsx
  chat/[matchId].tsx
src/
  api/
    auth.ts
    seekerProfiles.ts
    companies.ts
    jobs.ts
    swipes.ts
    matches.ts
    messages.ts
  components/
    SwipeCard.tsx              # job card / candidate card (no gradients, no seeker photo)
    SwipeDeck.tsx
    ActionBar.tsx              # pass / priority / interested buttons
    FitRing.tsx                # solid-color progress ring (computed value)
    Badge.tsx
    EmptyState.tsx
    Screen.tsx
  features/
    discover/
    matches/
    chat/
    profile/
  hooks/
  lib/
    supabase.ts
    queryClient.ts
    fit.ts                     # computeFit() — real, deterministic
  theme/
    tokens.ts
    typography.ts
  types/
    database.ts                # generated from Supabase
    domain.ts
supabase/
  migrations/
  seed.sql
```

---

## 5. Environment setup

Prerequisites: Node LTS, the Expo tooling (`npx expo`), the Supabase CLI, and Xcode/Android Studio
for simulators.

```bash
git clone <repo> && cd perch
npm install
cp .env.example .env          # fill in the values below
supabase start                # local Supabase
supabase db reset             # migrations + seed.sql (real rows)
npx expo start
```

`.env` (read via `app.config.ts` → `expo-constants`, never hard-coded):

```
EXPO_PUBLIC_SUPABASE_URL=...
EXPO_PUBLIC_SUPABASE_ANON_KEY=...
```

No service-role key ships in the app. Privileged operations run in Supabase Edge Functions.

---

## 6. Data model (Postgres)

Source of truth is `supabase/migrations`. Generated TS types live in `src/types/database.ts`.

```sql
-- roles
create type user_role as enum ('seeker', 'employer');
create type work_type as enum ('remote', 'hybrid', 'onsite');
create type employment_type as enum ('full_time', 'part_time', 'contract', 'hourly');
create type seniority as enum ('intern', 'junior', 'mid', 'senior', 'lead');
create type swipe_dir as enum ('left', 'right', 'up');     -- pass / interested / priority
create type swipe_target as enum ('job', 'seeker');
create type job_status as enum ('active', 'paused', 'closed');
create type match_status as enum ('new', 'chatting', 'expired', 'closed');

-- profiles (1:1 with auth.users)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null,
  created_at timestamptz not null default now()
);

create table seeker_profiles (
  user_id uuid primary key references profiles(id) on delete cascade,
  headline text not null,
  bio text,
  experience_years int not null default 0,
  skills text[] not null default '{}',
  seniority seniority not null,
  desired_salary_min int,
  desired_salary_max int,
  salary_currency text not null default 'TRY',
  salary_visible boolean not null default false,
  work_pref work_type not null,
  location text,
  links jsonb not null default '[]',
  is_open boolean not null default true,        -- "open to work"
  updated_at timestamptz not null default now()
  -- NOTE: no photo column. Seeker cards never show a photo.
);

create table companies (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  about text,
  logo_path text,                                -- company logo only (Storage)
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

create table jobs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  title text not null,
  description text not null,
  skills text[] not null default '{}',
  seniority seniority not null,
  work_type work_type not null,
  employment_type employment_type not null,
  salary_min int,
  salary_max int,
  salary_currency text not null default 'TRY',
  location text,
  status job_status not null default 'active',
  created_at timestamptz not null default now()
);

-- one row per swipe action; actor is the swiper
create table swipes (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null references profiles(id) on delete cascade,
  target swipe_target not null,
  target_id uuid not null,                       -- job.id or seeker user_id
  direction swipe_dir not null,
  created_at timestamptz not null default now(),
  unique (actor_user_id, target, target_id)
);

create table matches (
  id uuid primary key default gen_random_uuid(),
  seeker_user_id uuid not null references profiles(id) on delete cascade,
  job_id uuid not null references jobs(id) on delete cascade,
  status match_status not null default 'new',
  expires_at timestamptz,                         -- ghost mitigation
  created_at timestamptz not null default now(),
  unique (seeker_user_id, job_id)
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references matches(id) on delete cascade,
  sender_user_id uuid not null references profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
```

Row Level Security: users read/write only their own profile rows; a match's chat is readable only
by its seeker and the job's company owner; the **first message in a match must be from the seeker**
(enforced by a policy/trigger). Employer write access to `jobs` is gated on `companies.verified`.

---

## 7. Auth flow

1. Sign in (email or phone) via Supabase Auth.
2. If no `profiles` row → role selection → create `profiles` row.
3. Role-specific onboarding creates `seeker_profiles` or a `companies` row.
4. Land on the relevant Discover tab.

---

## 8. Core flow: swipe → match → chat

1. Seeker swipes a job. App inserts a `swipes` row (`target='job'`, `direction='right'|'up'`).
2. That job's interested seekers appear in the employer's deck.
3. Employer swipes the seeker right → inserts a `swipes` row (`target='seeker'`).
4. A trigger/Edge Function checks for the reciprocal swipe; if both exist, it inserts a `matches` row
   and sets `expires_at`.
5. Both sides get a realtime match event + push notification.
6. The **seeker** sends the first message (RLS enforces this); chat is realtime via Supabase Realtime.
7. `matches.status` moves `new → chatting` on first message; `→ expired` if `expires_at` passes with no chat.

A "left" swipe records a pass so the card never reappears; it never creates a match.

---

## 9. Fit score (real, deterministic)

`src/lib/fit.ts` implements PRD §11 exactly, using only real columns:

```ts
export function computeFit(seeker: SeekerProfile, job: Job): number {
  const skillOverlap = job.skills.length
    ? intersection(seeker.skills, job.skills).length / job.skills.length
    : 0;
  const seniorityMatch = seniorityScore(seeker.seniority, job.seniority); // 1 | 0.5 | 0
  const workTypeMatch = seeker.work_pref === job.work_type ? 1 : 0;
  const salaryCompat = salaryScore(seeker, job); // 1 | 0.5 | 0

  return Math.round(
    (0.45 * skillOverlap + 0.2 * seniorityMatch + 0.2 * workTypeMatch + 0.15 * salaryCompat) * 100,
  );
}
```

The value is computed on read from live data — never stored as a constant, never randomized.

---

## 10. Screens & navigation map

| Route                 | Screen      | Notes                                   |
| --------------------- | ----------- | --------------------------------------- |
| `(auth)/sign-in`      | Sign in     | Supabase auth                           |
| `(auth)/role`         | Pick role   | seeker / employer                       |
| `(auth)/onboarding-*` | Onboarding  | builds profile/company                  |
| `(tabs)/discover`     | Discover    | swipe deck (jobs or candidates by role) |
| `(tabs)/matches`      | Matches     | list with status/expiry                 |
| `(tabs)/chats`        | Chats       | realtime threads                        |
| `(tabs)/activity`     | Activity    | interests / posted roles                |
| `(tabs)/profile`      | Profile     | edit, verification, settings            |
| `match/[id]`          | Match modal | mutual-match celebration + start chat   |
| `chat/[matchId]`      | Chat thread | realtime messages                       |

---

## 11. Components

`SwipeDeck` renders up to 3 stacked `SwipeCard`s using Reanimated shared values for drag, rotation,
and the interested/pass/priority stamps; the front card has Gesture Handler pan. `ActionBar` mirrors
the gestures with buttons. `FitRing` draws a solid-color ring from the computed fit value. `SwipeCard`
shows: company/role facts, salary range, work type, seniority, skills, and fit — and for candidate
cards, skills/experience only (no photo).

---

## 12. State & data patterns

- Server state: TanStack Query. Query keys per entity, e.g. `['deck', userId, filters]`,
  `['matches', userId]`, `['messages', matchId]`.
- Mutations (`swipe`, `sendMessage`, `postJob`) invalidate or optimistically update the relevant keys.
- Local UI state (filter sheet open, current card index) lives in Zustand or component state.
- Realtime: a Supabase channel subscription for `messages` and `matches` writes into the query cache.

---

## 13. Realtime chat

Subscribe to `messages` filtered by `match_id`; append new rows to the cached thread; mark `read_at`
on view. Match events arrive on a `matches` channel and surface the match screen + push.

---

## 14. Design system (solid colors only — no gradients)

`src/theme/tokens.ts`:

```ts
export const tokens = {
  color: {
    bg: '#FFFFFF',
    surface: '#F5F5F7',
    surfaceAlt: '#EFEFF3',
    border: '#E5E5EA',
    textPrimary: '#111114',
    textSecondary: '#6B6B76',
    textFaint: '#9A9AA5',
    primary: '#4B3FD4', // brand (solid)
    onPrimary: '#FFFFFF',
    success: '#0E9F6E', // interested
    danger: '#E5484D', // pass
    accent: '#E8A317', // priority interest
    shadow: 'rgba(17,17,20,0.12)', // single flat shadow color, NOT a gradient
  },
  space: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
  radius: { sm: 8, md: 14, lg: 22, pill: 999 },
  type: {
    display: { fontSize: 26, fontWeight: '800', lineHeight: 30 },
    title: { fontSize: 20, fontWeight: '700', lineHeight: 26 },
    body: { fontSize: 15, fontWeight: '400', lineHeight: 22 },
    label: { fontSize: 12, fontWeight: '600', lineHeight: 16 },
  },
} as const;
```

Rules: never use a color literal in a component — import from tokens. Elevation is a single flat
shadow using `color.shadow`. No `LinearGradient`/`RadialGradient`/gradient package anywhere.

---

## 15. Build & deploy

- EAS Build for iOS/Android binaries; EAS Submit to the stores.
- App config and env via `app.config.ts` + `expo-constants`.
- Migrations applied to staging/prod Supabase via the Supabase CLI/CI before release.

---

## 16. Testing

- Unit-test pure logic (`computeFit`, salary/seniority scoring) with real input values.
- Integration tests run against a **dedicated Supabase test project** with the real schema and seeded
  real rows — never against in-memory mock objects (see `CLAUDE.md §0.2`).
- E2E (optional, P1): Maestro/Detox on the swipe→match→chat flow.

---

## 17. Conventions

See `CLAUDE.md` for the enforced golden rules (no gradients, no mocks, no seeker photos, TypeScript
strict, DB access only via `src/api`, handle loading/error/empty everywhere).
