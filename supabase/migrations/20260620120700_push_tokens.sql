-- Phase 7 — Push notifications (F14): device push-token registry.
--
-- Each device registers its Expo push token here; the `notify` Edge Function (invoked
-- by a Database Webhook on matches/messages inserts) reads tokens with the service role
-- and sends to Expo. RLS keeps every token private to its owner.

create table push_tokens (
  user_id uuid not null references profiles (id) on delete cascade,
  token text not null,
  platform text not null default 'unknown',
  updated_at timestamptz not null default now(),
  primary key (user_id, token)
);
create index push_tokens_user_idx on push_tokens (user_id);

alter table push_tokens enable row level security;
grant select, insert, update, delete on push_tokens to authenticated;

create policy push_tokens_select_own on push_tokens
  for select to authenticated using (user_id = auth.uid());
create policy push_tokens_insert_own on push_tokens
  for insert to authenticated with check (user_id = auth.uid());
create policy push_tokens_update_own on push_tokens
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy push_tokens_delete_own on push_tokens
  for delete to authenticated using (user_id = auth.uid());
