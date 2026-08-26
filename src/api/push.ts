import { supabase } from '../lib/supabase';

/** Register/refresh this device's Expo push token for the user (F14). */
export async function registerPushToken(
  userId: string,
  token: string,
  platform: string,
): Promise<void> {
  const { error } = await supabase
    .from('push_tokens')
    .upsert(
      { user_id: userId, token, platform, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,token' },
    );
  if (error) throw error;
}

/** Drop this device's token (e.g. on sign-out) so it stops receiving pushes. */
export async function removePushToken(userId: string, token: string): Promise<void> {
  const { error } = await supabase
    .from('push_tokens')
    .delete()
    .eq('user_id', userId)
    .eq('token', token);
  if (error) throw error;
}
