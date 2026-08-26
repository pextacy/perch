-- Audit fix (Med) — employer→seeker match attaches to the wrong job.
--
-- An employer's seeker-target swipe carried no job context, so the match trigger
-- matched the seeker's MOST RECENT interested job of that employer. If a seeker is
-- interested in several of the employer's jobs, the match could land on the wrong
-- one. Fix: carry the job the employer was viewing on the swipe (context_job_id)
-- and match on it explicitly, falling back to the legacy behaviour when absent.

alter table swipes
  add column context_job_id uuid references jobs (id) on delete cascade;

comment on column swipes.context_job_id is
  'For employer→seeker swipes: the job the employer was viewing. Null for seeker→job swipes.';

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
    -- Employer → seeker.
    _seeker := new.target_id;

    if new.context_job_id is not null then
      -- Match the exact job the employer was viewing — but only if it is the
      -- employer's job AND the seeker actually showed interest in it (reciprocity).
      select j.id into _job
      from jobs j
      join companies c on c.id = j.company_id
      where j.id = new.context_job_id
        and c.owner_user_id = new.actor_user_id
        and exists (
          select 1 from swipes s
          where s.actor_user_id = _seeker
            and s.target = 'job'
            and s.target_id = j.id
            and s.direction in ('right', 'up')
        );
    else
      -- Legacy fallback: the most recent job of this employer the seeker liked.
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
    end if;

    if _job is not null then
      insert into matches (seeker_user_id, job_id, status, expires_at)
      values (_seeker, _job, 'new', now() + interval '7 days')
      on conflict (seeker_user_id, job_id) do nothing;
    end if;
  end if;

  return new;
end;
$$;
