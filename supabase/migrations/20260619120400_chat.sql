-- Phase 5 — Realtime chat (F9). When the first message lands, the match moves
-- new → chatting. Runs in the DB (SECURITY DEFINER) since matches has no client
-- UPDATE policy — the status transition is server-owned.

create or replace function public.handle_message_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update matches
    set status = 'chatting'
    where id = new.match_id and status = 'new';
  return new;
end;
$$;

create trigger trg_message_status
  after insert on messages
  for each row execute function public.handle_message_status();

-- Stream messages over Supabase Realtime (no-op on a plain local PG).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
     ) then
    alter publication supabase_realtime add table messages;
  end if;
end $$;
