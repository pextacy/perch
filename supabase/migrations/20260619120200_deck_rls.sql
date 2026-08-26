-- Phase 3 — RLS additions for the employer swipe deck (F6).
-- Additive SELECT policies (RLS combines policies with OR), so the Phase 1
-- own-row guarantees still hold for everyone else.

-- An employer may read the swipes made ON their own jobs (who expressed interest).
create policy swipes_select_on_my_jobs on swipes
  for select to authenticated using (
    target = 'job'
    and exists (
      select 1
      from jobs j
      join companies c on c.id = j.company_id
      where j.id = swipes.target_id and c.owner_user_id = auth.uid()
    )
  );

-- An employer may read the profile of a seeker who right/priority-swiped one of
-- the employer's jobs — and only those seekers. Uninterested seekers stay private.
create policy seeker_visible_to_interested_employer on seeker_profiles
  for select to authenticated using (
    exists (
      select 1
      from swipes s
      join jobs j on j.id = s.target_id and s.target = 'job'
      join companies c on c.id = j.company_id
      where s.actor_user_id = seeker_profiles.user_id
        and s.direction in ('right', 'up')
        and c.owner_user_id = auth.uid()
    )
  );
