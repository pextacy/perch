-- Phase 3 RLS tests: the employer deck visibility policies. Pure psql, no Docker.
-- Seed facts: Deniz(1111) right-swiped Frontend@Nimbus; Mert(3333) priority-swiped
-- Fullstack@Nimbus; both Nimbus jobs are owned by Selin(aaaa). Ece(2222) swiped nothing.
-- Burak(bbbb) owns Karga, which has no swiped jobs.

\set ON_ERROR_STOP on

create or replace function pg_temp.assert(cond boolean, msg text)
returns void language plpgsql as $$
begin
  if not cond then raise exception 'ASSERT FAILED: %', msg; end if;
end;
$$;

create or replace function pg_temp.act_as(uid uuid)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated')::text, false);
end;
$$;

set role authenticated;

-- ── Selin (owns the jobs Deniz & Mert swiped) ────────────────────
-- Employers no longer read seeker_profiles directly (salary-leak fix,
-- migration 20260620120000) — all seeker reads go through get_interested_seekers.
select pg_temp.act_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
select pg_temp.assert(
  (select count(*) from get_interested_seekers(array[
     '11111111-1111-1111-1111-111111111111',
     '33333333-3333-3333-3333-333333333333']::uuid[])) = 2,
  'employer should read profiles of seekers interested in her jobs (via RPC)');
select pg_temp.assert(
  (select count(*) from seeker_profiles
     where user_id in ('11111111-1111-1111-1111-111111111111',
                       '33333333-3333-3333-3333-333333333333')) = 0,
  'employer must NOT read seeker_profiles rows directly (no salary leak)');
select pg_temp.assert(
  (select count(*) from get_interested_seekers(
     array['22222222-2222-2222-2222-222222222222']::uuid[])) = 0,
  'employer must NOT read an uninterested seeker (Ece)');
select pg_temp.assert(
  (select count(*) from swipes
     where target = 'job' and direction in ('right', 'up')) >= 2,
  'employer should read interest swipes on her jobs');

-- ── Burak (owns Karga; no one swiped his jobs) ───────────────────
select pg_temp.act_as('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
select pg_temp.assert(
  (select count(*) from get_interested_seekers(
     array['33333333-3333-3333-3333-333333333333']::uuid[])) = 0,
  'unrelated employer must NOT read that seeker');

-- ── Deniz (seeker) still only sees their own profile ─────────────
select pg_temp.act_as('11111111-1111-1111-1111-111111111111');
select pg_temp.assert((select count(*) from seeker_profiles) = 1,
  'seeker visibility unchanged: own row only');

-- Deck anti-join (migration 20260620120300): Deniz already swiped Frontend@Nimbus
-- (f1111), so the discoverable deck excludes it and returns the other two active jobs.
select pg_temp.assert(
  (select count(*) from discoverable_jobs_for_seeker()) = 2,
  'deck excludes already-swiped jobs server-side');
select pg_temp.assert(
  (select count(*) from discoverable_jobs_for_seeker()
     where id = 'f1111111-1111-1111-1111-111111111111') = 0,
  'the swiped job never reappears in the deck');

reset role;
select '✅ DECK RLS TESTS PASSED' as result;
