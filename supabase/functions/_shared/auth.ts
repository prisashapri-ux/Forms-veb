const url = Deno.env.get('SUPABASE_URL');
const browserKey = Deno.env.get('SUPABASE_ANON_KEY');
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};

export const json = (status: number, error?: string) =>
  new Response(error ? JSON.stringify({ error }) : null, { status, headers });

export async function authorize(request: Request) {
  if (request.method === 'OPTIONS') return json(204);
  if (request.method !== 'POST') return json(405, 'method_not_allowed');
  const token = request.headers.get('Authorization');
  if (!token?.startsWith('Bearer ')) return json(401, 'authentication_required');
  if (!url || !browserKey) return json(503, 'service_unavailable');
  const authHeaders = { apikey: browserKey, Authorization: token };
  try {
    const options = { headers: authHeaders, signal: AbortSignal.timeout(8000) };
    const identity = await fetch(`${url}/auth/v1/user`, options);
    if (!identity.ok) return json(401, 'authentication_required');
    const user = await identity.json();
    if (typeof user.id !== 'string') return json(401, 'authentication_required');
    const membership = await fetch(`${url}/rest/v1/forma_members?select=user_id&limit=1`, options);
    if (!membership.ok) return json(503, 'service_unavailable');
    if (!(await membership.json()).some((row: { user_id: string }) => row.user_id === user.id)) {
      return json(403, 'membership_required');
    }
    return { user, url, browserKey };
  } catch {
    return json(503, 'service_unavailable');
  }
}

export async function parseBody(request: Request, max: number) {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let body = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > max) { await reader.cancel(); return null; }
    body += decoder.decode(value, { stream: true });
  }
  try { return JSON.parse(body + decoder.decode()); } catch { return null; }
}
