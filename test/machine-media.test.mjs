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
  assert.equal(Object.keys(MACHINE_VIDEO).length, machines.length);
  for (const [machineId, file] of Object.entries(MACHINE_VIDEO)) {
    assert.ok(catalogIds.has(machineId), `unknown catalog machine: ${machineId}`);
    assert.ok(fs.existsSync(path.join(root, 'src', file)), `missing animation file: ${file}`);
  }
});

test('all 67 catalog cards have a photo and a dedicated animation', () => {
  assert.equal(machines.length, 67);
  assert.ok(machines.every((machine) => machine.photo && MACHINE_VIDEO[machine.id]));
  assert.equal(new Set(Object.values(MACHINE_VIDEO)).size, machines.length);
});
