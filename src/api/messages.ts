import { supabase } from '../lib/supabase';
import type { Tables } from '../types/database';

export type Message = Tables<'messages'>;

export const THREAD_PAGE_SIZE = 30;

/** Tie-safe pagination cursor: the oldest loaded message's (created_at, id). */
export type ThreadCursor = { created_at: string; id: string };

/**
 * One page of a thread, newest→oldest (descending). Pass the previous page's
 * trailing cursor to fetch older messages. The cursor is tie-safe on (created_at,
 * id) so messages sharing a timestamp are never skipped or duplicated. RLS restricts
 * rows to the match's participants; seeker-first + status transitions are DB triggers.
 */
export async function listThreadPage(matchId: string, cursor?: ThreadCursor): Promise<Message[]> {
  let query = supabase
    .from('messages')
    .select('*')
    .eq('match_id', matchId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(THREAD_PAGE_SIZE);
  if (cursor) {
    query = query.or(
      `created_at.lt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`,
    );
  }

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function sendMessage(
  matchId: string,
  senderUserId: string,
  body: string,
): Promise<Message> {
  const { data, error } = await supabase
    .from('messages')
    .insert({ match_id: matchId, sender_user_id: senderUserId, body })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

/** Mark all incoming unread messages in a thread as read. */
export async function markThreadRead(matchId: string, myUserId: string): Promise<void> {
  const { error } = await supabase
    .from('messages')
    .update({ read_at: new Date().toISOString() })
    .eq('match_id', matchId)
    .neq('sender_user_id', myUserId)
    .is('read_at', null);
  if (error) throw error;
}

export type ChatOverview = {
  matchId: string;
  lastBody: string | null;
  lastAt: string | null;
  unread: number;
};

/**
 * Per-match chat-list summary (last message + caller's unread count), computed by
 * the `chat_overview` view server-side instead of pulling every message of every
 * match. RLS restricts rows to the caller's matches (migration 20260620120200).
 */
export async function getChatOverviews(matchIds: string[]): Promise<ChatOverview[]> {
  if (matchIds.length === 0) return [];
  const { data, error } = await supabase
    .from('chat_overview')
    .select('match_id, last_body, last_at, unread_count')
    .in('match_id', matchIds);
  if (error) throw error;
  return data
    .filter((row): row is typeof row & { match_id: string } => row.match_id !== null)
    .map((row) => ({
      matchId: row.match_id,
      lastBody: row.last_body,
      lastAt: row.last_at,
      unread: row.unread_count ?? 0,
    }));
}
