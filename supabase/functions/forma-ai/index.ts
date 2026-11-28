import { authorize, json } from '../_shared/auth.ts';

Deno.serve(async (request) => {
  const auth = await authorize(request);
  if (auth instanceof Response) return auth;
  // Zero upstream requests and zero provider spend while staging is disabled.
  return json(503, 'provider_disabled');
});
