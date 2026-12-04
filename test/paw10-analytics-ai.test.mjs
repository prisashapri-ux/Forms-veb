import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseExercises } from '../src/ai.js';

test('ИИ: не показывает повреждённые команды и не превращает неверный перенос в новую запись', async () => {
  const result = parseExercises([
    'План остаётся прежним.',
    '[[workout {"replace":"plan1234","date":"2026-02-30","exercises":[{"name":"Тяга"}]}]]',
    '[[workout {"replace":"не id","date":"2026-12-05","exercises":[{"name":"Тяга"}]}]]',
    '[[workout повреждённая строка',
    '[[exercise не JSON]]',
  ].join('\n'));
  assert.deepEqual(result, { text: 'План остаётся прежним.', exercises: [], workouts: [] });
});

test('ИИ: новые проверки не меняют номера сохранённых предложений из старого чата', () => {
  const result = parseExercises([
    'Два предложения.',
    '[[workout {"date":"2026-04-31","exercises":[{"name":"Отжимания"}]}]]',
    '[[workout {"date":"2026-05-02","exercises":[{"name":"Приседания"}]}]]',
  ].join('\n'));
  assert.equal(result.workouts.length, 1);
  assert.equal(result.workouts[0].slot, 1);
  assert.equal(result.workouts[0].exercises[0].name, 'Приседания');
});
