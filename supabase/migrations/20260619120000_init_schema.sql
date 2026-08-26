-- Perch — initial schema (DOCS.md §6). Source of truth for the data model.
-- Solid rule: there is NO photo column on seeker_profiles (PRD §6, CLAUDE §0.5).

-- ───────────────────────────── enums ─────────────────────────────
create type user_role as enum ('seeker', 'employer');
create type work_type as enum ('remote', 'hybrid', 'onsite');
create type employment_type as enum ('full_time', 'part_time', 'contract', 'hourly');
create type seniority as enum ('intern', 'junior', 'mid', 'senior', 'lead');
create type swipe_dir as enum ('left', 'right', 'up'); -- pass / interested / priority
create type swipe_target as enum ('job', 'seeker');
create type job_status as enum ('active', 'paused', 'closed');
create type match_status as enum ('new', 'chatting', 'expired', 'closed');

-- ──────────────────────────── tables ─────────────────────────────

-- profiles (1:1 with auth.users)
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role user_role not null,
  created_at timestamptz not null default now()
);

create table seeker_profiles (
  user_id uuid primary key references profiles (id) on delete cascade,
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
  is_open boolean not null default true, -- "open to work"
  updated_at timestamptz not null default now()
  -- NOTE: no photo column. Seeker cards never show a photo (PRD §6, CLAUDE §0.5).
);

create table companies (
  id uuid primary key default gen_random_uuid (),
  owner_user_id uuid not null references profiles (id) on delete cascade,
  name text not null,
  about text,
  logo_path text, -- company logo only (Storage)
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

create table jobs (
  id uuid primary key default gen_random_uuid (),
  company_id uuid not null references companies (id) on delete cascade,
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
  id uuid primary key default gen_random_uuid (),
  actor_user_id uuid not null references profiles (id) on delete cascade,
  target swipe_target not null,
  target_id uuid not null, -- job.id or seeker user_id
  direction swipe_dir not null,
  created_at timestamptz not null default now(),
  unique (actor_user_id, target, target_id)
);

create table matches (
  id uuid primary key default gen_random_uuid (),
  seeker_user_id uuid not null references profiles (id) on delete cascade,
  job_id uuid not null references jobs (id) on delete cascade,
  status match_status not null default 'new',
  expires_at timestamptz, -- ghost mitigation (set by the match trigger in Phase 4)
  created_at timestamptz not null default now(),
  unique (seeker_user_id, job_id)
);

create table messages (
  id uuid primary key default gen_random_uuid (),
  match_id uuid not null references matches (id) on delete cascade,
  sender_user_id uuid not null references profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

-- ──────────────────────────── indexes ────────────────────────────
-- Seeker deck: active jobs, newest first.
create index jobs_status_created_idx on jobs (status, created_at desc);
create index jobs_company_id_idx on jobs (company_id);
-- Reciprocal-swipe lookups for the match engine (Phase 4).
create index swipes_actor_idx on swipes (actor_user_id);
create index swipes_target_idx on swipes (target, target_id);
-- Match lists per side.
create index matches_seeker_idx on matches (seeker_user_id);
create index matches_job_idx on matches (job_id);
-- Chat thread ordering.
create index messages_match_created_idx on messages (match_id, created_at);
