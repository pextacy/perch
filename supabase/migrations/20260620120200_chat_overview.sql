-- Audit fix (Med) — chat-list over-fetch.
--
-- buildChatList loaded EVERY message of EVERY match (getMessagesForMatches) just to
-- compute a last-message preview and an unread count. This view does that on the
-- server: one row per match the caller participates in, with the last message and
-- the caller's unread count. security_invoker = true so the existing RLS on matches
-- and messages applies and auth.uid() resolves to the requesting user.

create view public.chat_overview
with (security_invoker = true)
as
select
  m.id as match_id,
  lm.body as last_body,
  lm.created_at as last_at,
  lm.sender_user_id as last_sender_user_id,
  coalesce(u.unread, 0) as unread_count
from matches m
left join lateral (
  select msg.body, msg.created_at, msg.sender_user_id
  from messages msg
  where msg.match_id = m.id
  order by msg.created_at desc, msg.id desc
  limit 1
) lm on true
left join lateral (
  select count(*)::int as unread
  from messages msg
  where msg.match_id = m.id
    and msg.sender_user_id <> auth.uid()
    and msg.read_at is null
) u on true;

grant select on public.chat_overview to authenticated;
