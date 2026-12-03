import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/logic.js';

test('поиск по каталогу принимает е и ё в обоих регистрах и в составном запросе', () => {
  for (const query of ['ТРЕНАЖЕР', 'тренажёр', '  НОСКИ   подъем  ']) {
    assert.equal(L.matchesCatalogQuery('Тренажёр · Подъём на носки', query), true);
  }
  assert.equal(L.matchesCatalogQuery('Тренажёр · Подъём на носки', 'подъем штанги'), false);
});

test('подтверждённые тип и производитель оборудования сохраняются при обмене файлами', () => {
  const json = L.machinesFile([{ id: 'synthetic', name: 'Блочная тяга', type: '  Блочный  ', brand: '  Пример  ' }]);
  const [machine] = L.mergeMachines([], json).machines;
  assert.equal(machine.type, 'Блочный');
  assert.equal(machine.brand, 'Пример');
  const [legacy] = L.machinesFile([{ id: 'legacy', name: 'Гантели' }]).machines;
  assert.equal(legacy.type, undefined);
  assert.equal(legacy.brand, undefined);
});

test('невыполненные подходы не попадают в статистику и сводку ИИ', () => {
  const e = { name: 'Жим', sets: [{ weight: 50, reps: 10, isDone: true }, { weight: 80, reps: 10, isDone: false }] };
  const w = { date: '2026-11-01T12:00:00Z', exercises: [e] };
  assert.equal(L.workoutVolume(w), 500);
  assert.equal(L.workoutSetCount(w), 1);
  assert.equal(L.sessionsFrom([w], () => 'chest')[0].exercises[0].sets.length, 1);
  assert.equal(L.sessionsFrom([{ ...w, planned: true }], () => 'chest').length, 0);
  assert.equal(L.sessionsFrom([{ ...w, exercises: [{ ...e, sets: [e.sets[1]] }] }], () => 'chest').length, 0);
});

test('прогрессия не повышает все веса по одному подходу', () => {
  const sets = [{ weight: 50, reps: 12 }, { weight: 40, reps: 8 }, { weight: 80, reps: 12, isDone: false }];
  const p = L.suggest(sets, 'Жим', 'chest', [8, 12]);
  assert.deepEqual(p.sets.map(s => s.weight), [50, 40]);
  assert.deepEqual(p.sets.map(s => s.reps), [12, 9]);
});

test('план не двигает программу вперёд', () => {
  const p = { id: 'p', days: [{}, {}] };
  assert.equal(L.nextDay(p, [{ programID: 'p', programDay: 0, date: '2026-11-20', planned: true }]), 0);
});

test('копия сохраняет пользовательские настройки и календарный день независимо от часового пояса', () => {
  const oldTZ = process.env.TZ;
  try {
    process.env.TZ = 'Europe/Moscow';
    const s = L.emptyState();
    s.settings = { ...s.settings, restSeconds: 90, nutritionGoal: 'gain', activeProgram: 'split3' };
    s.measurements = [{ day: '2026-11-19', values: { weight: 70 } }];
    const b = L.makeBackup(s);
    process.env.TZ = 'America/New_York';
    const back = L.readBackup(b);
    assert.equal(back.measurements[0].day, '2026-11-19');
    assert.equal(back.settings.restSeconds, 90);
    assert.equal(back.settings.nutritionGoal, 'gain');
    assert.equal(back.settings.activeProgram, 'split3');
    assert.equal(L.readBackup({ version: 2, measurements: [], workouts: [] }, s.settings).settings.restSeconds, 90);
  } finally { if (oldTZ === undefined) delete process.env.TZ; else process.env.TZ = oldTZ; }
});

test('копия переносит историю ИИ, миниатюры и связи с тренировками, но не ключ API', () => {
  const s = L.emptyState();
  s.workouts.push({ id: 'workout123', date: '2026-11-19T09:00:00Z', title: 'Тест', exercises: [] });
  s.aiChats = [{ id: 'chat123', title: 'Вопрос', created: 100, updated: 200, msgs: [
    { role: 'user', text: 'Тест', thumb: 'data:image/jpeg;base64,YQ==', image: 'data:image/jpeg;base64,Yg==' },
    { role: 'assistant', text: 'Ответ', model: 'think', planned: {0:'workout123'} },
  ] }];
  s.settings.apiKey = 'test-secret';
  const b = L.makeBackup(s);
  assert.equal(b.aiChats[0].msgs[0].image, undefined);
  assert.equal(b.aiChats[0].msgs[0].thumb, s.aiChats[0].msgs[0].thumb);
  assert.ok(!JSON.stringify(b).includes('test-secret'));
  const back = L.readBackup(JSON.stringify(b));
  assert.equal(back.aiChats[0].msgs[1].text, 'Ответ');
  assert.equal(back.aiChats[0].msgs[1].planned[0], back.workouts[0].id);
  assert.equal(L.readBackup({ version:2, measurements:[], workouts:[] }, {}, s.aiChats).aiChats.length, 1);
});

test('демо разрешено с упражнениями из базы зала, но блокируется пользовательскими данными', () => {
  const s = L.emptyState();
  const machine = { exercise: 'Тяга блока', exercises: [{ name: 'Жим в тренажёре' }] };
  s.exercises.push({ name: 'Тяга блока', group: 'back', isCustom: true, note: '' });
  s.exercises.push({ name: 'Жим в тренажёре', group: 'chest', isCustom: true, note: '' });
  assert.equal(L.canLoadDemo(s, [machine]), true);
  assert.equal(L.canLoadDemo(s, []), false);
  s.exercises[0].note = 'мой вес';
  assert.equal(L.canLoadDemo(s, [machine]), false);
  s.exercises[0].note = '';
  s.food.push({ id: 'synthetic-food' });
  assert.equal(L.canLoadDemo(s, [machine]), false);
});
