-- Audit fix (High): server-side salary visibility (migration 20260620120000).
-- get_interested_seekers must null desired salary when salary_visible = false, keep
-- it when true, and never expose seeker_profiles rows directly to employers.
-- Seed: Selin(aaaa) owns Nimbus jobs swiped by Deniz(1111, visible) & Mert(3333, visible).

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

-- Make Deniz hide salary; Mert keeps it visible.
update seeker_profiles set salary_visible = false
  where user_id = '11111111-1111-1111-1111-111111111111';

set role authenticated;
select pg_temp.act_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');

-- Hidden seeker: salary columns come back NULL even though the row exists.
select pg_temp.assert(
  (select desired_salary_min is null and desired_salary_max is null
     from get_interested_seekers(array['11111111-1111-1111-1111-111111111111']::uuid[])) ,
  'hidden salary must be nulled for the employer');

-- Visible seeker: salary is preserved.
select pg_temp.assert(
  (select desired_salary_min = 80000 and desired_salary_max = 110000
     from get_interested_seekers(array['33333333-3333-3333-3333-333333333333']::uuid[])),
  'visible salary must be preserved');

-- The raw column is genuinely unreachable: even the function path cannot leak the
-- hidden value, and direct table reads are denied entirely.
select pg_temp.assert(
  (select count(*) from seeker_profiles
     where user_id = '11111111-1111-1111-1111-111111111111') = 0,
  'employer cannot SELECT the raw seeker row');

reset role;
select '✅ SALARY VISIBILITY TESTS PASSED' as result;
