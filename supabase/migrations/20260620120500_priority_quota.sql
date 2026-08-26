-- Phase 7 — Priority interest quota (F12).
--
-- Priority ("swipe up") interest is rate-limited per day. Enforced by a BEFORE INSERT
-- trigger so the cap cannot be bypassed by a client that calls the API directly; the
-- ActionBar reads the remaining count via priority_quota_remaining(). Premium tiers
-- (Phase 9) can raise the cap later by changing priority_daily_quota().

create or replace function public.priority_daily_quota()
returns int language sql immutable as $$ select 3; $$;

create or replace function public.enforce_priority_quota()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  _used int;
begin
  if new.direction = 'up' then
    select count(*) into _used
    from swipes
    where actor_user_id = new.actor_user_id
      and direction = 'up'
      and created_at >= date_trunc('day', now());

    if _used >= priority_daily_quota() then
      raise exception 'Daily priority interest limit reached (% per day)', priority_daily_quota()
        using errcode = 'check_violation';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_priority_quota
  before insert on swipes
  for each row execute function public.enforce_priority_quota();

-- Remaining priority swipes for the caller today (for the ActionBar).
create or replace function public.priority_quota_remaining()
returns int
language sql
stable
security invoker
set search_path = public
as $$
  select greatest(0, priority_daily_quota() - (
    select count(*)::int
    from swipes
    where actor_user_id = auth.uid()
      and direction = 'up'
      and created_at >= date_trunc('day', now())
  ));
$$;

revoke all on function public.priority_quota_remaining() from public;
grant execute on function public.priority_quota_remaining() to authenticated;
