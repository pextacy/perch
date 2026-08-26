-- Phase 7 — Priority interest quota (F12), migration 20260620120500.
-- The daily 'up' (priority) cap is 3; the 4th is rejected server-side and the
-- remaining count tracks usage. Ece(2222) has no seeded job swipes.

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
select pg_temp.act_as('22222222-2222-2222-2222-222222222222');

select pg_temp.assert(priority_quota_remaining() = 3, 'fresh quota is the full daily cap');

insert into swipes (actor_user_id, target, target_id, direction)
values ('22222222-2222-2222-2222-222222222222', 'job', 'f1111111-1111-1111-1111-111111111111', 'up'),
       ('22222222-2222-2222-2222-222222222222', 'job', 'f2222222-2222-2222-2222-222222222222', 'up'),
       ('22222222-2222-2222-2222-222222222222', 'job', 'f3333333-3333-3333-3333-333333333333', 'up');

select pg_temp.assert(priority_quota_remaining() = 0, 'quota is exhausted after 3 priority swipes');

-- The 4th priority swipe is rejected by the trigger.
do $$
begin
  begin
    insert into swipes (actor_user_id, target, target_id, direction)
    values ('22222222-2222-2222-2222-222222222222', 'job',
            '99999999-9999-9999-9999-999999999999', 'up');
    raise exception 'ASSERT FAILED: 4th priority swipe should be rejected';
  exception when check_violation then null; -- expected
  end;
end $$;

select pg_temp.assert(
  (select count(*) from swipes
     where actor_user_id = '22222222-2222-2222-2222-222222222222' and direction = 'up') = 3,
  'the over-quota priority swipe was not recorded');

-- A normal 'right' swipe is unaffected by the priority cap.
insert into swipes (actor_user_id, target, target_id, direction)
values ('22222222-2222-2222-2222-222222222222', 'job',
        '99999999-9999-9999-9999-999999999999', 'right');

reset role;
select '✅ PRIORITY QUOTA TESTS PASSED' as result;
