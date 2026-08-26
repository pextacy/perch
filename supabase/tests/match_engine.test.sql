-- Phase 4 match-trigger tests. Pure psql, run as the owner (the trigger is
-- SECURITY DEFINER and fires regardless of role). Assertions abort on failure.

\set ON_ERROR_STOP on

create or replace function pg_temp.assert(cond boolean, msg text)
returns void language plpgsql as $$
begin
  if not cond then raise exception 'ASSERT FAILED: %', msg; end if;
end;
$$;

-- 1) Idempotent vs seed: the seeded Mert↔Fullstack match exists exactly once,
--    even though the reciprocal swipes also fired the trigger.
select pg_temp.assert(
  (select count(*) from matches
     where seeker_user_id = '33333333-3333-3333-3333-333333333333'
       and job_id = 'f3333333-3333-3333-3333-333333333333') = 1,
  'seeded match must exist exactly once (trigger did not duplicate)');

-- 2) A 'left' (pass) never creates a match.
insert into swipes (actor_user_id, target, target_id, direction)
values ('22222222-2222-2222-2222-222222222222', 'job', 'f2222222-2222-2222-2222-222222222222', 'left');
insert into swipes (actor_user_id, target, target_id, direction)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'seeker', '22222222-2222-2222-2222-222222222222', 'right');
select pg_temp.assert(
  (select count(*) from matches
     where seeker_user_id = '22222222-2222-2222-2222-222222222222') = 0,
  'a passed (left) job must never produce a match');

-- 3) A reciprocal swipe creates exactly one match with expires_at set.
--    Deniz already right-swiped Frontend@Nimbus; now Selin swipes Deniz.
insert into swipes (actor_user_id, target, target_id, direction)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'seeker', '11111111-1111-1111-1111-111111111111', 'right');
select pg_temp.assert(
  (select count(*) from matches
     where seeker_user_id = '11111111-1111-1111-1111-111111111111'
       and job_id = 'f1111111-1111-1111-1111-111111111111') = 1,
  'reciprocal interest should create exactly one match');
select pg_temp.assert(
  (select expires_at is not null from matches
     where seeker_user_id = '11111111-1111-1111-1111-111111111111'
       and job_id = 'f1111111-1111-1111-1111-111111111111'),
  'expires_at must be set on creation');

-- 4) Duplicate protection: re-inserting the same pair is a no-op.
insert into matches (seeker_user_id, job_id, status)
values ('11111111-1111-1111-1111-111111111111', 'f1111111-1111-1111-1111-111111111111', 'new')
on conflict (seeker_user_id, job_id) do nothing;
select pg_temp.assert(
  (select count(*) from matches
     where seeker_user_id = '11111111-1111-1111-1111-111111111111'
       and job_id = 'f1111111-1111-1111-1111-111111111111') = 1,
  'unique constraint must prevent duplicate matches');

-- 5) context_job_id targets the exact job (migration 20260620120100).
--    A fresh seeker (Dora) likes BOTH Backend (f2222) and then Frontend (f1111) at
--    Nimbus, so Frontend is the most-recent interest. Selin swiping Dora with
--    context = Backend must match Backend, proving context beats recency.
insert into auth.users (id, aud, role, email)
values ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'authenticated', 'authenticated', 'dora@perch.dev');
insert into profiles (id, role) values ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'seeker');
insert into seeker_profiles (user_id, headline, seniority, work_pref)
values ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'Mid Engineer', 'mid', 'remote');
insert into swipes (actor_user_id, target, target_id, direction)
values ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'job', 'f2222222-2222-2222-2222-222222222222', 'right');
insert into swipes (actor_user_id, target, target_id, direction)
values ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'job', 'f1111111-1111-1111-1111-111111111111', 'right');
insert into swipes (actor_user_id, target, target_id, direction, context_job_id)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'seeker',
        'dddddddd-dddd-dddd-dddd-dddddddddddd', 'right',
        'f2222222-2222-2222-2222-222222222222');
select pg_temp.assert(
  (select count(*) from matches
     where seeker_user_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'
       and job_id = 'f2222222-2222-2222-2222-222222222222') = 1,
  'context_job_id must attach the match to the exact job the employer viewed');
select pg_temp.assert(
  (select count(*) from matches
     where seeker_user_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'
       and job_id = 'f1111111-1111-1111-1111-111111111111') = 0,
  'context must beat recency (no match on the more recent non-context job)');

-- 6) A spoofed context job the seeker never liked yields no match.
insert into auth.users (id, aud, role, email)
values ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'authenticated', 'authenticated', 'efe@perch.dev');
insert into profiles (id, role) values ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'seeker');
insert into seeker_profiles (user_id, headline, seniority, work_pref)
values ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'Junior Dev', 'junior', 'remote');
insert into swipes (actor_user_id, target, target_id, direction, context_job_id)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'seeker',
        'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'right',
        'f1111111-1111-1111-1111-111111111111');
select pg_temp.assert(
  (select count(*) from matches
     where seeker_user_id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee') = 0,
  'no match when the seeker never showed interest in the context job');

-- 7) Reverse-order cross-job guard (migration 20260620120800). An employer's
--    seeker-swipe for job A must NOT auto-match a DIFFERENT job B the seeker likes
--    LATER. Order matters: the seeker→job branch (which fires on the later swipe)
--    previously matched on the mere existence of any employer interest, ignoring
--    which job it was for.
insert into auth.users (id, aud, role, email)
values ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'authenticated', 'authenticated', 'can@perch.dev');
insert into profiles (id, role) values ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'seeker');
insert into seeker_profiles (user_id, headline, seniority, work_pref)
values ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Mid Engineer', 'mid', 'remote');
-- Seeker likes Backend (f2222) first; employer then swipes the seeker for Backend.
insert into swipes (actor_user_id, target, target_id, direction)
values ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'job', 'f2222222-2222-2222-2222-222222222222', 'right');
insert into swipes (actor_user_id, target, target_id, direction, context_job_id)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'seeker',
        'cccccccc-cccc-cccc-cccc-cccccccccccc', 'right',
        'f2222222-2222-2222-2222-222222222222');
-- Only NOW the seeker likes Frontend (f1111); the employer never expressed interest in it.
insert into swipes (actor_user_id, target, target_id, direction)
values ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'job', 'f1111111-1111-1111-1111-111111111111', 'right');
select pg_temp.assert(
  (select count(*) from matches
     where seeker_user_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'
       and job_id = 'f2222222-2222-2222-2222-222222222222') = 1,
  'the employer-context match on Backend stands');
select pg_temp.assert(
  (select count(*) from matches
     where seeker_user_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'
       and job_id = 'f1111111-1111-1111-1111-111111111111') = 0,
  'a job the seeker likes later must not match when the employer''s interest was for another job');

select '✅ MATCH ENGINE TESTS PASSED' as result;
