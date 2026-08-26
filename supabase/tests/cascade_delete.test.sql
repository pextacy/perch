-- Phase 6: account deletion removes all of a user's data via ON DELETE CASCADE.
-- Deleting auth.users cascades profiles → companies/jobs/swipes/matches/messages.
\set ON_ERROR_STOP on

create or replace function pg_temp.assert(cond boolean, msg text)
returns void language plpgsql as $$
begin
  if not cond then raise exception 'ASSERT FAILED: %', msg; end if;
end;
$$;

-- Delete employer Selin (owns Nimbus + all its jobs, and the seeded match/thread).
delete from auth.users where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

select pg_temp.assert(
  (select count(*) from profiles where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') = 0,
  'profile removed');
select pg_temp.assert(
  (select count(*) from companies where owner_user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') = 0,
  'company removed');
select pg_temp.assert(
  (select count(*) from jobs where company_id = 'c1111111-1111-1111-1111-111111111111') = 0,
  'company jobs removed');
select pg_temp.assert((select count(*) from matches) = 0, 'matches on her jobs cascaded');
select pg_temp.assert((select count(*) from messages) = 0, 'messages in those matches cascaded');

-- Delete seeker Mert too — his profile + remaining data cascade.
delete from auth.users where id = '33333333-3333-3333-3333-333333333333';
select pg_temp.assert(
  (select count(*) from seeker_profiles where user_id = '33333333-3333-3333-3333-333333333333') = 0,
  'seeker profile removed');
select pg_temp.assert(
  (select count(*) from swipes where actor_user_id = '33333333-3333-3333-3333-333333333333') = 0,
  'seeker swipes removed');

select '✅ CASCADE DELETE TESTS PASSED' as result;
