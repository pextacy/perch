-- Phase 4 — Match engine (F8). A mutual right/priority swipe creates exactly one
-- match. Runs in the DB (SECURITY DEFINER) so it cannot be bypassed and races are
-- resolved atomically by the unique (seeker_user_id, job_id) + ON CONFLICT.

create or replace function public.handle_swipe_match()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  _seeker uuid;
  _job uuid;
begin
  -- Only interested / priority swipes can form a match; a 'left' (pass) never does.
  if new.direction not in ('right', 'up') then
    return new;
  end if;

  if new.target = 'job' then
    -- Seeker → job. Match if the job's company owner already showed interest in this seeker.
    _seeker := new.actor_user_id;
    _job := new.target_id;
    if exists (
      select 1
      from swipes e
      join jobs j on j.id = _job
      join companies c on c.id = j.company_id
      where e.target = 'seeker'
        and e.target_id = _seeker
        and e.direction in ('right', 'up')
        and e.actor_user_id = c.owner_user_id
    ) then
      insert into matches (seeker_user_id, job_id, status, expires_at)
      values (_seeker, _job, 'new', now() + interval '7 days')
      on conflict (seeker_user_id, job_id) do nothing;
    end if;

  elsif new.target = 'seeker' then
    -- Employer → seeker. Match against the most recent job of this employer that
    -- the seeker showed interest in.
    _seeker := new.target_id;
    select j.id into _job
    from swipes s
    join jobs j on j.id = s.target_id
    join companies c on c.id = j.company_id
    where s.actor_user_id = _seeker
      and s.target = 'job'
      and s.direction in ('right', 'up')
      and c.owner_user_id = new.actor_user_id
    order by s.created_at desc
    limit 1;

    if _job is not null then
      insert into matches (seeker_user_id, job_id, status, expires_at)
      values (_seeker, _job, 'new', now() + interval '7 days')
      on conflict (seeker_user_id, job_id) do nothing;
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_swipe_match
  after insert on swipes
  for each row execute function public.handle_swipe_match();

-- Surface match inserts/updates over Supabase Realtime (no-op on a plain local PG).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'matches'
     ) then
    alter publication supabase_realtime add table matches;
  end if;
end $$;
