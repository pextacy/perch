import { supabase } from '../lib/supabase';
import type { Tables } from '../types/database';
import type { UserRole } from '../types/domain';

export type Profile = Tables<'profiles'>;

export async function getMyProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createProfile(userId: string, role: UserRole): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .insert({ id: userId, role })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}
