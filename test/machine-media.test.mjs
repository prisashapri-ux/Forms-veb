import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MACHINE_VIDEO } from '../src/machine-media.js';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const machines = JSON.parse(fs.readFileSync(path.join(root, 'src/gym-base.json'), 'utf8')).machines;
const catalogIds = new Set(machines.map((machine) => machine.id));

test('all mapped machine animations point to existing catalog entries and files', () => {
  assert.equal(Object.keys(MACHINE_VIDEO).length, 58);
  for (const [machineId, file] of Object.entries(MACHINE_VIDEO)) {
    assert.ok(catalogIds.has(machineId), `unknown catalog machine: ${machineId}`);
    assert.ok(fs.existsSync(path.join(root, 'src', file)), `missing animation file: ${file}`);
  }
});

test('catalog has 67 photographed cards and exactly 9 without a mapped animation', () => {
  assert.equal(machines.length, 67);
  assert.ok(machines.every((machine) => machine.photo), 'every machine card needs a photo');
  const missing = machines.filter((machine) => !MACHINE_VIDEO[machine.id]).map((machine) => machine.id);
  assert.equal(missing.length, 9);
  assert.deepEqual(missing, [
    'ddx-t-grif', 'ddx-velo-vert', 'ddx-velo-gorizont', 'ddx-begovaya-mech', 'ddx-grebnoy',
    'ddx-airbike', 'ddx-lyzhny', 'ddx-skillbike', 'ddx-saykl',
  ]);
});
