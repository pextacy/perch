-- Audit fix (Med) — deck exclude list built on the client.
--
-- getActiveJobsForSeeker sent every already-swiped job id as a `not.in.(…)` string;
-- at scale that blows past URL-length limits. This function does the anti-join on the
-- server: active jobs the caller hasn't swiped. F10 filters are applied by the client
-- as PostgREST params on top of the set, so no id list ever travels in the URL.
-- security_invoker = true so jobs/swipes RLS applies and auth.uid() is the caller.

create or replace function public.discoverable_jobs_for_seeker()
returns setof jobs
language sql
stable
security invoker
set search_path = public
as $$
  select j.*
  from jobs j
  where j.status = 'active'
    and not exists (
      select 1
      from swipes s
      where s.actor_user_id = auth.uid()
        and s.target = 'job'
        and s.target_id = j.id
    );
$$;

revoke all on function public.discoverable_jobs_for_seeker() from public;
grant execute on function public.discoverable_jobs_for_seeker() to authenticated;
