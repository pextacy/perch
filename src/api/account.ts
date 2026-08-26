import { supabase } from '../lib/supabase';

// Deletes the caller's account. Runs in the `delete-account` Edge Function with the
// service role (clients cannot delete auth.users); removing the auth user cascades
// every owned row (profiles → seeker_profiles/companies/jobs/swipes/matches/messages).
export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.functions.invoke('delete-account');
  if (error) throw error;
  await supabase.auth.signOut();
}
