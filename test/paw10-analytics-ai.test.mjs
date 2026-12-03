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
