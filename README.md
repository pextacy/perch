# Perch

A swipe-based, two-sided job marketplace. Mobile only (Expo / React Native + TypeScript).
**Find your perch.**

- Product scope: [`docs/prd.md`](docs/prd.md)
- Architecture & schema: [`docs/docs.md`](docs/docs.md)
- Agent / contributor rules: [`docs/claude.md`](docs/claude.md)
- Build plan (phases): [`docs/phases.md`](docs/phases.md)

## Status

**Phases 0–7 built; Phase 8 in progress.** Foundation, backend (schema + RLS + fit), auth,
swipe deck, match engine, and realtime chat are in place, plus the Phase 7 fast-follow set:
undo (F13), priority-interest quota (F12), match-expiry sweep + response-time badge (F11), and
push notifications (F14). The post-Phase-6 audit backlog is fully resolved (salary-visibility
enforcement, per-job employer→seeker matches, server-side chat aggregate, tie-safe thread
pagination, server-side deck anti-join) — see `docs/phases.md`. Phase 8 so far: a root error
boundary and `eas.json`. Crash reporting, store compliance, and analytics remain.

## Getting started

```bash
npm install
cp .env.example .env          # fill in EXPO_PUBLIC_SUPABASE_* (Supabase project values)
npx expo start
```

## Scripts

```bash
npm run typecheck     # tsc --noEmit (strict)
npm run lint          # eslint (incl. golden-rule enforcement)
npm run format        # prettier --write
npm test              # jest
```

A change is not done until `typecheck`, `lint`, and `test` all pass (CLAUDE.md §8).

## Golden rules (non-negotiable — see docs/claude.md §0)

1. No gradients, anywhere — solid colors only.
2. No mock data, ever — real Supabase data in every environment.
3. TypeScript strict — no `any`, no `@ts-ignore`.
4. No secrets in the repo — env vars only.
5. No seeker photos.
6. Don't widen scope.
