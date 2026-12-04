// Defensive integration assertions against Forma's own staging project and synthetic accounts.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const origin = 'https://gvnaehkyymirjyhfroga.supabase.co';
const apiKey = process.env.FORMA_SUPABASE_PUBLISHABLE_KEY;
if (process.env.FORMA_SUPABASE_URL !== origin || !/^sb_publishable_[\w-]+$/.test(apiKey || '')) {
  throw new Error('Use the designated forma-staging project with a publishable key.');
}
const [accountA, accountB] = JSON.parse(await readFile(process.argv[2], 'utf8'));
for (const [account, letter] of [[accountA, 'a'], [accountB, 'b']]) {
  assert.equal(account.email, `forma-paw10-${letter}@example.com`);
  assert.match(account.id, /^[a-f0-9-]{36}$/);
}

async function request(path, token, method = 'GET', body) {
  const response = await fetch(origin + path, {
    method, signal: AbortSignal.timeout(12000),
    headers: { apikey: apiKey, ...(token ? { Authorization: `Bearer ${token}` } : {}),
      'Content-Type': 'application/json', Prefer: 'return=representation' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await response.json().catch(() => null);
  return { status: response.status, data };
}
async function signIn(account) {
  const { status, data } = await request('/auth/v1/token?grant_type=password', null, 'POST', { email: account.email, password: account.password });
  assert.equal(status, 200, 'Supabase password sign-in');
  assert.equal(data.user.id, account.id, 'Auth maps each account to its own ID');
  return data.access_token;
}

const settings = await request('/auth/v1/settings');
assert.equal(settings.status, 200, 'Auth settings');
console.log('Public signup disabled:', settings.data.disable_signup);
const [a, b] = await Promise.all([signIn(accountA), signIn(accountB)]);
assert.notEqual(a, b);
const scope = '/rest/v1/forma_records';
const push = (token, ...operations) => request('/rest/v1/rpc/forma_push', token, 'POST', { operations });
const suffix = crypto.randomUUID();
const workout = (recordId, title, base = 0, payload = { id: recordId, date: '2026-11-28T12:00:00Z', title,
  exercises: [{ name: 'Синтетический жим', sets: [{ weight: 42, reps: 8, isDone: true }] }] }) =>
  ({ id: crypto.randomUUID(), kind: 'workout', recordId, base, payload });
const idA = `a-${suffix}`, idB = `b-${suffix}`;
const first = workout(idA, 'A · Синтетический жим'), second = workout(idB, 'B · Синтетическая тренировка');
const row = (id) => `${scope}?record_id=eq.${id}`;
const mine = await push(a, first);
assert.equal(mine.status, 200, 'owner A write');
assert.equal(mine.data?.[0]?.revision, 1, 'initial revision');
assert.equal((await push(b, second)).data?.[0]?.revision, 1, 'owner B write');
const ownA = await request(row(idA), a);
const ownB = await request(row(idB), b);
assert.equal(ownA.data?.[0]?.payload.title, first.payload.title);
assert.equal(ownB.data?.[0]?.payload.title, second.payload.title);
assert.deepEqual((await request(row(idB), a)).data, []);
assert.deepEqual((await request(row(idA), b)).data, []);
assert.deepEqual((await request(`${row(idB)}&user_id=eq.${accountB.id}`, a)).data, []);
assert.deepEqual((await request(row(idB), a, 'PATCH', { revision: 2, payload: null })).data, []);
assert.equal((await request(row(idB), a, 'DELETE')).status, 403);
assert.equal((await request(scope, a, 'POST', {
  user_id: accountB.id, kind: 'workout', record_id: `denied-${suffix}`, revision: 1, payload: first.payload,
})).status, 403);
assert.equal((await request(row(idA), a, 'PATCH', { user_id: accountB.id, revision: 2 })).status, 403);
assert.equal((await request('/rest/v1/forma_members', a, 'POST', { user_id: accountB.id })).status, 403);
assert.equal((await request('/rest/v1/forma_members', a)).data.length, 1);
assert.equal((await request('/rest/v1/forma_members', a)).data[0].user_id, accountA.id);
assert.equal((await request('/rest/v1/forma_receipts', a)).data.some((r) => r.user_id !== accountA.id), false);
assert.equal((await request(scope)).status, 401);
assert.equal((await push(null, first)).status, 401);
assert.equal((await push(a, workout(idB, 'Изменение чужого ID', 1))).data?.[0]?.revision, null);
assert.equal((await request(row(idB), b)).data?.[0]?.revision, 1);
const update = workout(idA, 'A · Синтетическое обновление', 1);
assert.equal((await push(a, update)).data?.[0]?.revision, 2);
assert.equal((await push(a, workout(idA, 'Устаревшая версия', 1))).data?.[0]?.revision, null);
assert.equal((await push(a, first)).data?.[0]?.revision, 1);
assert.equal((await request(row(idA), a)).data?.[0]?.revision, 2);
assert.equal((await push(a, { ...first, payload: update.payload })).status, 400);
assert.equal((await push(a, workout(idA, '', 2, null))).data?.[0]?.revision, 3);
const tombstone = (await request(row(idA), a)).data?.[0];
assert.equal(tombstone.payload, null);
assert.ok(tombstone.change_seq > ownA.data[0].change_seq);
assert.equal((await push(b, workout(idB, '', 1, null))).data?.[0]?.revision, 2);
console.log('PASS Auth A/B, owner reads/writes, deny cross-account read/update/delete/insert/reassignment, anon deny, CAS, receipts, tombstones/cursor');

assert.equal((await request('/functions/v1/forma-ai', null, 'POST', {})).status, 401);
const disabled = await request('/functions/v1/forma-ai', a, 'POST', {});
assert.equal(disabled.status, 503);
assert.equal(disabled.data?.error, 'provider_disabled');
console.log('PASS AI unauthenticated 401, authenticated 503 provider_disabled');
