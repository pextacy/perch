-- Audit follow-ups (two correctness fixes).
--
-- (1) Match engine, seeker→job branch: it only checked that the employer had shown
--     interest in the seeker at all, ignoring which job that interest was for. With
--     one employer owning jobs A and B, an employer's interest swipe on the seeker
--     for job A would form a match on job B the moment the seeker later liked B —
--     a match the employer never intended. Mirror the employer→seeker branch and
--     require the employer's seeker-swipe to be for THIS job (or a legacy null).
--
-- (2) Read receipts: messages_update_participant let any participant set read_at on
--     ANY message in the thread, including their OWN outgoing messages. Since
--     chat_overview counts unread as (sender <> me and read_at is null), a sender
--     could clear a message from the recipient's unread badge and forge a read
--     receipt. Restrict the policy to messages the caller did not send.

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
    -- Seeker → job. Match only if the job's company owner already showed interest in
    -- this seeker FOR THIS JOB (context_job_id), falling back to legacy context-less
    -- swipes. Without the context check a match could attach to the wrong job.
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
        and (e.context_job_id = _job or e.context_job_id is null)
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

-- Read receipts: only the recipient may mark a message read.
alter policy messages_update_participant on messages
  using (is_match_participant(match_id) and sender_user_id <> auth.uid())
  with check (is_match_participant(match_id) and sender_user_id <> auth.uid());
