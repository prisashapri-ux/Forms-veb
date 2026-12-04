export function parseAuthLink(input) {
  const url = new URL(input);
  if (url.searchParams.has('code') || url.searchParams.has('recovery')) {
    return {
      kind: 'recovery',
      code: url.searchParams.get('code') || '',
      flowId: url.searchParams.get('sb_flow_id') || undefined,
    };
  }
  const hash = new URLSearchParams(url.hash.slice(1));
  if (hash.get('type') === 'invite') {
    return { kind: 'invite', tokenHash: hash.get('token_hash') || '' };
  }
  return { kind: '', code: '', flowId: undefined, tokenHash: '' };
}
