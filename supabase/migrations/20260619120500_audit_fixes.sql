-- Phase 6 audit fixes.
--
-- Lock message UPDATE down to the read_at column only. The Phase 1 policy allowed
-- a match participant to UPDATE any column (incl. another user's message `body`).
-- Restrict the privilege at the column level AND add a WITH CHECK so a participant
-- can only ever touch read receipts on a thread they belong to.
revoke update on messages from authenticated;
grant update (read_at) on messages to authenticated;

alter policy messages_update_participant on messages with check (is_match_participant(match_id));
