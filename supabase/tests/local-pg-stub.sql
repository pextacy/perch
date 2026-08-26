-- Docker-free validation harness: a minimal stand-in for the pieces Supabase
-- provides at runtime (the `auth` schema, auth.uid(), and the anon/authenticated/
-- service_role roles), so the real migrations + RLS can be applied and tested
-- against a plain local Postgres. NOT a migration and NOT shipped — test-only.

create extension if not exists pgcrypto;

-- Supabase-provided roles.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;

create schema if not exists auth;

-- A subset of Supabase's auth.users, with the columns the seed writes.
create table if not exists auth.users (
  instance_id uuid,
  id uuid primary key,
  aud text,
  role text,
  email text unique,
  encrypted_password text,
  email_confirmed_at timestamptz,
  created_at timestamptz,
  updated_at timestamptz,
  raw_app_meta_data jsonb,
  raw_user_meta_data jsonb,
  confirmation_token text,
  recovery_token text,
  email_change_token_new text,
  email_change text
);

-- Mirrors Supabase's auth.uid(): the current request's JWT `sub` claim.
create or replace function auth.uid()
returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid;
$$;

grant usage on schema auth to anon, authenticated, service_role;
