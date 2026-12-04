import { emptyState, cleanChats, cleanFavorites, cleanMachine, cleanTemplate, foodDetails, isMeasurementTime, readBackup, validRestSignal, validTheme, GOALS } from './logic.js';

const groups = [
  ['workouts', 'workout', 'id'], ['measurements', 'measurement', 'day'], ['food', 'food', 'id'],
  ['templates', 'template', 'id'], ['machines', 'machine', 'id'], ['aiChats', 'chat', 'id'],
  ['exercises', 'exercise', 'name'],
];
const settings = Object.keys(emptyState().settings).concat('theme', 'tourDone');
const defaults = new Map(emptyState().exercises.map((exercise) => [exercise.name, exercise.group]));
const list = (value) => Array.isArray(value) ? value : [];
const key = (kind, recordId) => JSON.stringify([kind, recordId]);
const utf8 = new TextEncoder();
const compare = (a, b) => a < b ? -1 : Number(a > b);
const ordered = (value) => {
  if (Array.isArray(value)) return value.map(ordered);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map((k) => [k, ordered(value[k])]));
};
export const same = (a, b) => a === b || JSON.stringify(ordered(a)) === JSON.stringify(ordered(b));
export const recordLimit = 115000;
export const backupLimit = 20 * 1024 * 1024;

function cleanSetting(id, value) {
  if (id === 'favorites') return cleanFavorites(value);
  if (id === 'restSignal') return validRestSignal(value) ? value : undefined;
  if (id === 'activeProgram') return typeof value === 'string' && value.length <= 150 ? value : null;
  if (id === 'nutritionGoal') return Object.hasOwn(GOALS, value) ? value : null;
  if (id === 'restSeconds') return Number.isInteger(value) && value >= 1 && value <= 3600 ? value : 120;
  if (id === 'theme') return validTheme(value) ? value : undefined;
  if (id === 'palette') return ['premium', 'energy', 'balance'].includes(value) ? value : 'premium';
  if (id === 'tourDone') return typeof value === 'boolean' || typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : undefined;
}

// Keep only fields the application understands. Photos stay on the device or in an explicit backup.
const isCatalogMachine = (id, ids) => id.startsWith('ddx-') || ids?.has(id);

function cleanPayload(kind, id, value, catalogMachineIds) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  if (kind === 'machine') {
    const result = cleanMachine({ ...value, id, photo: null });
    if (!result || result.id !== id) return null;
    if (!isCatalogMachine(id, catalogMachineIds)) return result;
    const { adjust, settings: description, bar, barMode } = result;
    if (!description && !bar && !Object.values(adjust || {}).some(Boolean)) return null;
    return { ...result, adjust, settings: description, bar, barMode, photo: null, created: 0 };
  }
  if (kind === 'chat') {
    const [chat] = cleanChats([{ ...value, id }]);
    if (!chat) return null;
    chat.msgs = chat.msgs.map(({ thumb, ...message }) => message);
    return chat;
  }
  if (kind === 'template') {
    const template = cleanTemplate({ ...value, id });
    return template?.id === id ? template : null;
  }
  if (kind === 'workout') {
    if (!Array.isArray(value.exercises) || !/^[-\w]{1,100}$/.test(id) || Number.isNaN(Date.parse(value.date))) return null;
    const { date, startedAt, finishedAt, planned, programID, programDay, durationMinutes, title, note } = value;
    const exercises = value.exercises.filter((e) => typeof e?.name === 'string').map(({ name, sets }) => ({
      name, sets: list(sets).filter((s) => s && typeof s === 'object').map(({ weight, reps, level, isDone, isWarmup, calories, count }) => ({
        weight: Number.isFinite(weight) ? weight : 0, reps: Number.isFinite(reps) ? reps : 0,
        ...(Number.isFinite(level) ? { level } : {}), ...(Number.isFinite(calories) ? { calories } : {}), ...(Number.isFinite(count) ? { count } : {}),
        ...(typeof isDone === 'boolean' ? { isDone } : {}), isWarmup: isWarmup === true,
      })),
    }));
    return { id, date, title: typeof title === 'string' ? title : 'Тренировка', note: typeof note === 'string' ? note : '',
      startedAt: typeof startedAt === 'string' ? startedAt : undefined, finishedAt: typeof finishedAt === 'string' ? finishedAt : null,
      planned: planned === true || undefined, programID: typeof programID === 'string' ? programID : null,
      programDay: Number.isInteger(programDay) ? programDay : null, durationMinutes: Number.isFinite(durationMinutes) ? durationMinutes : null, exercises };
  }
  if (kind === 'food') {
    const { date, title, protein, kcal } = value;
    if (!/^[-\w]{1,100}$/.test(id) || Number.isNaN(Date.parse(date)) || typeof title !== 'string' || !Number.isFinite(protein) || !Number.isFinite(kcal)) return null;
    return { id, date, title, protein, kcal, ...foodDetails(value) };
  }
  if (kind === 'measurement') {
    const { values, dailyCalories, idealWeight, toIdealWeight, toIdealFat, toIdealMuscle, age, heightCm, ranges,
      segmentMuscle, segmentFat, conditions, source, isPartial } = value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(id) || !values || typeof values !== 'object' || Array.isArray(values)) return null;
    return { day: id, ...(isMeasurementTime(value.time) ? { time: value.time } : {}), values, dailyCalories, idealWeight, toIdealWeight, toIdealFat, toIdealMuscle, age, heightCm,
      ranges, segmentMuscle, segmentFat, conditions, source, isPartial: !!isPartial };
  }
  if (kind === 'exercise') {
    const { group, note } = value;
    return { name: id, group: typeof group === 'string' ? group : 'other', note: typeof note === 'string' ? note : '', isCustom: !defaults.has(id) };
  }
  if (kind === 'setting') {
    const setting = cleanSetting(id, value.value);
    return setting === undefined ? null : { value: setting };
  }
  return null;
}

export function project(state, { catalogMachineIds } = {}) {
  const result = new Map();
  function add(kind, id, value) {
    if (typeof id !== 'string' || !id || id.length > 256) throw new Error('У записи недопустимый идентификатор.');
    const payload = cleanPayload(kind, id, value, catalogMachineIds);
    if (!payload) return;
    const k = key(kind, id);
    if (result.has(k)) throw new Error('Найдено несколько записей с одинаковым идентификатором.');
    if (utf8.encode(JSON.stringify(payload)).length > recordLimit) throw new Error('Запись слишком большая для синхронизации. Сохрани её в резервной копии.');
    result.set(k, { kind, recordId: id, payload });
  }
  const machineExercises = new Set(list(state.machines).filter((m) => isCatalogMachine(m.id, catalogMachineIds)).flatMap((m) => [m.exercise, ...list(m.exercises).map((e) => e.name)]));
  if (!state.demo) for (const [prop, kind, id] of groups) {
    for (const item of list(state[prop])) {
      if (kind === 'exercise' && !item.note && (defaults.get(item.name) === item.group || machineExercises.has(item.name))) continue;
      add(kind, item[id], item);
    }
  }
  for (const id of settings) {
    if (state.demo && id === 'activeProgram') continue;
    const value = cleanSetting(id, state.settings?.[id]);
    if (value === undefined || same(value, emptyState().settings[id])) continue;
    add('setting', id, { value });
  }
  return result;
}

export function deviceMedia(state, previous = {}, catalogMachineIds) {
  if (state.demo) return previous;
  return {
    machines: Object.fromEntries(list(state.machines).filter((m) => !isCatalogMachine(m.id, catalogMachineIds) && m.photo).map((m) => [m.id, m.photo])),
    chats: Object.fromEntries(cleanChats(state.aiChats).map((c) => [c.id, c.msgs.map(({ thumb, role, text }) => thumb ? { thumb, role, text } : null)]).filter(([, photos]) => photos.some(Boolean))),
    settings: { lastBackup: state.settings.lastBackup },
  };
}

export function materialize(records, media = {}, catalogMachineIds) {
  const state = emptyState();
  state.settings = { ...state.settings, ...media.settings };
  const properties = new Map(groups.map(([prop, kind]) => [kind, prop]));
  for (const { kind, recordId, payload } of records.values()) {
    const value = cleanPayload(kind, recordId, payload, catalogMachineIds);
    if (!value) continue;
    if (kind === 'setting') state.settings[recordId] = value.value;
    else if (kind === 'exercise' && defaults.has(recordId)) Object.assign(state.exercises.find((e) => e.name === recordId), value);
    else {
      if (kind === 'machine' && Object.hasOwn(media.machines || {}, recordId)) value.photo = media.machines[recordId];
      if (kind === 'chat' && Object.hasOwn(media.chats || {}, recordId)) {
        value.msgs.forEach((m, i) => {
          // Bind a photo to the corresponding original message, even after a remote edit.
          const photo = media.chats[recordId][i];
          if (m.hadPhoto && photo?.role === m.role && photo?.text === m.text) m.thumb = photo.thumb;
        });
      }
      state[properties.get(kind)].push(value);
    }
  }
  state.measurements.sort((a, b) => compare(a.day, b.day));
  state.workouts.sort((a, b) => compare(a.date, b.date));
  return state;
}

export function newJournal(saved = {}) {
  return { cursor: saved.cursor || 0, remote: new Map(saved.remote), pending: new Map(saved.pending) };
}

export function localView(journal) {
  const result = new Map(journal.remote);
  for (const [id, entry] of journal.pending) {
    result.set(id, { ...entry, payload: Object.hasOwn(entry, 'next') ? entry.next : entry.payload });
  }
  return result;
}

export function queueChange(journal, record, payload, expectedBase) {
  const id = key(record.kind, record.recordId);
  const old = journal.pending.get(id);
  const remote = journal.remote.get(id);
  if (old?.sent && !old.conflict) {
    if (same(payload, old.payload)) {
      const { next, ...retry } = old;
      journal.pending.set(id, retry);
    } else journal.pending.set(id, { ...old, next: payload });
  } else if (same(payload, remote?.payload ?? null)) {
    journal.pending.delete(id);
  } else {
    journal.pending.set(id, { id: crypto.randomUUID(), kind: record.kind, recordId: record.recordId,
      base: old?.base ?? expectedBase ?? remote?.revision ?? 0, payload, ...(old?.conflict ? { conflict: true } : {}) });
  }
}

export function capture(journal, previous, next, seenRevisions) {
  for (const [id, record] of next) {
    if (!same(previous.get(id)?.payload, record.payload)) queueChange(journal, record, record.payload, seenRevisions?.get(id) ?? (seenRevisions ? 0 : undefined));
  }
  for (const [id, record] of previous) {
    if (!next.has(id)) queueChange(journal, record, null, seenRevisions?.get(id) ?? (seenRevisions ? 0 : undefined));
  }
}

export function ingest(journal, rows) {
  for (const { kind, record_id: recordId, payload, revision, change_seq: cursor } of rows) {
    const id = key(kind, recordId);
    if (revision > (journal.remote.get(id)?.revision || 0)) journal.remote.set(id, { kind, recordId, payload, revision });
    journal.cursor = Math.max(journal.cursor, cursor);
  }
}

export function takeBatch(journal) {
  const batch = [];
  let bytes = 0;
  const pending = [...journal.pending.values()].filter((entry) => !entry.conflict).sort((a, b) => Number(!!b.sent) - Number(!!a.sent));
  for (const entry of pending) {
    if (batch.length === 20) break;
    const { id, kind, recordId, base, payload } = entry;
    const operation = { id, kind, recordId, base, payload };
    bytes += utf8.encode(JSON.stringify(operation)).length;
    if (bytes > 360000) break;
    batch.push(operation);
    journal.pending.set(key(kind, recordId), { ...entry, sent: true });
  }
  return batch;
}

export function acknowledge(journal, operation, revision) {
  const { kind, recordId, payload } = operation;
  const id = key(kind, recordId);
  const entry = journal.pending.get(id);
  if (entry?.id !== operation.id) return;
  journal.pending.delete(id);
  const desired = Object.hasOwn(entry, 'next') ? entry.next : payload;
  if (revision === null) {
    journal.pending.set(id, { ...operation, payload: desired, conflict: true });
    return;
  }
  if (revision > (journal.remote.get(id)?.revision || 0)) journal.remote.set(id, { kind, recordId, payload, revision });
  if (!same(desired, payload)) queueChange(journal, operation, desired);
}

export function resolveConflict(journal, id, keepLocal) {
  const entry = journal.pending.get(id);
  if (!entry?.conflict) return false;
  journal.pending.delete(id);
  if (keepLocal) queueChange(journal, entry, entry.payload);
  return true;
}

export function planImport(journal, records) {
  const local = localView(journal);
  const added = [], differences = [];
  let identical = 0;
  for (const [id, record] of records) {
    if (!local.has(id)) added.push(record);
    else if (same(local.get(id).payload, record.payload)) identical++;
    else differences.push(record);
  }
  return { added, identical, differences };
}

export async function readStableBackup(raw) {
  if (typeof raw !== 'string' || utf8.encode(raw).length > backupLimit) throw new Error('Размер файла превышает 20 МБ.');
  const json = JSON.parse(raw);
  if (!json || typeof json !== 'object' || (json.version !== undefined && ![1, 2].includes(json.version))) throw new Error('Формат копии не поддерживается.');
  for (const prop of ['workouts', 'measurements', 'food', 'templates', 'machines', 'aiChats', 'exercises']) {
    if (json[prop] === undefined && !['workouts', 'measurements'].includes(prop)) continue;
    if (!Array.isArray(json[prop]) || json[prop].length > 5000 || json[prop].some((x) => !x || typeof x !== 'object' || Array.isArray(x))) {
      throw new Error('В копии повреждён или слишком велик список записей.');
    }
  }
  for (const prop of ['workouts', 'food', 'templates', 'machines']) {
    const seen = new Set();
    const occurrences = new Map();
    for (const item of json[prop] || []) {
      const maxId = ['templates', 'machines'].includes(prop) ? 40 : 100;
      if (typeof item.id === 'string' && /^[-\w]+$/.test(item.id) && item.id.length <= maxId && !seen.has(item.id)) {
        seen.add(item.id);
        continue;
      }
      const { id, ...value } = item;
      const fingerprint = JSON.stringify(ordered(value));
      const index = occurrences.get(fingerprint) || 0;
      occurrences.set(fingerprint, index + 1);
      const digest = await crypto.subtle.digest('SHA-256', utf8.encode(JSON.stringify([prop, fingerprint, index])));
      item.id = 'import-' + Array.from(new Uint8Array(digest).slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
      if (seen.has(item.id)) throw new Error('В копии повторяется идентификатор записи.');
      seen.add(item.id);
    }
  }
  const state = readBackup(json);
  for (const prop of ['workouts', 'measurements', 'food', 'templates', 'machines', 'aiChats']) {
    if (json[prop] && json[prop].length !== state[prop].length) throw new Error('В копии есть повреждённые записи. Импорт отменён.');
  }
  return state;
}
