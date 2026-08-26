-- Phase 7 — Push token registry RLS (F14), migration 20260620120700.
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

-- Deniz registers a token for himself.
select pg_temp.act_as('11111111-1111-1111-1111-111111111111');
insert into push_tokens (user_id, token, platform)
values ('11111111-1111-1111-1111-111111111111', 'ExponentPushToken[deniz]', 'ios');
select pg_temp.assert((select count(*) from push_tokens) = 1, 'owner can read own token');

-- He cannot register a token for someone else (RLS WITH CHECK).
do $$
begin
  begin
    insert into push_tokens (user_id, token, platform)
    values ('22222222-2222-2222-2222-222222222222', 'ExponentPushToken[forged]', 'ios');
    raise exception 'ASSERT FAILED: must not register a token for another user';
  exception when insufficient_privilege then null; -- expected (RLS)
  end;
end $$;

-- Another user cannot see Deniz's token.
select pg_temp.act_as('22222222-2222-2222-2222-222222222222');
select pg_temp.assert((select count(*) from push_tokens) = 0, 'tokens are private to their owner');

reset role;
select '✅ PUSH TOKENS TESTS PASSED' as result;
