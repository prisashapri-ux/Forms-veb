// Хранение данных в браузере: IndexedDB, запасной вариант localStorage.
// Сервера нет: всё остаётся на этом устройстве, переносится резервной копией.

const DB_NAME = 'forma';
const STORE = 'kv';
const KEY = 'state';
const LS_KEY = 'forma-state';

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in globalThis)) return reject(new Error('no idb'));
    // На некоторых iPhone открытие базы зависает без ответа: через 3 секунды уходим на localStorage.
    const t = setTimeout(() => { dbPromise = null; reject(new Error('idb timeout')); }, 3000);
    let req;
    try { req = indexedDB.open(DB_NAME, 1); } catch (e) { clearTimeout(t); return reject(e); }
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => { clearTimeout(t); resolve(req.result); };
    req.onerror = () => { clearTimeout(t); reject(req.error); };
  });
  return dbPromise;
}

function idb(mode, fn) {
  return openDb().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }));
}

// The account vault is ciphertext only and has no localStorage fallback.
export const readAccountVault = (id) => idb('readonly', (s) => s.get(id));
export const writeAccountVault = (id, value) => idb('readwrite', (s) => s.put(value, id));
export const deleteAccountVault = (id) => idb('readwrite', (s) => s.delete(id));

export async function loadState() {
  // Эта копия существует только после неудачной записи в IndexedDB.
  // Она новее прежнего состояния в базе; успешная запись удаляет её.
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* перейдём на IndexedDB */ }
  try {
    const v = await idb('readonly', (s) => s.get(KEY));
    if (v) return v;
  } catch { /* перейдём на localStorage */ }
  return null;
}

let timer = null;
let pending = null;
let writes = Promise.resolve(true);

async function write(state) {
  try {
    await idb('readwrite', (s) => s.put(state, KEY));
    try { localStorage.removeItem(LS_KEY); } catch { /* ignore */ }
    return true;
  } catch {
    // В localStorage мало места (около 5 МБ): фото тренажёров из встроенной базы не пишем, они подтянутся заново с сайта.
    const lite = { ...state, settings: { ...state.settings, gymBase: '' }, machines: (state.machines || []).map((m) => (String(m.id).startsWith('ddx-') ? { ...m, photo: null } : m)) };
    try { localStorage.setItem(LS_KEY, JSON.stringify(lite)); return true; } catch { notifyFail(); return false; }
  }
}

let failNotified = 0;
function notifyFail() {
  if (Date.now() - failNotified < 60000) return;
  failNotified = Date.now();
  globalThis.dispatchEvent?.(new Event('forma-save-failed'));
}

const SNAP = 'before-restore';
/** Копия данных перед восстановлением из файла, чтобы можно было вернуть как было. */
export async function saveSnapshot(state) {
  try { await idb('readwrite', (s) => s.put({ at: new Date().toISOString(), state }, SNAP)); return true; } catch { return false; }
}
export async function loadSnapshot() {
  try { return (await idb('readonly', (s) => s.get(SNAP))) || null; } catch { return null; }
}
export async function dropSnapshot() {
  try { await idb('readwrite', (s) => s.delete(SNAP)); } catch { /* ignore */ }
}

/** Сохраняет с задержкой, чтобы не писать на каждое нажатие клавиши. */
export function saveState(state) {
  pending = state;
  clearTimeout(timer);
  timer = setTimeout(flush, 400);
}

export function flush() {
  clearTimeout(timer);
  if (!pending) return writes;
  const s = pending;
  pending = null;
  // Последовательные записи не смогут перезаписать новое состояние старым.
  writes = writes.catch(() => false).then(() => write(s));
  return writes;
}

/** Замена разрешена только после подтверждённой записи снимка и нового состояния. */
export async function replaceStateWithSnapshot(current, next) {
  saveState(current);
  if (!(await flush())) return false;
  if (!(await saveSnapshot(current))) return false;
  saveState(next);
  if (await flush()) return true;
  // Не сообщаем об успешном восстановлении; сохраняем снимок для повторной попытки.
  return false;
}

export async function clearState() {
  pending = null;
  clearTimeout(timer);
  await writes;
  try { await idb('readwrite', (s) => s.delete(KEY)); } catch { /* ignore */ }
  try { localStorage.removeItem(LS_KEY); } catch { /* ignore */ }
}

/** Просит браузер не удалять данные при нехватке места. */
export async function persist() {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true;
    return (await navigator.storage?.persist?.()) || false;
  } catch {
    return false;
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  addEventListener('pagehide', () => flush());
}

