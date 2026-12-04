import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/logic.js';
import { materialize, project } from '../src/sync.js';

const date = '2026-11-28T12:00:00.000Z';
const strength = { name: 'Отжимания', sets: [{ weight: 0, reps: 8, isDone: true }] };
const cardio = { name: 'Кардио-тренажёр', sets: [
  { weight: 8, reps: 0, isDone: true },
  { weight: 6.5, reps: 1.25, isDone: true },
  { weight: 0, reps: 0, level: 5, isDone: true },
  { weight: 5, reps: 2.5, isDone: false },
] };
const groupOf = (name) => name === cardio.name ? 'cardio' : 'chest';

test('завершением считаются валидные записи, включая старый дневник без отметки времени', () => {
  const workout = { date, exercises: [strength] };
  assert.equal(L.isCompletedWorkout(workout, groupOf), true);
  assert.equal(L.isCompletedWorkout({ ...workout, startedAt: date }, groupOf), false);
  assert.equal(L.isCompletedWorkout({ ...workout, planned: true }, groupOf), false);
  assert.equal(L.isCompletedWorkout({ ...workout, finishedAt: date, exercises: [] }, groupOf), false);
  assert.equal(L.isCompletedWorkout({ ...workout, finishedAt: date, exercises: [{ name: strength.name, sets: [{ weight: 15, reps: 0, isDone: true }] }] }, groupOf), false);
  assert.equal(L.isCompletedWorkout({ ...workout, finishedAt: date, exercises: [{ name: strength.name, sets: [{ weight: 0, reps: 6, isWarmup: true, isDone: true }] }] }, groupOf), true);
});

test('рабочие подходы различают минуты и дробные километры кардио и целые повторы', () => {
  assert.deepEqual(L.workingSets(cardio, 'cardio'), cardio.sets.slice(0, 2));
  assert.deepEqual(L.workingSets({ name: 'Эллипс', sets: cardio.sets }), cardio.sets.slice(0, 2));
  assert.deepEqual(L.workingSets({ ...strength, sets: [{ weight: 15, reps: 2.5, isDone: true }] }, 'chest'), []);
  assert.deepEqual(L.workingSets(strength, 'chest'), strength.sets);
});

test('дробная дистанция своего кардиотренажёра переживает копию и проекцию синхронизации', () => {
  const state = L.emptyState();
  state.exercises.push({ name: cardio.name, group: 'cardio', isCustom: true });
  state.workouts.push({ id: 'cardio', date, finishedAt: date, title: 'Кардио', exercises: [cardio, strength] });
  const exported = L.makeBackup(state);
  const [cardioRow, strengthRow] = exported.workouts[0].exercises;
  // Старый формат iOS читает повторы как целое число. Веб-версия восстанавливает точные км.
  assert.deepEqual(cardioRow.sets.map(({ reps, distanceKm }) => [reps, distanceKm]), [[0, undefined], [1, 1.25], [0, undefined], [3, 2.5]]);
  assert.equal(strengthRow.sets[0].distanceKm, undefined);
  const backup = L.readBackup(JSON.stringify(exported));
  const synchronized = materialize(project(state));
  for (const restored of [backup, synchronized]) {
    assert.deepEqual(restored.workouts[0].exercises[0].sets.map(({ reps }) => reps), [0, 1.25, 0, 2.5]);
    assert.equal(L.workoutSetCount(restored.workouts[0], groupOf), 3);
  }
});

test('сводка исключает активные и пустые записи, сохраняя минуты кардио', () => {
  const complete = { date, finishedAt: date, exercises: [cardio] };
  const sessions = L.sessionsFrom([complete, { date, exercises: [] }, { date, startedAt: date, exercises: [strength] }], groupOf);
  assert.equal(sessions.length, 1);
  assert.deepEqual(sessions[0].exercises[0].sets.map(({ weight, reps }) => [weight, reps]), [[8, 0], [6.5, 1.25]]);
});

test('следующий день программы наступает после выполнения, а не после пустой записи', () => {
  const program = { id: 'p', days: [{}, {}] };
  const workout = { date, programID: 'p', programDay: 0, exercises: [strength] };
  assert.equal(L.nextDay(program, [{ ...workout, startedAt: date }], groupOf), 0);
  assert.equal(L.nextDay(program, [{ ...workout, finishedAt: date, exercises: [] }], groupOf), 0);
  assert.equal(L.nextDay(program, [workout], groupOf), 1);
});

test('силовой шаблон не подставляет секунды из домашней тренировки как повторы', () => {
  const program = { id: 'example', days: [{ title: 'Силовая', items: [{ exercise: 'Отжимания', sets: 1, reps: [8, 12] }] }] };
  const sets = [{ weight: 0, reps: 30, count: 12, isDone: true }];
  const date = '2026-01-15T12:00:00.000Z';
  const home = { id: 'timed', date, programID: 'home:example', finishedAt: date, exercises: [{ name: 'Отжимания', sets }] };
  const result = L.workoutFromProgram(program, 0, [home], () => 'chest', new Date('2026-01-16T12:00:00.000Z'));
  assert.deepEqual(result.exercises[0].sets, [{ weight: 0, reps: 8, isWarmup: false, isDone: false }]);
});

test('режим сигнала отдыха переносится в копию и в настройки синхронизации', () => {
  const state = L.emptyState();
  state.settings.restSignal = 'silent';
  const restored = L.readBackup(L.makeBackup(state));
  assert.equal(restored.settings.restSignal, 'silent');
  assert.equal(materialize(project(restored)).settings.restSignal, 'silent');
  assert.equal(L.readBackup({ workouts: [], measurements: [] }).settings.restSignal, 'both');
});
