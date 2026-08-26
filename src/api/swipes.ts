import { supabase } from '../lib/supabase';
import type { SwipeDir, SwipeTarget } from '../types/domain';

export type InterestSwipe = {
  actor_user_id: string;
  target_id: string;
  direction: SwipeDir;
  created_at: string;
};

/**
 * Record one swipe. Unique (actor, target, target_id) means a card never reappears.
 * For employer→seeker swipes, pass `contextJobId` (the job the employer was viewing)
 * so the match trigger attaches the match to the right job (migration 20260620120100).
 */
export async function insertSwipe(
  actorUserId: string,
  target: SwipeTarget,
  targetId: string,
  direction: SwipeDir,
  contextJobId?: string,
): Promise<void> {
  const { error } = await supabase.from('swipes').insert({
    actor_user_id: actorUserId,
    target,
    target_id: targetId,
    direction,
    context_job_id: contextJobId ?? null,
  });
  if (error) throw error;
}

/** Remaining priority ("swipe up") interest swipes the caller has left today (F12). */
export async function getPriorityQuotaRemaining(): Promise<number> {
  const { data, error } = await supabase.rpc('priority_quota_remaining');
  if (error) throw error;
  return data ?? 0;
}

export type UndoneSwipe = { target: SwipeTarget; targetId: string };

/**
 * Undo the caller's most recent swipe (F13), restoring the card to the deck. The
 * server removes the swipe, clears a just-formed match (refusing if it already has
 * messages), and enforces the free daily undo cap (migration 20260620120400).
 * Returns the undone swipe, or null if there was nothing to undo.
 */
export async function undoLastSwipe(): Promise<UndoneSwipe | null> {
  const { data, error } = await supabase.rpc('undo_last_swipe');
  if (error) throw error;
  const row = data?.[0];
  return row ? { target: row.target, targetId: row.target_id } : null;
}

/** Ids the actor has already swiped for a given target (to exclude from the deck). */
export async function getSwipedTargetIds(
  actorUserId: string,
  target: SwipeTarget,
): Promise<string[]> {
  const { data, error } = await supabase
    .from('swipes')
    .select('target_id')
    .eq('actor_user_id', actorUserId)
    .eq('target', target);
  if (error) throw error;
  return data.map((row) => row.target_id);
}

/** Job ids the actor expressed interest in (right/priority) — for seeker Activity. */
export async function getMyInterestedJobIds(actorUserId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('swipes')
    .select('target_id')
    .eq('actor_user_id', actorUserId)
    .eq('target', 'job')
    .in('direction', ['right', 'up']);
  if (error) throw error;
  return data.map((row) => row.target_id);
}

/** Interest (right/priority) swipes made ON the given jobs — who wants in. */
export async function getInterestSwipesOnJobs(jobIds: string[]): Promise<InterestSwipe[]> {
  if (jobIds.length === 0) return [];
  const { data, error } = await supabase
    .from('swipes')
    .select('actor_user_id, target_id, direction, created_at')
    .eq('target', 'job')
    .in('target_id', jobIds)
    .in('direction', ['right', 'up']);
  if (error) throw error;
  return data;
}
