// Supabase Edge Function: notify
// Sends Expo push notifications for new matches and new messages (F14).
//
// Invocation: a Supabase Database Webhook on INSERT into `public.matches` and
// `public.messages` (Dashboard → Database → Webhooks), pointing at this function.
// Optionally set WEBHOOK_SECRET and configure the webhook to send it as the
// `x-webhook-secret` header so only Supabase can call this endpoint.
//
// Deploy: `supabase functions deploy notify`
// (Deno runtime — excluded from the app's tsconfig/eslint.)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const url = Deno.env.get('SUPABASE_URL')!;
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const webhookSecret = Deno.env.get('WEBHOOK_SECRET') ?? '';

// Service role → bypasses RLS to read recipients' tokens.
const admin = createClient(url, serviceKey);

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

async function tokensFor(userIds: Array<string | null | undefined>): Promise<string[]> {
  const ids = userIds.filter((id): id is string => Boolean(id));
  if (ids.length === 0) return [];
  const { data } = await admin.from('push_tokens').select('token').in('user_id', ids);
  return (data ?? []).map((r: { token: string }) => r.token);
}

async function jobOwner(jobId: string): Promise<string | null> {
  const { data: job } = await admin.from('jobs').select('company_id').eq('id', jobId).single();
  if (!job) return null;
  const { data: company } = await admin
    .from('companies')
    .select('owner_user_id')
    .eq('id', job.company_id)
    .single();
  return company?.owner_user_id ?? null;
}

async function sendPush(tokens: string[], title: string, body: string, path: string) {
  if (tokens.length === 0) return;
  const messages = tokens.map((to) => ({ to, title, body, sound: 'default', data: { path } }));
  await fetch(EXPO_PUSH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(messages),
  });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { Allow: 'POST', 'Content-Type': 'application/json' },
    });
  }
  // Fail closed: this endpoint defaults to verify_jwt=true, so any authenticated
  // user could otherwise POST a forged webhook payload and push arbitrary text to a
  // match's participants. Require the shared secret to be configured AND matched —
  // an unset secret must deny, never open the gate.
  if (!webhookSecret || req.headers.get('x-webhook-secret') !== webhookSecret) {
    return new Response(JSON.stringify({ error: 'Forbidden' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const payload = await req.json().catch(() => null);
  const table: string | undefined = payload?.table;
  const record = payload?.record;
  if (!record) {
    return new Response(JSON.stringify({ ok: true, skipped: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (table === 'matches') {
    const owner = await jobOwner(record.job_id);
    const tokens = await tokensFor([record.seeker_user_id, owner]);
    await sendPush(
      tokens,
      'New match on Perch',
      'You have a new match — say hi!',
      `/match/${record.id}`,
    );
  } else if (table === 'messages') {
    const { data: match } = await admin
      .from('matches')
      .select('seeker_user_id, job_id')
      .eq('id', record.match_id)
      .single();
    if (match) {
      const owner = await jobOwner(match.job_id);
      const recipients = [match.seeker_user_id, owner].filter(
        (id) => id && id !== record.sender_user_id,
      );
      const tokens = await tokensFor(recipients);
      const preview = String(record.body ?? '').slice(0, 120);
      await sendPush(tokens, 'New message', preview, `/chat/${record.match_id}`);
    }
  }

  return new Response(JSON.stringify({ ok: true }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
