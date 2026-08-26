import { supabase } from '../lib/supabase';
import type { Tables, TablesInsert } from '../types/database';

export type SeekerProfile = Tables<'seeker_profiles'>;
export type SeekerProfileInput = Omit<TablesInsert<'seeker_profiles'>, 'user_id' | 'updated_at'>;

export async function getMySeekerProfile(userId: string): Promise<SeekerProfile | null> {
  const { data, error } = await supabase
    .from('seeker_profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/**
 * Employer-facing seeker reads (deck, matches, chat). Routed through the
 * `get_interested_seekers` SECURITY DEFINER function so the server enforces salary
 * visibility (desired salary is nulled unless the seeker shared it) — employers have
 * no direct SELECT on seeker_profiles. See migration 20260620120000.
 */
export async function getSeekerProfilesByIds(ids: string[]): Promise<SeekerProfile[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase.rpc('get_interested_seekers', { _seeker_ids: ids });
  if (error) throw error;
  return data;
}

export async function upsertSeekerProfile(
  userId: string,
  input: SeekerProfileInput,
): Promise<SeekerProfile> {
  const { data, error } = await supabase
    .from('seeker_profiles')
    .upsert({ ...input, user_id: userId, updated_at: new Date().toISOString() })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}
