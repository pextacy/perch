import { supabase } from '../lib/supabase';
import type { Tables } from '../types/database';

export type Match = Tables<'matches'>;

/** The caller's matches. RLS returns only matches where they are the seeker or the job owner. */
export async function getMatchesForUser(): Promise<Match[]> {
  const { data, error } = await supabase
    .from('matches')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

/** A single match by id (RLS-protected; null when the caller may not see it). */
export async function getMatch(id: string): Promise<Match | null> {
  const { data, error } = await supabase.from('matches').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}
