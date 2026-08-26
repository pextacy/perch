-- RLS policy tests (Phase 1 exit criterion #2). Runs against a DB that already has
-- migrations + seed applied. Pure psql — no Docker. Switches identity by setting the
-- request JWT claims that auth.uid() reads, exactly as Supabase does at runtime.
-- Any failed assertion raises and aborts (psql is run with ON_ERROR_STOP=1).

\set ON_ERROR_STOP on

-- ── helpers (run as the superuser/owner) ──────────────────────────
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

-- A fresh match with NO messages, for the seeker-first test (Ece ↔ Backend @ Nimbus).
insert into matches (id, seeker_user_id, job_id, status)
values ('ee000000-0000-0000-0000-000000000000',
        '22222222-2222-2222-2222-222222222222',
        'f2222222-2222-2222-2222-222222222222', 'new');

-- From here on, act as a normal authenticated user; RLS is now in force.
set role authenticated;

-- ── A. Seeker "Deniz" sees only their own rows ───────────────────
select pg_temp.act_as('11111111-1111-1111-1111-111111111111');
select pg_temp.assert((select count(*) from seeker_profiles) = 1, 'deniz should see only own seeker_profile');
select pg_temp.assert((select count(*) from seeker_profiles
  where user_id = '22222222-2222-2222-2222-222222222222') = 0, 'deniz must NOT read another seeker profile');
select pg_temp.assert((select count(*) from jobs) = 3, 'deniz should see 3 active jobs');
select pg_temp.assert((select count(*) from companies) = 2, 'companies are readable by authenticated users');
select pg_temp.assert((select count(*) from matches) = 0, 'deniz is in no match');
select pg_temp.assert((select count(*) from messages) = 0, 'deniz reads no messages (not a participant)');

-- Deniz may insert their OWN swipe...
insert into swipes (actor_user_id, target, target_id, direction)
values ('11111111-1111-1111-1111-111111111111', 'job', 'f2222222-2222-2222-2222-222222222222', 'left');
-- ...but NOT a swipe on someone else's behalf (WITH CHECK actor = auth.uid()).
do $$
begin
  begin
    insert into swipes (actor_user_id, target, target_id, direction)
    values ('33333333-3333-3333-3333-333333333333', 'job', 'f1111111-1111-1111-1111-111111111111', 'right');
    raise exception 'ASSERT FAILED: deniz forged a swipe as another user';
  exception when insufficient_privilege then null; -- expected: RLS WITH CHECK denies
  end;
end $$;

-- ── B. Seeker "Mert" sees their match + thread ───────────────────
select pg_temp.act_as('33333333-3333-3333-3333-333333333333');
select pg_temp.assert((select count(*) from matches) = 1, 'mert sees exactly his match');
select pg_temp.assert((select count(*) from messages) = 2, 'mert sees both messages in his thread');

-- ── C. Employer "Selin" (verified company owner) ─────────────────
select pg_temp.act_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
select pg_temp.assert((select count(*) from matches) = 2, 'selin sees matches for both her jobs');
-- Verified owner may post a job.
insert into jobs (company_id, title, description, skills, seniority, work_type, employment_type, status)
values ('c1111111-1111-1111-1111-111111111111', 'QA Engineer', 'Own test automation.',
        '{playwright,typescript}', 'mid', 'remote', 'full_time', 'active');
-- ...and edit her own job.
update jobs set title = 'Junior Frontend Developer (React)'
  where id = 'f1111111-1111-1111-1111-111111111111';
select pg_temp.assert((select title from jobs where id = 'f1111111-1111-1111-1111-111111111111')
  = 'Junior Frontend Developer (React)', 'owner update should apply');

-- ── D. Employer "Burak" (UNVERIFIED company) is gated ────────────
select pg_temp.act_as('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
select pg_temp.assert((select count(*) from matches) = 0, 'burak owns no matched jobs');
-- Cannot post: company not verified (DOCS §6 gate).
do $$
begin
  begin
    insert into jobs (company_id, title, description, skills, seniority, work_type, employment_type, status)
    values ('c2222222-2222-2222-2222-222222222222', 'Growth Hacker', 'n/a',
            '{marketing}', 'mid', 'remote', 'full_time', 'active');
    raise exception 'ASSERT FAILED: unverified company posted a job';
  exception when insufficient_privilege then null; -- expected: verified-gate denies
  end;
end $$;
-- Cannot edit someone else's job (USING filters the row out → 0 updated).
with u as (
  update jobs set title = 'hijacked'
   where id = 'f1111111-1111-1111-1111-111111111111' returning 1
)
select pg_temp.assert((select count(*) from u) = 0, 'non-owner must not update a job');

-- ── E. Seeker-first message rule (PRD §6) ────────────────────────
-- Employer cannot open the conversation.
select pg_temp.act_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
do $$
begin
  begin
    insert into messages (match_id, sender_user_id, body)
    values ('ee000000-0000-0000-0000-000000000000',
            'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Hi, are you interested?');
    raise exception 'ASSERT FAILED: employer sent the first message';
  exception when check_violation then null; -- expected: seeker-first trigger rejects
  end;
end $$;
-- Seeker sends the first message — allowed.
select pg_temp.act_as('22222222-2222-2222-2222-222222222222');
insert into messages (match_id, sender_user_id, body)
values ('ee000000-0000-0000-0000-000000000000',
        '22222222-2222-2222-2222-222222222222', 'Hi! Yes, very interested.');
-- Now the employer CAN reply (no longer the first message).
select pg_temp.act_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
insert into messages (match_id, sender_user_id, body)
values ('ee000000-0000-0000-0000-000000000000',
        'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Great — when can you chat?');

reset role;
select '✅ ALL RLS TESTS PASSED' as result;
