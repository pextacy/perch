-- Phase 7 — Undo last swipe (F13).
--
-- Server-trusted undo: removes the caller's most recent swipe, restoring the card to
-- the deck. If that swipe had just formed a match with no messages, the match is
-- removed too; if the match already has messages, undo is refused. Free users get a
-- daily cap (premium "unlimited undo" is Phase 9); each undo is logged to enforce it.

create table undo_events (
  id uuid primary key default gen_random_uuid (),
  user_id uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index undo_events_user_day_idx on undo_events (user_id, created_at);

alter table undo_events enable row level security;
grant select on undo_events to authenticated;
-- Inserts happen only inside undo_last_swipe (SECURITY DEFINER); no direct client DML.
create policy undo_events_select_own on undo_events
  for select to authenticated using (user_id = auth.uid());

-- Allow the caller to delete their own swipes (the undo path); inserts stay as-is.
grant delete on swipes to authenticated;
create policy swipes_delete_own on swipes
  for delete to authenticated using (actor_user_id = auth.uid());

create or replace function public.undo_last_swipe()
returns setof swipes
language plpgsql
security definer
set search_path = public
as $$
declare
  free_daily_undo constant int := 5;
  _last swipes;
  _match_id uuid;
  _undos_today int;
begin
  select * into _last
  from swipes
  where actor_user_id = auth.uid()
  order by created_at desc, id desc
  limit 1;

  if _last.id is null then
    return; -- nothing to undo
  end if;

  select count(*) into _undos_today
  from undo_events
  where user_id = auth.uid() and created_at >= date_trunc('day', now());

  if _undos_today >= free_daily_undo then
    raise exception 'Daily undo limit reached (% per day)', free_daily_undo
      using errcode = 'check_violation';
  end if;

  -- Locate a match this swipe formed, if any.
  if _last.target = 'job' then
    select id into _match_id from matches
    where seeker_user_id = _last.actor_user_id and job_id = _last.target_id;
  elsif _last.target = 'seeker' and _last.context_job_id is not null then
    select id into _match_id from matches
    where seeker_user_id = _last.target_id and job_id = _last.context_job_id;
  elsif _last.target = 'seeker' then
    select m.id into _match_id
    from matches m
    join jobs j on j.id = m.job_id
    join companies c on c.id = j.company_id
    where m.seeker_user_id = _last.target_id and c.owner_user_id = _last.actor_user_id
    order by m.created_at desc
    limit 1;
  end if;

  if _match_id is not null then
    if exists (select 1 from messages where match_id = _match_id) then
      raise exception 'Cannot undo: this match already has messages'
        using errcode = 'check_violation';
    end if;
    delete from matches where id = _match_id;
  end if;

  delete from swipes where id = _last.id;
  insert into undo_events (user_id) values (auth.uid());

  return next _last;
end;
$$;

revoke all on function public.undo_last_swipe() from public;
grant execute on function public.undo_last_swipe() to authenticated;
