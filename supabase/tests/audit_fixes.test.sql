-- Phase 6 audit-fix tests: a participant may mark read, but cannot tamper with a
-- message body. Uses the seeded Mert↔Fullstack thread (match 1111-aaaa-…).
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

-- Mert (seeker participant) may mark incoming messages read.
select pg_temp.act_as('33333333-3333-3333-3333-333333333333');
update messages set read_at = now()
  where match_id = '11111111-aaaa-1111-aaaa-111111111111'
    and sender_user_id <> '33333333-3333-3333-3333-333333333333';
select pg_temp.assert(
  (select count(*) from messages
     where match_id = '11111111-aaaa-1111-aaaa-111111111111'
       and sender_user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
       and read_at is not null) = 1,
  'participant can mark read_at');

-- But Mert CANNOT forge a read receipt on his OWN outgoing message (migration
-- 20260620120800): the policy filters out own messages, so the UPDATE touches no
-- rows and his message stays unread — otherwise a sender could clear his message
-- from the recipient's unread badge.
update messages set read_at = now()
  where match_id = '11111111-aaaa-1111-aaaa-111111111111'
    and sender_user_id = '33333333-3333-3333-3333-333333333333';
select pg_temp.assert(
  (select read_at is null from messages
     where match_id = '11111111-aaaa-1111-aaaa-111111111111'
       and sender_user_id = '33333333-3333-3333-3333-333333333333'),
  'a sender cannot mark their own message read');

-- And Mert CANNOT rewrite the employer's message body.
do $$
begin
  begin
    update messages set body = 'tampered'
      where match_id = '11111111-aaaa-1111-aaaa-111111111111'
        and sender_user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
    raise exception 'ASSERT FAILED: participant rewrote another user''s message body';
  exception when insufficient_privilege then null; -- expected: column-level grant denies
  end;
end $$;

reset role;
select '✅ AUDIT FIX TESTS PASSED' as result;
