# PHASES.md — Production Build Plan for Perch

> Sequenced, end-to-end build plan to take **Perch** from an empty repo to a production
> release on the App Store and Google Play. Every phase is shippable, leaves the app in a
> working state, and honors the non-negotiable rules in `CLAUDE.md` (no gradients, no mock
> data, no seeker photos, TypeScript strict, DB access only via `src/api`, every data screen
> handles loading/error/empty).
>
> Source documents: product scope in `PRD.md`, architecture & schema in `DOCS.md`, agent
> rules in `CLAUDE.md`. This file is the **execution order**; it adds nothing to product
> scope, it only sequences it.

| Field        | Value                                               |
| ------------ | --------------------------------------------------- |
| Document     | Engineering Phase Plan                              |
| Version      | 1.0                                                 |
| Status       | Ready to build                                      |
| Platform     | Mobile only (iOS + Android via Expo / React Native) |
| Last updated | 2026-06-19                                          |

---

## How to read this document

- Phases are **ordered**: each one depends on the ones before it. Do not start a phase until
  the previous phase's **Exit criteria** are all checked.
- Every phase lists: **Goal**, **Scope (what to build)**, **Out of scope**, **Deliverables**,
  **Exit criteria (Definition of Done)**, and **Risks/notes**.
- "Production-ready" here means: typed end-to-end, real data only, RLS enforced, the three UI
  states (loading/error/empty) handled, `npm run typecheck` and `npm run lint` green, and the
  feature verified on a physical iOS and Android device — not just a simulator.
- Feature IDs (F1–F16) map to `PRD.md §8`. Priorities P0/P1/P2 are inherited from the PRD.

### Phase map at a glance

| Phase | Theme                                  | PRD features          | Ships?                   |
| ----- | -------------------------------------- | --------------------- | ------------------------ |
| 0     | Foundation & tooling                   | —                     | Internal build           |
| 1     | Backend: schema, RLS, fit logic        | data model            | Internal build           |
| 2     | Auth & onboarding                      | F1, F2, F3            | Internal build           |
| 3     | Discover & swipe deck                  | F5, F6, F7, F10       | Internal build           |
| 4     | Match engine                           | F8                    | Internal build           |
| 5     | Realtime chat                          | F9                    | **MVP feature-complete** |
| 6     | Activity, profile, job management      | F4 surfaced           | Internal build           |
| 7     | Ghost mitigation, priority, undo, push | F11, F12, F13, F14    | **Public beta (P1)**     |
| 8     | Hardening, QA, store release           | —                     | **Production v1.0**      |
| 9     | Monetization                           | F15                   | Revenue release (P2)     |
| 10    | Scale                                  | F16, smarter matching | Growth (P2)              |

Phases 0–8 constitute the **production MVP** described in `PRD.md §13` as "Phase 1 — MVP (this
build)". Phases 9–10 correspond to the PRD's later product phases and are scoped here only at a
high level.

---

## Phase 0 — Foundation & tooling

**Goal:** a clean, typed, lint-enforced Expo project that builds and runs on both platforms,
with the folder structure from `DOCS.md §4` and `CLAUDE.md §3` in place — but no product
features yet.

**Scope (what to build)**

- Initialize Expo (managed) + TypeScript **strict** project; Expo Router file-based routing.
- Create the exact folder skeleton: `app/`, `src/api`, `src/components`, `src/features`,
  `src/hooks`, `src/lib`, `src/theme`, `src/types`, `supabase/migrations`, `supabase/seed.sql`.
- Install the approved stack only (`CLAUDE.md §1`): TanStack Query, Zustand, Reanimated,
  Gesture Handler, `expo-image`, `react-hook-form` + `zod`, `@shopify/flash-list`,
  `expo-notifications`, Supabase JS. No UI kit that ships gradients.
- `src/theme/tokens.ts` + `src/theme/typography.ts` exactly as in `DOCS.md §14` (solid colors only).
- `src/lib/supabase.ts` (single client), `src/lib/queryClient.ts`, `app/_layout.tsx` root
  providers (QueryClient, GestureHandlerRootView, theme).
- `app.config.ts` reading env via `expo-constants`; `.env.example` with the two
  `EXPO_PUBLIC_SUPABASE_*` keys. No secrets committed.
- Tooling: ESLint, Prettier, `tsconfig` strict, npm scripts `typecheck`/`lint`/`format`/`test`.
- A custom ESLint rule (or lint config) that **fails the build on**: gradient imports/strings,
  raw color literals in components, and seeker photo fields — to enforce `CLAUDE.md §0`
  automatically rather than by review alone.
- CI pipeline (GitHub Actions or equivalent): install → typecheck → lint → test on every PR.
- Reusable primitives skeleton: `Screen.tsx`, `EmptyState.tsx`, `Badge.tsx` (presentational,
  token-driven, no data).

**Out of scope:** any screen with real product data, auth, swiping.

**Deliverables**

- Repo that runs `npx expo start` and shows a placeholder Discover route on iOS + Android.
- Green CI on `typecheck` + `lint` + `test` (tests can be a single passing smoke test).

**Exit criteria (DoD)**

- [ ] `npm run typecheck` and `npm run lint` pass with zero warnings.
- [ ] App boots on a physical iOS device and a physical Android device.
- [ ] Lint rule rejects a deliberately-added gradient and a raw hex literal (verified).
- [ ] `.env.example` present; no real keys in git history.

**Risks/notes:** lock dependency versions now; Reanimated/Gesture Handler require the
Babel/plugin and `GestureHandlerRootView` wiring — get this right before Phase 3.

---

## Phase 1 — Backend: schema, RLS, fit logic

**Goal:** the full Postgres data model from `DOCS.md §6` exists as migrations, Row Level
Security is enforced, generated TS types are wired in, and the deterministic fit score is
implemented and unit-tested. This phase is **backend-first on purpose** so every later screen
reads real data from day one (`CLAUDE.md §0.2`).

**Scope (what to build)**

- `supabase/migrations`: all enums (`user_role`, `work_type`, `employment_type`, `seniority`,
  `swipe_dir`, `swipe_target`, `job_status`, `match_status`) and all tables (`profiles`,
  `seeker_profiles`, `companies`, `jobs`, `swipes`, `matches`, `messages`) exactly per
  `DOCS.md §6`. **No photo column on `seeker_profiles`** (enforced).
- **Row Level Security** policies:
  - Users read/write only their own `profiles` / `seeker_profiles` rows.
  - `companies` writable only by `owner_user_id`; `jobs` writable only when
    `companies.verified = true` (`DOCS.md §6`).
  - A match's `messages` are readable only by the match's seeker and the job's company owner.
  - **First message must be from the seeker** — enforced by a policy/trigger, not just app code.
  - `swipes` insert restricted to `actor_user_id = auth.uid()`.
- Indexes for deck queries (e.g. `jobs(status)`, `swipes(actor_user_id, target, target_id)`,
  `matches(seeker_user_id)`, `messages(match_id, created_at)`).
- Generated DB types into `src/types/database.ts` via `supabase gen types typescript`
  (never hand-written). Domain types in `src/types/domain.ts`.
- `src/lib/fit.ts` — `computeFit(seeker, job)` implementing `PRD.md §11` / `DOCS.md §9`
  exactly, plus `seniorityScore`, `salaryScore`, `intersection`. Computed on read, never stored.
- `supabase/seed.sql` — **real** seed rows (real jobs/companies/seekers for the launch
  vertical+city) for local dev. These are real rows, not mocks (`CLAUDE.md §0.2`).
- Unit tests for `computeFit` and the scoring helpers with real input values (`DOCS.md §16`).

**Out of scope:** the match-creation trigger/Edge Function (Phase 4); chat realtime (Phase 5).

**Deliverables**

- `supabase db reset` applies all migrations + seed cleanly on a fresh local Supabase.
- A dedicated **Supabase test project** configured for integration tests (`DOCS.md §16`).

**Exit criteria (DoD)**

- [ ] All tables + enums + RLS deployed; `supabase db reset` is idempotent and clean.
- [ ] RLS verified with at least two test users (each can only see their own rows; cross-user
      reads denied; an attempt to send the first message as the employer is rejected by policy).
- [ ] `src/types/database.ts` regenerated and committed; no hand-written row types.
- [ ] `computeFit` unit tests pass and match the formula's expected outputs exactly.
- [ ] No `seeker_profiles.photo` column exists.

**Risks/notes:** RLS is the security boundary — treat policy tests as P0. Write the
`messages` "seeker-first" policy carefully (allow employer messages only once ≥1 message
exists in the thread).

---

## Phase 2 — Auth & onboarding (F1, F2, F3)

**Goal:** a real user can sign in, pick a role, complete role-specific onboarding that writes
real rows, and land on the correct Discover tab. Auth flow per `DOCS.md §7`.

**Scope (what to build)**

- `src/api/auth.ts`: Supabase email/phone auth; session restore; sign-out.
- `app/(auth)/sign-in.tsx` — email/phone sign-in (F1).
- `app/(auth)/role.tsx` — choose seeker | employer; creates the `profiles` row.
- `app/(auth)/onboarding-seeker.tsx` (F2): headline, skills, experience years, seniority,
  salary expectation (min/max/currency/visibility), work preference, location, links,
  open-to-work. `react-hook-form` + `zod`; writes `seeker_profiles`. **No photo field.**
- `app/(auth)/onboarding-employer.tsx` (F3): company name/about/logo (Storage), then company
  verification entry point (corporate email / tax id per `PRD.md §16`). Writes `companies`
  (`verified=false` until verified).
- `src/api/seekerProfiles.ts`, `src/api/companies.ts` (typed reads/writes).
- Routing guard in `app/_layout.tsx`: no profile → role; profile but no
  seeker_profile/company → onboarding; complete → tabs.
- Bottom tab shell `app/(tabs)/_layout.tsx`: Discover · Matches · Chats · Activity · Profile
  (`PRD.md §10`), tab content stubbed with proper empty states.

**Out of scope:** the actual verification approval workflow backend (manual/admin in MVP —
see `PRD.md §16` open question); job posting UI (Phase 6).

**Deliverables**

- A new account can be created end-to-end on device for both roles and reach Discover.

**Exit criteria (DoD)**

- [ ] Seeker and employer onboarding each write a real row and are reflected in Supabase.
- [ ] Forms validate with `zod`; invalid input blocked with clear errors.
- [ ] Session persists across app restart; sign-out returns to sign-in.
- [ ] Routing guard sends each user to the right place based on their real DB state.
- [ ] Loading/error/empty states present on every onboarding step.
- [ ] No seeker photo field anywhere in onboarding.

**Risks/notes:** decide the verification method for the launch market (`PRD.md §17`). MVP can
gate `jobs` writes on a manually-flipped `companies.verified` flag while a self-serve flow is
deferred — but the gate itself must be live now.

---

## Phase 3 — Discover & swipe deck (F5, F6, F7, F10)

**Goal:** the core interaction. Seekers swipe real job cards; employers swipe real
interested-candidate cards; the computed fit score is shown; filters narrow the deck. 60fps,
no gradients, no seeker photos.

**Scope (what to build)**

- `src/components/SwipeCard.tsx` (job card / candidate card; no gradients; **no seeker photo**;
  shows salary range, work type, seniority, skills, fit — `DOCS.md §11`, `PRD.md §6`).
- `src/components/SwipeDeck.tsx` — up to 3 stacked cards using Reanimated shared values for
  drag/rotation + interested/pass/priority stamps; front card has Gesture Handler pan
  (`DOCS.md §11`).
- `src/components/ActionBar.tsx` — pass ✕ / priority ★ / interested ✓ buttons mirroring gestures.
- `src/components/FitRing.tsx` — solid-color ring from the **computed** fit value (never faked).
- `src/api/jobs.ts`, `src/api/swipes.ts`: deck query (excluding already-swiped + own/closed),
  swipe insert (unique on `(actor, target, target_id)` so a card never reappears).
- `app/(tabs)/discover.tsx`:
  - Seeker deck = real active jobs ranked (fit + visibility balancing per `PRD.md §16`).
  - Employer deck = real candidates who right/priority-swiped that employer's jobs.
- Filters (F10) `PRD.md §10`: role/location/salary/work type/seniority filter sheet; filter
  state in Zustand; query key includes filters (`['deck', userId, filters]`, `DOCS.md §12`).
- Swipe-left records a pass (`direction='left'`) and never creates a match (`DOCS.md §8`).
- Empty deck → real empty state (no mock cards, `CLAUDE.md §0.2`).

**Out of scope:** match creation on reciprocal swipe (Phase 4); undo and priority quota
enforcement (Phase 7 — buttons exist now, quota/undo limits come later).

**Deliverables**

- Both roles can swipe through a real deck and every swipe persists to `swipes`.

**Exit criteria (DoD)**

- [ ] Deck reads only real rows from Supabase; empty state shown when no cards.
- [ ] Swiping is smooth (target 60fps) on a mid-range physical Android device.
- [ ] Every swipe writes a `swipes` row; swiped cards never reappear.
- [ ] Fit score on the card equals `computeFit` output for that pair (spot-checked).
- [ ] Filters change the deck via query-key invalidation; no client-side faking.
- [ ] No gradient and no seeker photo anywhere on the cards (lint + visual check).

**Risks/notes:** deck ranking must include **visibility balancing** so popular roles don't
flood and starve others (`PRD.md §16`). Keep ranking deterministic and server-driven where
possible; document the ranking inputs.

---

## Phase 4 — Match engine (F8)

**Goal:** a mutual right/priority swipe reliably creates exactly one match and surfaces the
match screen on both sides, in realtime. Match logic per `PRD.md §11` and `DOCS.md §8`.

**Scope (what to build)**

- **Match-creation trigger / Supabase Edge Function**: on a `swipes` insert, check for the
  reciprocal swipe for the same `(seeker, job)` pair; if both exist, insert one `matches` row
  (unique on `(seeker_user_id, job_id)`) and set `expires_at` (`DOCS.md §8`). Idempotent —
  concurrent swipes must not create duplicate matches.
- `src/api/matches.ts`: list matches, get one, status transitions.
- `app/match/[id].tsx`: mutual-match screen (`PRD.md §10`, `DOCS.md §10`) with CTA to start
  chat; the **seeker-first** rule is reflected in the CTA copy per role.
- `app/(tabs)/matches.tsx`: real match list with status (new / chatting / expiring)
  (`PRD.md §10`).
- Realtime `matches` channel subscription writing into the TanStack Query cache
  (`DOCS.md §12, §13`) so the match screen can appear without a manual refresh.

**Out of scope:** chat messages (Phase 5); expiry enforcement job + response badges (Phase 7).

**Deliverables**

- Two devices: seeker right-swipes a job, employer right-swipes that seeker → both see a match.

**Exit criteria (DoD)**

- [ ] A reciprocal swipe creates exactly one `matches` row; verified under concurrency.
- [ ] No match is ever created from a left swipe.
- [ ] Match screen appears on both sides via realtime (no manual refresh).
- [ ] Matches list reflects real status and updates live.
- [ ] `expires_at` is set on creation (enforcement deferred to Phase 7, but the value is correct).

**Risks/notes:** prefer the match check in a DB trigger or Edge Function (server-trusted) over
client logic, so it can't be bypassed and races are handled atomically.

---

## Phase 5 — Realtime chat (F9) — **MVP feature-complete**

**Goal:** matched users can chat in realtime, with the **seeker sending the first message**
enforced at the database layer. Completing this phase makes the PRD's P0 set functional.

**Scope (what to build)**

- `src/api/messages.ts`: send message, list thread (paginated, ordered), mark `read_at`.
- `app/chat/[matchId].tsx`: realtime thread UI; subscribe to `messages` filtered by `match_id`,
  append new rows to the cached thread, mark read on view (`DOCS.md §13`).
- `app/(tabs)/chats.tsx`: conversation list (FlashList) with last message + unread state.
- **Seeker-first** rule surfaced in UI (employer composer disabled until the seeker has sent
  the first message) **and** enforced by the RLS policy/trigger from Phase 1 — UI is a
  convenience, the DB is the guarantee (`PRD.md §6`, `DOCS.md §6`).
- `matches.status` transitions `new → chatting` on first message (`DOCS.md §8`).
- Loading/error/empty states for both the chat list and the thread.

**Out of scope:** push notifications (Phase 7); message attachments/typing indicators (not in
PRD — do not build).

**Deliverables**

- End-to-end on two devices: match → seeker messages first → realtime back-and-forth.

**Exit criteria (DoD)**

- [ ] Messages deliver in realtime both directions; thread ordering stable.
- [ ] Employer cannot send the first message (DB rejects it; UI disables it).
- [ ] `read_at` and `status → chatting` update correctly.
- [ ] Chat list shows real threads with unread indicators; empty state when none.
- [ ] No mock messages anywhere.

> **Milestone: MVP feature-complete.** All `PRD.md §8` **P0** features (F1–F10) are now built
> on real data. Internal dogfooding starts here.

---

## Phase 6 — Activity, profile & job management (F4 surfaced)

**Goal:** the remaining P0 surfaces that make the app usable day-to-day: employers create/edit
jobs, both roles see their Activity, and everyone can edit their profile/company and settings.

**Scope (what to build)**

- **Job posting create/edit (F4)** `app/(tabs)` flow for employers: title, description, skills,
  seniority, work type, employment type, salary range/currency, location, status
  (active/paused/closed). Writes gated on `companies.verified` (Phase 1 RLS). `PRD.md §9`.
- `app/(tabs)/activity.tsx` (`PRD.md §10`):
  - Seeker = roles I'm interested in + their status.
  - Employer = posted roles + interest counts.
- `app/(tabs)/profile.tsx`: edit seeker profile / company, verification status, settings,
  account (sign-out, delete account). **No seeker photo.**
- `src/api/jobs.ts` extended with employer-owned job management queries/mutations.

**Out of scope:** monetized job limits (Phase 9); sourcing (Phase 10).

**Exit criteria (DoD)**

- [ ] Employer can create/edit/pause/close a real job; it appears in seeker decks when active.
- [ ] Activity shows real interest data for both roles (no fabricated counts).
- [ ] Profile edits persist and re-validate with `zod`.
- [ ] Account deletion removes the user's data (cascade verified).
- [ ] Verification status visible; unverified employers cannot post (verified by attempt).

**Risks/notes:** confirm the `PRD.md §17` open question — do employers auto-accept above a fit
threshold, or always swipe manually in MVP? Default to **manual swipe** unless decided otherwise.

---

## Phase 7 — Ghost mitigation, priority, undo, push (F11–F14) — **Public beta**

**Goal:** the P1 fast-follow set that makes the marketplace healthy and retentive.

**Scope (what to build)**

- **Match expiry timer + response badges (F11):** scheduled job (Supabase cron / Edge Function)
  moves `new → expired` when `expires_at` passes with no chat (`DOCS.md §8`); response-time
  badge computed from real message timing (`PRD.md §6, §16`). Surface "expiring" in Matches.
- **Priority interest quota (F12):** enforce limited daily swipe-up quota server-side; reflect
  remaining quota in the ActionBar (`PRD.md §6`).
- **Undo (F13):** undo last swipe (delete the last `swipes` row + restore card), limited for
  free users (`PRD.md §6, §8`).
- **Push notifications (F14):** `expo-notifications` for new match and new message; token
  registration, server-side send on match/message events, deep links into match/chat.

**Out of scope:** premium quota tiers (Phase 9).

**Exit criteria (DoD)**

- [ ] Matches expire correctly via the scheduled job; expiry reflected live in the UI.
- [ ] Response-time badge derived from real timestamps (no placeholder values).
- [ ] Priority quota enforced server-side; cannot be exceeded by client manipulation.
- [ ] Undo restores the previous card and removes the swipe within the free limit.
- [ ] Push delivered on real devices for match + message, with working deep links.
- [ ] All new states have loading/error/empty handling.

> **Milestone: Public beta.** P0 + P1 complete. Run a limited-audience TestFlight / Google Play
> internal track in the launch vertical+city (`PRD.md §13`).

---

## Phase 8 — Hardening, QA & store release — **Production v1.0**

**Goal:** ship a stable, compliant v1.0 to the App Store and Google Play for the single
narrow launch market (`PRD.md §13` liquidity strategy: one vertical + one city, fill supply first).

**Scope (what to build / do)**

- **Test coverage:** unit tests for all pure logic (fit, salary/seniority scoring); integration
  tests against the dedicated Supabase test project with real seeded rows (`DOCS.md §16`);
  optional E2E (Maestro/Detox) on swipe → match → chat (`DOCS.md §16`).
- **Security pass:** re-audit every RLS policy; confirm no service-role key ships in the app
  (privileged ops in Edge Functions only, `DOCS.md §5`); no secrets in repo; storage bucket
  policies for company logos/resumes.
- **Reliability:** error boundary + crash/error reporting (e.g. Sentry); offline/empty/error
  states reviewed on every screen; query retry/stale config tuned.
- **Performance:** deck at 60fps on low-end devices; list virtualization (FlashList) verified;
  cold-start budget.
- **Accessibility & polish:** reduced-motion respected; visible keyboard/focus states
  (`CLAUDE.md §5`); dynamic type sanity; tap targets.
- **Compliance & store readiness:** privacy policy + data-handling disclosures (App Store
  Privacy / Play Data Safety), account deletion (required by both stores — built in Phase 6),
  age rating, ToS. Store listings, screenshots (no gradients in marketing either if reused),
  app icons, splash.
- **Release engineering:** EAS Build (iOS + Android) + EAS Submit; migrations applied to
  prod Supabase via CLI/CI before release (`DOCS.md §15`); staged rollout; rollback plan.
- **Analytics for the north-star:** instrument confirmed connections/hires, right-swipe→match
  rate, swipes/session, first-message rate, median employer response time (`PRD.md §14`) —
  using real events only.

**Exit criteria (DoD)**

- [ ] `npm run typecheck` + `npm run lint` + `npm run test` green in CI.
- [ ] Integration + (optional) E2E suites pass against the test Supabase project.
- [ ] RLS re-audit signed off; no secrets/service-role key in the app bundle.
- [ ] Crash reporting live; no P0/P1 known crashes.
- [ ] Store privacy/data-safety forms complete; account deletion works.
- [ ] iOS + Android production builds submitted and approved.
- [ ] North-star + liquidity metrics emitting real data in the dashboard.

> **Milestone: Production v1.0 live** in the launch vertical+city.

---

## Phase 9 — Monetization (F15, P2)

**Goal:** add employer revenue without paywalling seekers (`PRD.md §12`). Seekers stay free.

**Scope (high level)**

- Employer **subscription** (monthly/annual): N active jobs + unlimited matches/chat. Enforce
  the active-job cap against real job rows.
- **Boost (F15):** push one job to the top of relevant decks (impulse purchase) — integrates
  with the Phase 3 deck ranking.
- Billing via store IAP / RevenueCat (decision required); receipts validated server-side; no
  secrets in client.
- Optional seeker premium (comfort only): extra priority quota, "who swiped right on this
  role," unlimited undo — never gates core functionality.

**Exit criteria (DoD)**

- [ ] Seeker core remains fully free (verified).
- [ ] Subscription gates job count correctly against real data; boost affects real ranking.
- [ ] Purchases validated server-side; entitlements stored in Supabase with RLS.

**Notes:** corresponds to `PRD.md §13` "Phase 2 — Revenue". Do not start before v1.0 has
liquidity signal.

---

## Phase 10 — Scale (F16 + smarter matching, P2)

**Goal:** expand beyond the first market and improve match quality (`PRD.md §13` "Phase 3").

**Scope (high level)**

- **Candidate sourcing (F16):** employers proactively swipe passive candidates (new deck mode +
  RLS for proactive contact rules).
- **Smarter matching:** evolve beyond the rule-based fit (still deterministic and explainable
  unless a deliberate model decision is approved — keep "never faked").
- **New cities/verticals:** generalize the launch-market assumptions; per-market supply seeding.
- Infra scaling: Postgres indexing/partitioning review, realtime channel scaling, rate limits.

**Exit criteria (DoD)**

- [ ] Sourcing respects RLS and seeker contact-consent rules.
- [ ] Multi-market support without hard-coded single-market assumptions.
- [ ] Matching changes remain real/deterministic or explicitly approved (`CLAUDE.md §6`).

---

## Cross-cutting Definition of Done (applies to every phase)

Inherited from `CLAUDE.md §8`. A phase is not done until **all** hold for the work it shipped:

- [ ] Implements exactly the scoped tasks — nothing wider (`CLAUDE.md §0.6`).
- [ ] `npm run typecheck` passes (no `any`, no `@ts-ignore`, no `as unknown as`).
- [ ] `npm run lint` passes.
- [ ] **No gradients** introduced, anywhere.
- [ ] **No mock/placeholder data**; reads/writes real Supabase data in all environments.
- [ ] **No seeker photos** rendered or stored.
- [ ] Loading, error, and empty states handled for every data UI.
- [ ] Every schema change has a migration **and** regenerated `src/types/database.ts`.
- [ ] DB access only through `src/api/*`; components stay presentational.
- [ ] RLS covers any new table/access path and is tested with multiple users.
- [ ] Verified on a physical iOS and Android device, not only a simulator.

---

## Sequencing rationale (why this order)

- **Backend before UI (Phase 1 first).** The "no mock data, ever" rule (`CLAUDE.md §0.2`) is
  only enforceable if real schema + seed exist before any screen is built. Every UI phase then
  reads real rows from day one.
- **Deck before match, match before chat.** Each core interaction depends on the previous
  data existing: swipes → matches → messages (`DOCS.md §8`).
- **P0 (Phases 2–6) before P1 (Phase 7) before release (Phase 8)** mirrors the PRD priority
  ordering and keeps every phase shippable.
- **Monetization and scale last** — the PRD is explicit that liquidity in one narrow market
  must come before broad launch or revenue (`PRD.md §13`).

---

## Open questions to resolve before/at the relevant phase

From `PRD.md §17` — these block specific phases and should be answered, not assumed:

- **Launch vertical + city** (junior white-collar vs. hourly/blue-collar) — needed for the
  Phase 1 real seed and Phase 8 launch market.
- **Employer verification method** for the launch market — needed for Phase 2 onboarding gate.
- **Auto-accept above a fit threshold vs. always manual swipe in MVP** — needed for Phase 4/6
  (default: manual swipe).
- **Billing provider** (store IAP vs. RevenueCat) — needed for Phase 9.

---

## Audit backlog (from the post-Phase-6 multi-agent review)

A parallel audit of phases 0–6 produced these findings. **Fixed immediately** (verified):
message UPDATE locked to `read_at` only (was: any participant could rewrite another's
message body); swipe mutations now invalidate matches/chats/activity; `salaryScore` no longer
compares across currencies; match auto-navigation dedupe persists across remounts; realtime
subscriptions mount only when `ready`; thread realtime no longer drops a message that arrives
before the first fetch; SwipeDeck guards against double-commit; EmployerActivity gained an error
state; realtime-publication guards check membership.

**Low-severity batch — fixed and verified (`typecheck`/`lint`/`test` green):** the entry
dispatcher error screen now has a "Try again" action that re-runs the auth-status reads;
employers can re-check their verification status from Profile (invalidates `['company']`);
`zodResolver` now surfaces every message for a field, not just the first; seeker/job salary and
experience inputs have upper bounds (int4-safe, fat-finger guard) with unit tests; the
`delete-account` Edge Function is gated to `POST` and its CORS is restricted to an
`ALLOWED_ORIGIN` allowlist.

**Resolved (migrations + API + plain-psql tests under `supabase/tests`, all green):**

- **`salary_visible` server-side enforcement (High).** Employers lost direct SELECT on
  `seeker_profiles`; all employer-facing seeker reads route through the SECURITY DEFINER
  `get_interested_seekers` function, which nulls desired salary unless the seeker shared it
  (`20260620120000_salary_visibility.sql`, `salary_visibility.test.sql`).
- **Employer→seeker match attaches to the wrong job.** `swipes.context_job_id` carries the job
  the employer was viewing; the match trigger matches on it explicitly, beating recency
  (`20260620120100_swipe_context_job.sql`, `match_engine.test.sql`).
- **Chat-list over-fetch.** Replaced with the `chat_overview` view (last message + per-caller
  unread, RLS-scoped) (`20260620120200_chat_overview.sql`, `chat.test.sql`).
- **Thread pagination.** `listThreadPage` + `useInfiniteQuery` page on a tie-safe
  `(created_at, id)` cursor; the chat screen loads earlier messages on demand
  (`20260620120300` not required — client-only).
- **Deck exclude list.** Replaced the client-built `not.in.(…)` with the server-side
  `discoverable_jobs_for_seeker` anti-join; F10 filters apply as PostgREST params
  (`20260620120300_deck_anti_join.sql`, `deck_rls.test.sql`).

**Phase 7 (Public beta) — built:** undo (`20260620120400`, F13), priority quota
(`20260620120500`, F12), match expiry sweep + response-time badge (`20260620120600`, F11),
push-token registry + `notify` Edge Function + client registration/deep-links
(`20260620120700`, F14). `scripts/gen-types.mjs` now emits Views + Functions so RPCs/views are
fully typed end-to-end. Phase 8 partial: root `ErrorBoundary` and `eas.json` added.
