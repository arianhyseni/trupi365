// Starts Claude on an accepted idea from "Njohuritë". Only the super admin can call it.
// It needs two secrets: BUILD_FIRE_URL and BUILD_FIRE_TOKEN, both from the API trigger of the scheduled task on claude.ai.
// Without them it answers { ready: false }, and the page says to ask in the project instead.
import { createClient } from 'npm:@supabase/supabase-js@2.121.0';

const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type' };
const answer = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });
const env = (name: string) => (Deno.env.get(name) ?? '').trim();

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
  try {
    // Everything runs with the rights of the person who pressed, so the database checks them again.
    const user = createClient(env('SUPABASE_URL'), request.headers.get('apikey') || env('SUPABASE_ANON_KEY'), {
      global: { headers: { Authorization: request.headers.get('Authorization') ?? '' } }, auth: { persistSession: false },
    });
    const role = await user.rpc('my_admin_role');
    if (role.error || role.data !== 'super') return answer({ error: 'not_allowed' }, 403);
    const url = env('BUILD_FIRE_URL');
    const token = env('BUILD_FIRE_TOKEN');
    if (!url.startsWith('https://api.anthropic.com/') || !token) return answer({ ready: false });

    const { action, proposal } = await request.json();
    if (action === 'check') return answer({ ready: true });
    if (action !== 'start') return answer({ error: 'failed' }, 400);

    const begun = await user.rpc('admin_start_build', { proposal });
    if (begun.error) throw begun.error;
    // Someone pressed twice. The first one is running.
    if (!begun.data) return answer({ ready: true });
    const save = async (values: object) => {
      const { error } = await user.rpc('admin_save_build', { proposal, ...values });
      if (error) throw error;
    };

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'anthropic-version': '2026-10-21', 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: JSON.stringify(begun.data) }),
      });
    } catch (e) {
      // Claude may have got it, so it isn't offered again right away.
      console.error('No answer', e);
      return answer({ ready: true, error: 'unsure' });
    }
    if (!response.ok) {
      console.error('Could not start', response.status, await response.text());
      await save({ step: 'stopped' });
      return answer({ ready: true, error: response.status === 429 ? 'limit' : response.status < 500 ? 'key' : 'failed' });
    }
    const { claude_code_session_url: address } = await response.json();
    await save({ step: 'started', address });
    return answer({ ready: true });
  } catch (e) {
    console.error(e);
    return answer({ ready: true, error: 'failed' }, 500);
  }
});
