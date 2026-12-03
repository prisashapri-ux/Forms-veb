import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, makeBackup } from '../src/logic.js';
import { acknowledge, capture, deviceMedia, ingest, localView, materialize, newJournal, planImport, project,
  queueChange, readStableBackup, resolveConflict, takeBatch } from '../src/sync.js';
import { decryptBackup, deriveKey, encryptBackup, seal, unseal } from '../src/vault.js';

const entry = (id, revision, change_seq, title = 'remote') =>
  ({ kind: 'food', record_id: id, revision, change_seq, payload: title === null ? null : {
    id, date: '2026-11-28T12:00:00Z', title, kcal: 100, protein: 10,
  } });
const journalRoundTrip = (row) => newJournal(JSON.parse(JSON.stringify({
  ...row, remote: [...row.remote], pending: [...row.pending],
})));

test('lost ack retries the same operation after restart and preserves a newer local edit', () => {
  let journal = newJournal();
  ingest(journal, [entry('f1', 1, 11)]);
  const current = project(materialize(localView(journal)));
  const state = materialize(localView(journal));
  state.food[0].title = 'first edit';
  capture(journal, current, project(state));
  const [op] = takeBatch(journal);
  const mid = project(state);
  state.food[0].title = 'second edit';
  capture(journal, mid, project(state));
  journal = journalRoundTrip(journal);
  assert.deepEqual(takeBatch(journal), [op]);
  assert.equal(materialize(localView(journal)).food[0].title, 'second edit');
  acknowledge(journal, op, 2);
  const [next] = takeBatch(journal);
  assert.notEqual(next.id, op.id);
  assert.equal(next.base, 2);
  assert.equal(next.payload.title, 'second edit');
  acknowledge(journal, next, 3);
  assert.equal(journal.pending.size, 0);
});

test('same-record stale edit needs explicit resolution, tombstones and other rows are independent', () => {
  const journal = newJournal();
  ingest(journal, [entry('f1', 1, 11), entry('f2', 1, 12)]);
  const [one, two] = [...journal.remote.values()];
  queueChange(journal, one, { ...one.payload, title: 'local' });
  queueChange(journal, two, null);
  const [local, removal] = takeBatch(journal);
  acknowledge(journal, local, null);
  acknowledge(journal, removal, 2);
  ingest(journal, [entry('f1', 2, 13, 'another device'), entry('f2', 2, 14, null)]);
  assert.equal(journal.cursor, 14);
  assert.equal(materialize(localView(journal)).food[0].title, 'local');
  assert.equal(materialize(localView(journal)).food.length, 1);
  assert.deepEqual(takeBatch(journal), []);
  const [key] = journal.pending.keys();
  assert.equal(resolveConflict(journal, key, true), true);
  const [retry] = takeBatch(journal);
  assert.equal(retry.base, 2);
  assert.notEqual(retry.id, local.id);
  acknowledge(journal, retry, null);
  assert.equal(resolveConflict(journal, key, false), true);
  assert.equal(materialize(localView(journal)).food[0].title, 'another device');
});

test('legacy backups assign stable IDs to duplicate items without overwriting other records', async () => {
  const food = { date: '2026-11-28T10:00:00Z', title: 'Овсянка', kcal: 100, protein: 10 };
  const workout = { date: '2026-11-28T09:00:00Z', title: 'День A', startedAt: '2026-11-28T09:01:00Z',
    exercises: [{ exerciseName: 'Жим штанги лёжа', sets: [{ weight: 45, reps: 7 }] }] };
  const raw = { version: 2, measurements: [], workouts: [workout], food: [food, food] };
  const one = await readStableBackup(JSON.stringify(raw));
  const two = await readStableBackup(JSON.stringify({ ...raw, createdAt: '2026-11-28T15:00:00Z' }));
  assert.deepEqual(one.food, two.food);
  assert.notEqual(one.food[0].id, one.food[1].id);
  assert.equal(one.workouts[0].id, two.workouts[0].id);
  const downloaded = await readStableBackup(JSON.stringify(makeBackup(one)));
  assert.equal(downloaded.workouts[0].startedAt, one.workouts[0].startedAt);
  assert.deepEqual(downloaded.food, one.food);
  const journal = newJournal();
  let plan = planImport(journal, project(one));
  assert.equal(plan.added.length, 3);
  for (const item of plan.added) queueChange(journal, item, item.payload);
  two.food[0].kcal = 99;
  plan = planImport(journal, project(two));
  assert.equal(plan.added.length, 0);
  assert.equal(plan.identical, 2);
  assert.equal(plan.differences.length, 1);
  await assert.rejects(readStableBackup('{"workouts":[null],"measurements":[]}'), /повреждён/);
});

test('food macros and meal survive backup and sync without inventing values for legacy records', async () => {
  const state = emptyState();
  const date = '2026-11-28T10:00:00.000Z';
  state.food = [
    { id: 'legacy-food', date, title: 'Овсянка', kcal: 100, protein: 10 },
    { id: 'new-food', date, title: 'Обед', kcal: 230, protein: 12, fat: 0, carbs: 31.5, meal: 'lunch' },
    { id: 'invalid-food', date, title: 'Импорт', kcal: 90, protein: 3, fat: -1, carbs: '5', meal: 'unknown' },
  ];
  const backup = await readStableBackup(JSON.stringify(makeBackup(state)));
  assert.deepEqual(backup.food[0], state.food[0]);
  assert.deepEqual(backup.food[1], state.food[1]);
  const { fat, carbs, meal, ...legacyShape } = state.food[2];
  assert.deepEqual(backup.food[2], legacyShape);
  assert.deepEqual(
    materialize(project(backup)).food.sort((a, b) => a.id.localeCompare(b.id)),
    [legacyShape, state.food[0], state.food[1]],
  );
});

test('measurement time survives backup and sync with the original day key and source', async () => {
  const state = emptyState();
  state.measurements = [
    { day: '2026-11-28', values: { weight: 74 }, source: 'manual', time: '08:05' },
    { day: '2026-11-29', values: { weight: 73 }, isPartial: true },
    { day: '2026-11-30', values: { weight: 72 }, time: '24:00' },
  ];
  const backup = await readStableBackup(JSON.stringify(makeBackup(state)));
  assert.equal(backup.measurements[0].time, '08:05');
  const restored = materialize(project(backup)).measurements;
  assert.equal(restored[0].day, '2026-11-28');
  assert.equal(restored[0].time, '08:05');
  assert.equal(restored[0].source, 'manual');
  assert.equal(Object.hasOwn(restored[1], 'time'), false);
  assert.equal(Object.hasOwn(restored[2], 'time'), false);
});

test('staging records exclude secrets and photos and attach local thumbnails only to matching messages', () => {
  const state = emptyState();
  state.settings.apiKey = 'synthetic-secret';
  state.aiChats = [{ id: 'c1', msgs: [{ role: 'user', text: 'Чат', thumb: 'data:image/jpeg;base64,AAAA' }] }];
  state.machines = [{ id: 'm1', name: 'Тренажёр', photo: 'data:image/jpeg;base64,AAAA' }];
  const projected = project(state);
  const wire = JSON.stringify([...projected]);
  assert.equal(wire.includes('synthetic-secret'), false);
  assert.equal(wire.includes('base64'), false);
  const media = deviceMedia(state);
  assert.ok(materialize(projected, media).machines[0].photo);
  assert.ok(materialize(projected, media).aiChats[0].msgs[0].thumb);
  const changed = [...projected.values()].find((record) => record.kind === 'chat');
  changed.payload.msgs[0].text = 'Изменено';
  assert.equal(materialize(projected, media).aiChats[0].msgs[0].thumb, undefined);
});

test('cache ciphertext is bound to account, protected JSON requires the correct passphrase', async () => {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveKey('synthetic cache password', salt);
  const envelope = await seal(key, 'project:A', '{"pending":"offline"}', salt);
  assert.equal(await unseal(key, 'project:A', envelope), '{"pending":"offline"}');
  await assert.rejects(unseal(key, 'project:B', envelope));
  const copy = await encryptBackup('sensitive synthetic data', 'synthetic separate phrase');
  assert.equal(copy.includes('sensitive synthetic data'), false);
  assert.equal(await decryptBackup(copy, 'synthetic separate phrase'), 'sensitive synthetic data');
  await assert.rejects(decryptBackup(copy, 'wrong'), /Неверная/);
});

test('an incoming change cannot silently rebase an edit of the still-visible old version', () => {
  const journal = newJournal();
  ingest(journal, [entry('f1', 1, 11)]);
  const visible = materialize(localView(journal));
  const before = project(visible);
  const [id] = before.keys();
  ingest(journal, [entry('f1', 2, 12, 'new remote value')]);
  visible.food[0].title = 'local edit of version 1';
  capture(journal, before, project(visible), new Map([[id, 1]]));
  assert.equal(takeBatch(journal)[0].base, 1);
});

test('all built-in machines stay out of the journal unless the user changes their settings', () => {
  const state = emptyState();
  state.machines.push({ id: 'mx-example', name: 'Оборудование', exercise: 'Новое упражнение' });
  state.exercises.push({ name: 'Новое упражнение', group: 'chest', isCustom: true, note: '' });
  const catalogMachineIds = new Set(['mx-example']);
  assert.equal(project(state, { catalogMachineIds }).size, 0);
  state.machines[0].settings = 'Сиденье 4';
  assert.equal([...project(state, { catalogMachineIds }).values()][0].payload.settings, 'Сиденье 4');
});
