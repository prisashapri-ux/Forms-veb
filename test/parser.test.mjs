import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { InBodyError, parseDay, parsePdf, parsePhrases } from '../src/parser.js';

function reportPhrases(date, weight) {
  const phrase = (text, minX, midY) => ({ text, minX, maxX: minX + 50, midX: minX + 25, midY, height: 10 });
  return [phrase(`Дата ${date}`, 20, 30), ...(weight == null ? [] : [phrase('Вес', 20, 60), phrase(weight, 200, 60)]),
    phrase('Мышцы', 20, 90), phrase('34,8', 200, 90)];
}

test('отчёт без допустимого веса отклоняется до предпросмотра', () => {
  for (const weight of ['999', '19,9', null]) {
    assert.throws(() => parsePhrases(reportPhrases('28.11.2026', weight), 600), (error) => error instanceof InBodyError && /вес/i.test(error.message));
  }
  assert.equal(parsePhrases(reportPhrases('28.11.2026', '350'), 600).values.weight, 350);
});

test('даты в заголовке отчёта требуют настоящего календарного дня', () => {
  for (const day of ['31.11.2026', '29.02.26', '29.02.2100', '00.12.26']) {
    assert.equal(parseDay(day), null, day);
    assert.throws(() => parsePhrases(reportPhrases(day, '74,2'), 600), InBodyError);
  }
  assert.equal(parseDay('29.02.2000'), '2000-02-29');
  assert.equal(parsePhrases(reportPhrases('29.02.24', '74,2'), 600).date, '2024-02-29');
});

test('время берётся из строки даты отчёта только при наличии корректного времени', () => {
  assert.equal(parsePhrases(reportPhrases('28.11.2026 07:45', '74,2'), 600).time, '07:45');
  assert.equal(parsePhrases(reportPhrases('28.11.2026 27:45', '74,2'), 600).time, undefined);
  assert.equal(parsePhrases(reportPhrases('28.11.2026', '74,2'), 600).time, undefined);
});

// Пример отчёта с личными данными лежит только в приватном репозитории приложения.
const sample = new URL('../../FormaTests/sample_inbody.pdf', import.meta.url);
const has = fs.existsSync(sample);

test('разбор примера отчёта InBody', { skip: !has && 'нет sample_inbody.pdf' }, async () => {
  const buf = fs.readFileSync(sample);
  const r = await parsePdf(pdfjs, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  assert.equal(r.date, '2026-10-03');
  assert.equal(r.age, 25);
  assert.equal(r.heightCm, 169);
  assert.equal(r.values.score, 78);
  assert.equal(r.values.weight, 69);
  assert.deepEqual(r.ranges.weight, { min: 53.4, max: 72.2 });
  assert.equal(r.values.muscleMass, 31.3);
  assert.deepEqual(r.ranges.muscleMass, { min: 26.7, max: 32.7 });
  assert.equal(r.values.fatPercent, 19.8);
  assert.deepEqual(r.ranges.fatPercent, { min: 10, max: 20 });
  assert.equal(r.values.water, 40.7);
  assert.equal(r.values.protein, 11);
  assert.equal(r.values.bone, 3.56);
  assert.deepEqual(r.ranges.bone, { min: 3.27, max: 3.99 });
  assert.equal(r.values.visceralFat, 6);
  assert.deepEqual(r.ranges.visceralFat, { min: 7, max: 10 });
  assert.equal(r.values.bmi, 24.2);
  assert.equal(r.values.fatFreeMass, 55.3);
  assert.equal(r.values.bmr, 1565);
  assert.equal(r.values.fatMass, 13.7);
  assert.equal(r.dailyCalories, 2655);
  assert.equal(r.idealWeight, 65.1);
  assert.equal(r.toIdealWeight, -3.9);
  assert.equal(r.toIdealFat, -3.9);
  assert.equal(r.toIdealMuscle, 0);
  assert.deepEqual(r.history.map((h) => h.weight), [69.2, 68.2, 68.5, 69.1, 69]);
  assert.deepEqual(r.history.map((h) => h.muscleMass), [31.5, 31.3, 31.3, 31.1, 31.3]);
  assert.deepEqual(r.history.map((h) => h.fatPercent), [19.5, 18.9, 19.5, 20.2, 19.8]);
  assert.deepEqual(r.segmentMuscle.leftArm, { kg: 3.29, percent: 107.3, status: 'normal' });
  assert.deepEqual(r.segmentMuscle.rightArm, { kg: 3.35, percent: 109.2, status: 'normal' });
  assert.deepEqual(r.segmentMuscle.trunk, { kg: 26.09, percent: 106.6, status: 'normal' });
  assert.deepEqual(r.segmentMuscle.leftLeg, { kg: 8.04, percent: 94.2, status: 'normal' });
  assert.deepEqual(r.segmentMuscle.rightLeg, { kg: 7.97, percent: 93.4, status: 'normal' });
  assert.deepEqual(r.segmentFat.trunk, { kg: 7.4, percent: 186.55, status: 'above' });
  assert.deepEqual(r.segmentFat.leftLeg, { kg: 1.9, percent: 117.8, status: 'above' });
  assert.deepEqual(r.segmentFat.leftArm, { kg: 0.6, percent: 112.35, status: 'normal' });
});
