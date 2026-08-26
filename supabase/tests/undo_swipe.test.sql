-- Phase 7 — Undo last swipe (F13), migration 20260620120400. Plain psql.
-- Seed: Deniz(1111) right-swiped Frontend@Nimbus (no match). Mert(3333) priority-
-- swiped Fullstack@Nimbus, which is a seeded match WITH messages.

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

-- 1) Deniz undoes his swipe (no match) → swipe removed, returned, and logged.
select pg_temp.act_as('11111111-1111-1111-1111-111111111111');
select pg_temp.assert(
  (select target_id from undo_last_swipe()) = 'f1111111-1111-1111-1111-111111111111',
  'undo returns the removed swipe');
select pg_temp.assert(
  (select count(*) from swipes
     where actor_user_id = '11111111-1111-1111-1111-111111111111'
       and target_id = 'f1111111-1111-1111-1111-111111111111') = 0,
  'the swipe is gone after undo');
select pg_temp.assert(
  (select count(*) from undo_events where user_id = '11111111-1111-1111-1111-111111111111') = 1,
  'the undo is logged for the daily cap');

-- 2) Undoing into a match that already has messages is refused (Mert's seeded match).
select pg_temp.act_as('33333333-3333-3333-3333-333333333333');
do $$
begin
  begin
    perform undo_last_swipe();
    raise exception 'ASSERT FAILED: undo must be refused when the match has messages';
  exception when check_violation then null; -- expected
  end;
end $$;
select pg_temp.assert(
  (select count(*) from swipes where actor_user_id = '33333333-3333-3333-3333-333333333333') = 1,
  'Mert''s swipe survives a refused undo');

-- 3) Daily cap: with 5 undos already logged today, the next undo is rejected.
-- Prime the cap as the table owner (clients can't write undo_events directly).
reset role;
insert into undo_events (user_id)
select '11111111-1111-1111-1111-111111111111' from generate_series(1, 4); -- now 5 total
insert into swipes (actor_user_id, target, target_id, direction)
values ('11111111-1111-1111-1111-111111111111', 'job', 'f2222222-2222-2222-2222-222222222222', 'right');
set role authenticated;
select pg_temp.act_as('11111111-1111-1111-1111-111111111111');
do $$
begin
  begin
    perform undo_last_swipe();
    raise exception 'ASSERT FAILED: undo must be capped at the free daily limit';
  exception when check_violation then null; -- expected
  end;
end $$;

reset role;
select '✅ UNDO TESTS PASSED' as result;
