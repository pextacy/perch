-- Phase 7 — Match expiry + response-time badge (F11), migration 20260620120600.
\set ON_ERROR_STOP on

create or replace function pg_temp.assert(cond boolean, msg text)
returns void language plpgsql as $$
begin
  if not cond then raise exception 'ASSERT FAILED: %', msg; end if;
end;
$$;

-- 1) expire_stale_matches: a 'new' match past expires_at is expired; a 'chatting'
--    one (the seeded Mert↔Fullstack thread) is left alone.
insert into matches (id, seeker_user_id, job_id, status, expires_at)
values ('ffff0000-0000-0000-0000-000000000000',
        '11111111-1111-1111-1111-111111111111',
        'f1111111-1111-1111-1111-111111111111', 'new', now() - interval '1 hour');

select pg_temp.assert(public.expire_stale_matches() >= 1, 'sweep expires at least the stale match');
select pg_temp.assert(
  (select status from matches where id = 'ffff0000-0000-0000-0000-000000000000') = 'expired',
  'a stale new match becomes expired');
select pg_temp.assert(
  (select status from matches where id = '11111111-aaaa-1111-aaaa-111111111111') = 'chatting',
  'an active conversation is never expired');

-- 2) company_response_stats: the seeded thread has the seeker opener at -2h and the
--    employer reply at -1h → ~60 minutes median for Nimbus (company c1111).
select pg_temp.assert(
  (select sample_size from company_response_stats
     where company_id = 'c1111111-1111-1111-1111-111111111111') = 1,
  'response stats count the answered thread');
select pg_temp.assert(
  (select round(median_minutes) from company_response_stats
     where company_id = 'c1111111-1111-1111-1111-111111111111') between 55 and 65,
  'median reply time is ~60 minutes for the seeded thread');

select '✅ MATCH EXPIRY TESTS PASSED' as result;
