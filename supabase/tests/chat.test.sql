-- Phase 5 chat tests: status transition + seeker-first enforcement. Pure psql.
\set ON_ERROR_STOP on

create or replace function pg_temp.assert(cond boolean, msg text)
returns void language plpgsql as $$
begin
  if not cond then raise exception 'ASSERT FAILED: %', msg; end if;
end;
$$;

-- A fresh 'new' match (Deniz ↔ Frontend@Nimbus).
insert into matches (id, seeker_user_id, job_id, status)
values ('dddd0000-0000-0000-0000-000000000000',
        '11111111-1111-1111-1111-111111111111',
        'f1111111-1111-1111-1111-111111111111', 'new');
select pg_temp.assert(
  (select status from matches where id = 'dddd0000-0000-0000-0000-000000000000') = 'new',
  'match starts as new');

-- Seeker sends the first message → status becomes chatting.
insert into messages (match_id, sender_user_id, body)
values ('dddd0000-0000-0000-0000-000000000000',
        '11111111-1111-1111-1111-111111111111', 'Hi there!');
select pg_temp.assert(
  (select status from matches where id = 'dddd0000-0000-0000-0000-000000000000') = 'chatting',
  'first message moves status new → chatting');

-- Another fresh match (Ece ↔ Backend@Nimbus) — employer cannot open it.
insert into matches (id, seeker_user_id, job_id, status)
values ('eeee0000-0000-0000-0000-000000000000',
        '22222222-2222-2222-2222-222222222222',
        'f2222222-2222-2222-2222-222222222222', 'new');
do $$
begin
  begin
    insert into messages (match_id, sender_user_id, body)
    values ('eeee0000-0000-0000-0000-000000000000',
            'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Are you there?');
    raise exception 'ASSERT FAILED: employer sent the first message';
  exception when check_violation then null; -- expected (seeker-first trigger)
  end;
end $$;
select pg_temp.assert(
  (select status from matches where id = 'eeee0000-0000-0000-0000-000000000000') = 'new',
  'rejected employer-first leaves status as new');

-- Seeker opens it → chatting.
insert into messages (match_id, sender_user_id, body)
values ('eeee0000-0000-0000-0000-000000000000',
        '22222222-2222-2222-2222-222222222222', 'Hello!');
select pg_temp.assert(
  (select status from matches where id = 'eeee0000-0000-0000-0000-000000000000') = 'chatting',
  'seeker-first message moves status to chatting');

-- chat_overview aggregate (migration 20260620120200): the seeded Mert↔Fullstack
-- thread has the seeker's opener + the employer's reply. As Mert (seeker), the
-- employer's reply is unread (1) and is the last message preview.
create or replace function pg_temp.act_as(uid uuid)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated')::text, false);
end;
$$;
set role authenticated;
select pg_temp.act_as('33333333-3333-3333-3333-333333333333');
select pg_temp.assert(
  (select unread_count from chat_overview
     where match_id = '11111111-aaaa-1111-aaaa-111111111111') = 1,
  'chat_overview unread counts the employer reply for the seeker');
select pg_temp.assert(
  (select last_body from chat_overview
     where match_id = '11111111-aaaa-1111-aaaa-111111111111')
    like 'Thanks Mert%',
  'chat_overview surfaces the latest message as the preview');
select pg_temp.assert(
  (select count(*) from chat_overview) =
  (select count(*) from matches where seeker_user_id = '33333333-3333-3333-3333-333333333333'),
  'chat_overview is RLS-scoped to the caller''s matches');
reset role;

select '✅ CHAT TESTS PASSED' as result;
