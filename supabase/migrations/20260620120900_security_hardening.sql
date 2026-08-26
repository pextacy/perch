-- Security hardening — four authorization fixes found in audit.

-- ───────────────────────────────────────────────────────────────────
-- (1) HIGH — an employer could self-grant companies.verified = true.
--
-- `grant insert, update on companies` was column-unrestricted and the write
-- policies only checked owner_user_id = auth.uid(), so any owner could set
-- verified = true on insert or update — forging the platform trust badge and
-- bypassing the verified-company gate on posting jobs. Restrict writes to the
-- safe columns; `verified` becomes settable only by privileged roles
-- (service_role / admin), never by the authenticated client.
revoke insert, update on companies from authenticated;
grant insert (owner_user_id, name, about, logo_path) on companies to authenticated;
grant update (name, about, logo_path) on companies to authenticated;

-- ───────────────────────────────────────────────────────────────────
-- (2) LOW — expire_stale_matches() defaulted to EXECUTE for PUBLIC.
--
-- Every other RPC revokes PUBLIC; this SECURITY DEFINER write did not, so even
-- the anon role could trigger the privileged sweep on demand. Lock it to the
-- scheduler (service_role / pg_cron owner).
revoke all on function public.expire_stale_matches() from public;
grant execute on function public.expire_stale_matches() to service_role;

-- ───────────────────────────────────────────────────────────────────
-- (3) LOW — employers could read the identities of seekers who PASSED.
--
-- swipes_select_on_my_jobs had no direction filter, exposing actor_user_id of
-- seekers who swiped LEFT (rejected) a job — inconsistent with the "only
-- interested seekers are visible" model. Limit it to interest swipes; a seeker
-- still reads their own swipes via swipes_select_own.
alter policy swipes_select_on_my_jobs on swipes using (
  target = 'job'
  and direction in ('right', 'up')
  and exists (
    select 1
    from jobs j
    join companies c on c.id = j.company_id
    where j.id = swipes.target_id and c.owner_user_id = auth.uid()
  )
);

-- ───────────────────────────────────────────────────────────────────
-- (4) LOW–MED — company_response_stats leaked single-thread timing.
--
-- The median is meant to be an anonymous cross-thread aggregate, but at very
-- small sample sizes it maps directly to one match's seeker→employer reply
-- latency (n = 1 IS that one thread's value). Suppress companies with fewer
-- than 3 measured replies so no individual thread's timing is recoverable.
create or replace view public.company_response_stats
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
group by company_id
having count(*) >= 3;

grant select on public.company_response_stats to authenticated;
