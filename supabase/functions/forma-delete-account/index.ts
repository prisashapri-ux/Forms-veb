import { authorize, json, parseBody } from '../_shared/auth.ts';

Deno.serve(async (request) => {
  const auth = await authorize(request);
  if (auth instanceof Response) return auth;
  try {
    const body = await parseBody(request, 4096);
    const password = body?.password;
    if (body?.confirm !== 'DELETE' || typeof password !== 'string' || password.length < 1 || password.length > 1024) {
      return json(400, 'confirmation_required');
    }
    const { user, url, browserKey } = auth;
    if (!user.email) return json(403, 'email_required');
    const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!secret) return json(503, 'service_unavailable');
    const proof = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: 'POST', headers: { apikey: browserKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: user.email, password }), signal: AbortSignal.timeout(8000),
    });
    if (!proof.ok) return json(proof.status === 429 ? 429 : 403, 'reauthentication_required');
    const fresh = await proof.json();
    if (fresh.user?.id !== user.id || typeof fresh.access_token !== 'string') {
      return json(403, 'reauthentication_required');
    }
    const logout = await fetch(`${url}/auth/v1/logout?scope=global`, {
      method: 'POST', headers: { apikey: browserKey, Authorization: `Bearer ${fresh.access_token}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!logout.ok) return json(503, 'service_unavailable');
    const removed = await fetch(`${url}/auth/v1/admin/users/${encodeURIComponent(user.id)}`, {
      method: 'DELETE', headers: { apikey: secret, Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(8000),
    });
    return removed.ok ? json(204) : json(503, 'service_unavailable');
  } catch {
    return json(503, 'service_unavailable');
  }
});
