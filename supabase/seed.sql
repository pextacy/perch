-- Perch — REAL seed rows for local dev (CLAUDE.md §0.2). These are real rows, not mocks.
-- Launch slice: junior/mid tech roles in İstanbul (currency TRY). Applied by `supabase db reset`.
-- The app never falls back to mock data; this populates the local DB so decks/chat have content.

create extension if not exists pgcrypto;

-- ───────────────────────── auth users ────────────────────────────
-- Dev login: every account uses the password below. Email + password sign-in.
--   password: Password123!
insert into auth.users
  (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
   created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
   confirmation_token, recovery_token, email_change_token_new, email_change)
values
  ('00000000-0000-0000-0000-000000000000', '11111111-1111-1111-1111-111111111111', 'authenticated', 'authenticated', 'deniz@perch.dev',  crypt('Password123!', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222', 'authenticated', 'authenticated', 'ece@perch.dev',    crypt('Password123!', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '33333333-3333-3333-3333-333333333333', 'authenticated', 'authenticated', 'mert@perch.dev',   crypt('Password123!', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'authenticated', 'authenticated', 'selin@nimbus.dev', crypt('Password123!', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'authenticated', 'authenticated', 'burak@karga.dev',  crypt('Password123!', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}', '', '', '', '');

-- ────────────────────────── profiles ─────────────────────────────
insert into profiles (id, role) values
  ('11111111-1111-1111-1111-111111111111', 'seeker'),
  ('22222222-2222-2222-2222-222222222222', 'seeker'),
  ('33333333-3333-3333-3333-333333333333', 'seeker'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'employer'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'employer');

-- ─────────────────────── seeker profiles ─────────────────────────
insert into seeker_profiles
  (user_id, headline, bio, experience_years, skills, seniority,
   desired_salary_min, desired_salary_max, salary_currency, salary_visible, work_pref, location, links, is_open)
values
  ('11111111-1111-1111-1111-111111111111', 'Junior Frontend Developer',
   'React + TypeScript, building accessible UIs.', 1,
   '{react,typescript,css,html}', 'junior', 45000, 65000, 'TRY', true, 'remote', 'İstanbul',
   '[{"label":"GitHub","url":"https://github.com/deniz"}]', true),
  ('22222222-2222-2222-2222-222222222222', 'Junior Backend Developer',
   'Node.js and Postgres; API-focused.', 1,
   '{node,postgresql,typescript}', 'junior', 50000, 70000, 'TRY', false, 'hybrid', 'İstanbul',
   '[]', true),
  ('33333333-3333-3333-3333-333333333333', 'Mid Fullstack Engineer',
   'End-to-end product work across React and Node.', 4,
   '{react,node,typescript,aws}', 'mid', 80000, 110000, 'TRY', true, 'remote', 'İstanbul',
   '[{"label":"Portfolio","url":"https://mert.dev"}]', true);

-- ───────────────────────────── companies ─────────────────────────
insert into companies (id, owner_user_id, name, about, logo_path, verified) values
  ('c1111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   'Nimbus Yazılım', 'Product studio building B2B SaaS.', null, true),
  ('c2222222-2222-2222-2222-222222222222', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
   'Karga Teknoloji', 'Early-stage startup (pending verification).', null, false);

-- ───────────────────────────── jobs ──────────────────────────────
-- Only the verified company (Nimbus) has live jobs — mirrors the RLS verified-gate.
insert into jobs
  (id, company_id, title, description, skills, seniority, work_type, employment_type,
   salary_min, salary_max, salary_currency, location, status)
values
  ('f1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111',
   'Junior Frontend Developer',
   'Build and ship React + TypeScript interfaces for our SaaS dashboard.',
   '{react,typescript,css}', 'junior', 'remote', 'full_time', 45000, 65000, 'TRY', 'İstanbul', 'active'),
  ('f2222222-2222-2222-2222-222222222222', 'c1111111-1111-1111-1111-111111111111',
   'Backend Engineer (Node)',
   'Design and operate Node.js services backed by Postgres.',
   '{node,postgresql,typescript}', 'mid', 'hybrid', 'full_time', 70000, 100000, 'TRY', 'İstanbul', 'active'),
  ('f3333333-3333-3333-3333-333333333333', 'c1111111-1111-1111-1111-111111111111',
   'Fullstack Developer',
   'Own features end-to-end across React, Node, and AWS.',
   '{react,node,typescript,aws}', 'mid', 'remote', 'full_time', 85000, 120000, 'TRY', 'İstanbul', 'active');

-- ───────────────────────────── matches ───────────────────────────
-- A mutual interest (Mert ↔ Fullstack at Nimbus), seeded with a FIXED id so the
-- chat thread below can reference it. Inserted BEFORE the swipes so the Phase 4
-- match trigger (which fires on the reciprocal swipes and uses ON CONFLICT DO
-- NOTHING) keeps this exact row instead of creating a duplicate.
insert into matches (id, seeker_user_id, job_id, status, expires_at) values
  ('11111111-aaaa-1111-aaaa-111111111111', '33333333-3333-3333-3333-333333333333',
   'f3333333-3333-3333-3333-333333333333', 'chatting', now() + interval '7 days')
on conflict (seeker_user_id, job_id) do nothing;

-- ───────────────────────────── swipes ────────────────────────────
-- Seekers express interest in jobs; the employer expresses interest in a candidate.
-- (Mert↔Fullstack is a mutual match; Deniz's interest has no employer reply yet.)
insert into swipes (actor_user_id, target, target_id, direction) values
  ('11111111-1111-1111-1111-111111111111', 'job', 'f1111111-1111-1111-1111-111111111111', 'right'),
  ('33333333-3333-3333-3333-333333333333', 'job', 'f3333333-3333-3333-3333-333333333333', 'up'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'seeker', '33333333-3333-3333-3333-333333333333', 'right');

-- ───────────────────────────── messages ──────────────────────────
-- Seeker sends the FIRST message (enforced by trg_seeker_first_message), then the employer replies.
insert into messages (match_id, sender_user_id, body, created_at) values
  ('11111111-aaaa-1111-aaaa-111111111111', '33333333-3333-3333-3333-333333333333',
   'Hi! Excited about the Fullstack role — keen to learn more about the team.', now() - interval '2 hours'),
  ('11111111-aaaa-1111-aaaa-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   'Thanks Mert! Your profile looks great. Are you free for a quick call this week?', now() - interval '1 hour');
