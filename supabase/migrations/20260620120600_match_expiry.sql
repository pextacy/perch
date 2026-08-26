-- Phase 7 — Match expiry timer + response-time badge (F11).
--
-- (1) Expiry: a 'new' match that reaches expires_at without anyone starting the chat
--     is ghosted — move it new → expired. A scheduled job runs the sweep (pg_cron when
--     available; otherwise the function can be invoked by an Edge Function / external
--     scheduler). 'chatting' matches are never expired.
-- (2) Response badge: company_response_stats exposes a company's MEDIAN minutes from
--     the seeker's first message to the employer's first reply (PRD §6, §14) — an
--     anti-ghosting signal surfaced to seekers. Only aggregates are exposed (no message
--     content/timing of any individual thread), so it is a SECURITY DEFINER view.

create or replace function public.expire_stale_matches()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  _n integer;
begin
  update matches
    set status = 'expired'
    where status = 'new'
      and expires_at is not null
      and expires_at < now();
  get diagnostics _n = row_count;
  return _n;
end;
$$;

-- Schedule the sweep every 15 minutes when pg_cron is installed (Supabase prod).
-- No-op on a plain local Postgres.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('expire-stale-matches', '*/15 * * * *',
      'select public.expire_stale_matches()');
  end if;
exception when others then
  -- never block the migration on scheduler wiring
  null;
end $$;

create view public.company_response_stats
as
with first_seeker_msg as (
  select m.id as match_id, j.company_id, min(msg.created_at) as ts
  from matches m
  join jobs j on j.id = m.job_id
  join messages msg on msg.match_id = m.id and msg.sender_user_id = m.seeker_user_id
  group by m.id, j.company_id
),
first_employer_reply as (
  select m.id as match_id, min(msg.created_at) as ts
  from matches m
  join jobs j on j.id = m.job_id
  join companies c on c.id = j.company_id
  join messages msg on msg.match_id = m.id and msg.sender_user_id = c.owner_user_id
  group by m.id
),
per_match as (
  select fsm.company_id,
         extract(epoch from (fer.ts - fsm.ts)) / 60.0 as minutes
  from first_seeker_msg fsm
  join first_employer_reply fer on fer.match_id = fsm.match_id
  where fer.ts >= fsm.ts
)
select company_id,
       percentile_cont(0.5) within group (order by minutes) as median_minutes,
       count(*)::int as sample_size
from per_match
group by company_id;

grant select on public.company_response_stats to authenticated;
