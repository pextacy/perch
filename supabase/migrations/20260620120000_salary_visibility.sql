-- Audit fix (High) — server-side salary visibility.
--
-- Problem: a seeker's desired salary was readable by employers via the API even
-- when salary_visible = false. The Phase 3 policy `seeker_visible_to_interested_employer`
-- exposed the whole seeker_profiles row; RLS is row-level and cannot null a single
-- column, so the UI hid salary but the data still shipped.
--
-- Fix: remove the employer's direct row access and route every employer-facing
-- seeker read through a SECURITY DEFINER function that nulls desired salary unless
-- the seeker chose to share it. Seekers still read their own row (seeker_select_own).

-- Employers may no longer SELECT raw seeker_profiles rows.
drop policy if exists seeker_visible_to_interested_employer on seeker_profiles;

-- The only employer-facing read path for seeker data. Returns the same shape as
-- seeker_profiles (so callers keep the SeekerProfile type) but with desired salary
-- nulled when salary_visible = false. Scoped to seekers who right/priority-swiped
-- one of the caller's jobs — matched seekers are a subset of those, so chat/match
-- surfaces keep working.
create or replace function public.get_interested_seekers(_seeker_ids uuid[])
returns setof seeker_profiles
language sql
stable
security definer
set search_path = public
as $$
  select
    sp.user_id,
    sp.headline,
    sp.bio,
    sp.experience_years,
    sp.skills,
    sp.seniority,
    case when sp.salary_visible then sp.desired_salary_min else null end::int,
    case when sp.salary_visible then sp.desired_salary_max else null end::int,
    sp.salary_currency,
    sp.salary_visible,
    sp.work_pref,
    sp.location,
    sp.links,
    sp.is_open,
    sp.updated_at
  from seeker_profiles sp
  where sp.user_id = any (_seeker_ids)
    and exists (
      select 1
      from swipes s
      join jobs j on j.id = s.target_id and s.target = 'job'
      join companies c on c.id = j.company_id
      where s.actor_user_id = sp.user_id
        and s.direction in ('right', 'up')
        and c.owner_user_id = auth.uid()
    );
$$;

revoke all on function public.get_interested_seekers(uuid[]) from public;
grant execute on function public.get_interested_seekers(uuid[]) to authenticated;
