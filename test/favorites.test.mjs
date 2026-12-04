import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, makeBackup, readBackup } from '../src/logic.js';
import { capture, localView, materialize, newJournal, project } from '../src/sync.js';

test('закладки программ, упражнений и машин переживают копию и синхронизацию', () => {
  const state = emptyState();
  const selected = ['program:abc', 'exercise:Жим штанги лёжа', 'machine:ddx-gantely'];
  state.settings.favorites = [...selected, 'exercise:Жим штанги лёжа', 'invalid', null, 'home:'];
  assert.deepEqual(readBackup(JSON.stringify(makeBackup(state))).settings.favorites, selected);
  const journal = newJournal();
  capture(journal, project(emptyState()), project(state));
  assert.deepEqual(materialize(localView(journal)).settings.favorites, selected);
});

test('старая копия не очищает существующие закладки', () => {
  const current = { favorites: ['home:full15'] };
  const legacy = { workouts: [], measurements: [] };
  assert.deepEqual(readBackup(legacy, current).settings.favorites, ['home:full15']);
});
