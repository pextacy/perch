-- Perch — Row Level Security (DOCS.md §6). RLS is the real security boundary.
-- Every table is locked down; access is granted only through the policies below.

-- ─────────────────────── ownership helpers ───────────────────────
-- SECURITY DEFINER so policies can check ownership without recursive RLS.

create or replace function public.is_company_owner(_company_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from companies c
    where c.id = _company_id and c.owner_user_id = auth.uid()
  );
$$;

create or replace function public.is_verified_company_owner(_company_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from companies c
    where c.id = _company_id and c.owner_user_id = auth.uid() and c.verified
  );
$$;

create or replace function public.owns_job(_job_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from jobs j
    join companies c on c.id = j.company_id
    where j.id = _job_id and c.owner_user_id = auth.uid()
  );
$$;

create or replace function public.is_match_participant(_match_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from matches m
    join jobs j on j.id = m.job_id
    join companies c on c.id = j.company_id
    where m.id = _match_id
      and (m.seeker_user_id = auth.uid() or c.owner_user_id = auth.uid())
  );
$$;

-- ───────────────────────── enable RLS ────────────────────────────
alter table profiles enable row level security;
alter table seeker_profiles enable row level security;
alter table companies enable row level security;
alter table jobs enable row level security;
alter table swipes enable row level security;
alter table matches enable row level security;
alter table messages enable row level security;

-- ───────────────────────────── grants ────────────────────────────
-- RLS only matters once base privileges exist. matches/messages inserts are
-- intentionally NOT granted directly where they must flow through triggers.
grant usage on schema public to authenticated;
grant select, insert, update on profiles to authenticated;
grant select, insert, update, delete on seeker_profiles to authenticated;
grant select, insert, update, delete on companies to authenticated;
grant select, insert, update, delete on jobs to authenticated;
grant select, insert on swipes to authenticated;
grant select on matches to authenticated;
grant select, insert, update on messages to authenticated;

-- ──────────────────────────── profiles ───────────────────────────
create policy profiles_select_own on profiles
  for select to authenticated using (id = auth.uid());
create policy profiles_insert_own on profiles
  for insert to authenticated with check (id = auth.uid());
create policy profiles_update_own on profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- ─────────────────────────── seeker_profiles ─────────────────────
create policy seeker_select_own on seeker_profiles
  for select to authenticated using (user_id = auth.uid());
create policy seeker_insert_own on seeker_profiles
  for insert to authenticated with check (user_id = auth.uid());
create policy seeker_update_own on seeker_profiles
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy seeker_delete_own on seeker_profiles
  for delete to authenticated using (user_id = auth.uid());

-- ──────────────────────────── companies ──────────────────────────
-- Companies are readable by any authenticated user (job cards show the company);
-- only the owner may create/edit/delete.
create policy companies_select_all on companies
  for select to authenticated using (true);
create policy companies_insert_owner on companies
  for insert to authenticated with check (owner_user_id = auth.uid());
create policy companies_update_owner on companies
  for update to authenticated using (owner_user_id = auth.uid()) with check (owner_user_id = auth.uid());
create policy companies_delete_owner on companies
  for delete to authenticated using (owner_user_id = auth.uid());

-- ────────────────────────────── jobs ─────────────────────────────
-- Seekers browse ACTIVE jobs; owners see all of their own jobs.
-- Writes require ownership AND a verified company (DOCS §6).
create policy jobs_select_visible on jobs
  for select to authenticated using (status = 'active' or is_company_owner(company_id));
create policy jobs_insert_verified_owner on jobs
  for insert to authenticated with check (is_verified_company_owner(company_id));
create policy jobs_update_verified_owner on jobs
  for update to authenticated
  using (is_company_owner(company_id))
  with check (is_verified_company_owner(company_id));
create policy jobs_delete_owner on jobs
  for delete to authenticated using (is_company_owner(company_id));

-- ────────────────────────────── swipes ───────────────────────────
create policy swipes_select_own on swipes
  for select to authenticated using (actor_user_id = auth.uid());
create policy swipes_insert_own on swipes
  for insert to authenticated with check (actor_user_id = auth.uid());

-- ────────────────────────────── matches ──────────────────────────
-- Readable by the seeker or the job's company owner. Inserts/updates flow
-- through the match trigger (Phase 4) / status trigger (Phase 5), not direct DML.
create policy matches_select_participant on matches
  for select to authenticated using (seeker_user_id = auth.uid() or owns_job(job_id));

-- ────────────────────────────── messages ─────────────────────────
create policy messages_select_participant on messages
  for select to authenticated using (is_match_participant(match_id));
create policy messages_insert_participant on messages
  for insert to authenticated
  with check (sender_user_id = auth.uid() and is_match_participant(match_id));
-- read receipts: participants may update read_at on a thread they belong to.
create policy messages_update_participant on messages
  for update to authenticated using (is_match_participant(match_id));

-- ───────────────── seeker-first message enforcement ──────────────
-- The FIRST message in a match must be sent by the seeker (PRD §6, Bumble-style).
-- Enforced at the DB so it cannot be bypassed by the client.
create or replace function public.enforce_seeker_first_message()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  _seeker uuid;
  _existing int;
begin
  select seeker_user_id into _seeker from matches where id = new.match_id;
  select count(*) into _existing from messages where match_id = new.match_id;
  if _existing = 0 and new.sender_user_id is distinct from _seeker then
    raise exception 'First message in a match must be sent by the seeker (PRD §6)'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger trg_seeker_first_message
  before insert on messages
  for each row execute function public.enforce_seeker_first_message();
