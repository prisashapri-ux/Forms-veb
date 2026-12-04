import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAuthLink } from '../src/auth-link.js';

test('recovery Auth code is recognized even if the redirect drops the recovery marker', () => {
  assert.deepEqual(parseAuthLink('https://forma.test/?code=one-time-code&sb_flow_id=flow-1'), {
    kind: 'recovery', code: 'one-time-code', flowId: 'flow-1',
  });
});

test('marked recovery without a code shows the recovery path and can report the invalid link', () => {
  assert.deepEqual(parseAuthLink('https://forma.test/?recovery=1'), {
    kind: 'recovery', code: '', flowId: undefined,
  });
});

test('invite hash callbacks remain separate from recovery links', () => {
  assert.deepEqual(parseAuthLink('https://forma.test/#type=invite&token_hash=invite-token'), {
    kind: 'invite', tokenHash: 'invite-token',
  });
});
