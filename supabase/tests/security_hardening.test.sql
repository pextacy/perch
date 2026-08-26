-- Security-hardening tests (migration 20260620120900). Pure psql, no Docker.
-- Asserts the authorization fixes: employers cannot self-verify, and employers
-- cannot see the identities of seekers who passed (left-swiped) their jobs.
\set ON_ERROR_STOP on

create or replace function pg_temp.assert(cond boolean, msg text)
returns void language plpgsql as $$
begin
  if not cond then raise exception 'ASSERT FAILED: %', msg; end if;
end;
$$;
create or replace function pg_temp.act(uid uuid)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated')::text, false);
end;
$$;

set role authenticated;

-- 1) An employer CANNOT self-grant companies.verified = true via UPDATE
--    (the column-level grant excludes `verified`).
select pg_temp.act('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
do $$
begin
  begin
    update companies set verified = true
      where owner_user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
    raise exception 'ASSERT FAILED: employer updated verified (column grant not enforced)';
  exception when insufficient_privilege then null; -- expected
  end;
end $$;

-- 2) An employer CANNOT insert a new company pre-verified.
do $$
begin
  begin
    insert into companies (owner_user_id, name, verified)
      values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Self Verified Co', true);
    raise exception 'ASSERT FAILED: employer inserted a verified company';
  exception when insufficient_privilege then null; -- expected
  end;
end $$;

-- 3) Editing an allowed column (name) still works.
update companies set name = 'Renamed Co'
  where owner_user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select pg_temp.assert(
  (select name = 'Renamed Co' from companies
     where owner_user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  'owner can still edit allowed columns');

-- 4) Employers cannot see the identity of seekers who PASSED their job.
--    Seeker 1111 left-swipes employerA (aaaa)'s job f2222; aaaa must not see it.
select pg_temp.act('11111111-1111-1111-1111-111111111111');
insert into swipes (actor_user_id, target, target_id, direction)
  values ('11111111-1111-1111-1111-111111111111', 'job',
          'f2222222-2222-2222-2222-222222222222', 'left')
  on conflict do nothing;
select pg_temp.act('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
select pg_temp.assert(
  (select count(*) from swipes
     where target = 'job'
       and target_id = 'f2222222-2222-2222-2222-222222222222'
       and direction = 'left') = 0,
  'employer must not see seekers who passed their job');

-- 5) But the employer DOES still see interest (right/up) swipes on their job.
select pg_temp.act('33333333-3333-3333-3333-333333333333');
insert into swipes (actor_user_id, target, target_id, direction)
  values ('33333333-3333-3333-3333-333333333333', 'job',
          'f2222222-2222-2222-2222-222222222222', 'right')
  on conflict do nothing;
select pg_temp.act('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
select pg_temp.assert(
  (select count(*) from swipes
     where target = 'job'
       and target_id = 'f2222222-2222-2222-2222-222222222222'
       and direction in ('right', 'up')) >= 1,
  'employer still sees interested seekers on their job');

reset role;
select '✅ SECURITY HARDENING TESTS PASSED' as result;
