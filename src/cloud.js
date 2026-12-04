import { createClient } from './vendor/supabase.mjs';
import { readAccountVault, writeAccountVault, deleteAccountVault } from './store.js';
import { deriveKey, seal, unseal } from './vault.js';
import { acknowledge, capture, deviceMedia, ingest, localView, materialize, newJournal, planImport,
  project, queueChange, resolveConflict, same, takeBatch } from './sync.js';

export class CloudError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

export function openCloud(config, status) {
  const catalogMachineIds = new Set(config.catalogMachineIds);
  const getProjection = (state) => project(state, { catalogMachineIds });
  const volatile = new Map();
  const pkce = `forma-pkce:${config.url}`;
  const storageKey = `forma-${crypto.randomUUID()}`;
  // Only the PKCE verifier survives a redirect. Auth tokens stay in memory.
  const pkceKey = (key) => key === storageKey + '-code-verifier' ? pkce : pkce + key.slice(storageKey.length);
  const storage = {
    getItem: (key) => key.endsWith('-code-verifier') ? sessionStorage.getItem(pkceKey(key)) : volatile.get(key) ?? null,
    setItem: (key, value) => key.endsWith('-code-verifier') ? sessionStorage.setItem(pkceKey(key), value) : volatile.set(key, value),
    removeItem: (key) => key.endsWith('-code-verifier') ? sessionStorage.removeItem(pkceKey(key)) : volatile.delete(key),
  };
  const client = createClient(config.url, config.key, {
    auth: { storage, storageKey, flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    global: {
      fetch: async (url, options) => {
        const controller = new AbortController();
        const parent = options?.signal;
        const abort = () => controller.abort();
        if (parent?.aborted) abort();
        else parent?.addEventListener('abort', abort, { once: true });
        const timeout = setTimeout(abort, 12000);
        try { return await fetch(url, { ...options, signal: controller.signal, cache: 'no-store' }); }
        finally { clearTimeout(timeout); parent?.removeEventListener('abort', abort); }
      },
    },
  });
  let current = null;
  let stopping = false;
  let passwordSetup = null;

  function accountKey(user) { return `forma-v1:${config.url}:${user.id}`; }
  function notify(account, state) { if (account === current) status.update(state); }

  async function requireMembership(user) {
    const membership = await client.from('forma_members').select('user_id').eq('user_id', user.id).maybeSingle();
    if (membership.error) throw new CloudError('network', 'Не удалось проверить доступ к Forma.');
    if (!membership.data) throw new CloudError('member', 'Этот аккаунт пока не допущен в Forma.');
  }

  async function signIn(email, password, previousPassword = '') {
    if (current || stopping) throw new CloudError('auth', 'Сначала закрой текущую сессию.');
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error || !data.user) throw new CloudError('auth', 'Не удалось войти. Проверь почту, пароль и подключение.');
    const id = accountKey(data.user);
    let unlock;
    try {
      await requireMembership(data.user);
      if (!navigator.locks || !crypto.subtle || !globalThis.indexedDB) throw new CloudError('browser', 'Для защищённого кеша нужен актуальный браузер с IndexedDB.');
      unlock = await new Promise((resolve, reject) => {
        navigator.locks.request(id, { ifAvailable: true }, (lock) => {
          if (!lock) return resolve(null);
          return new Promise((release) => resolve(release));
        }).catch(reject);
      });
      if (!unlock) throw new CloudError('locked', 'Дневник этого аккаунта уже открыт в другой вкладке.');
      const saved = await readAccountVault(id);
      let jar = {};
      if (saved) {
        try {
          const oldKey = await deriveKey(previousPassword || password, saved.salt);
          jar = JSON.parse(await unseal(oldKey, id, saved));
        } catch {
          throw new CloudError('vault', 'Введи прежний пароль для доступа к данным, сохранённым на этом устройстве.');
        }
      }
      const salt = saved && !previousPassword ? saved.salt : crypto.getRandomValues(new Uint8Array(16));
      const vaultKey = await deriveKey(password, salt);
      const journal = newJournal(jar.journal);
      const account = {
        user: { id: data.user.id, email: data.user.email }, unlock, journal, media: jar.media || {},
        workoutDrafts: jar.workoutDrafts || {},
        view: null, seenRevisions: new Map(), writes: Promise.resolve(true), timer: null, running: false, queued: false,
        persist() {
          // Encode synchronously before enqueuing so later edits cannot change this write.
          const json = JSON.stringify({
            journal: { cursor: journal.cursor, remote: [...journal.remote], pending: [...journal.pending] },
            media: account.media, workoutDrafts: account.workoutDrafts,
          });
          account.writes = account.writes.catch(() => false).then(async () => {
            try {
              const encrypted = await seal(vaultKey, id, json, salt);
              await writeAccountVault(id, encrypted);
              return true;
            } catch {
              if (current === account) status.storageError();
              return false;
            }
          });
          return account.writes;
        },
      };
      const initial = materialize(localView(journal), account.media, catalogMachineIds);
      account.view = getProjection(initial);
      account.seenRevisions = revisionsOf(journal);
      if (!(await account.persist())) throw new CloudError('storage', 'Не удалось сохранить защищённый кеш.');
      current = account;
      return initial;
    } catch (failure) {
      unlock?.();
      await client.auth.signOut({ scope: 'local' }).catch(() => {});
      throw failure;
    }
  }

  const requestSync = (delay = 0) => {
    const account = current;
    if (!account || stopping) return;
    clearTimeout(account.timer);
    account.timer = setTimeout(() => run(account), delay);
  };

  async function run(account) {
    if (account !== current || stopping) return;
    if (account.running) { account.queued = true; return; }
    const { journal } = account;
    if (!navigator.onLine) { notify(account, 'offline'); return; }
    account.running = true;
    let nextDelay = 60000;
    let allowRefresh = false;
    notify(account, 'syncing');
    try {
      const session = await client.auth.getSession();
      if (account !== current || stopping) return;
      if (!session.data.session) {
        if (session.error?.name === 'AuthRetryableFetchError') throw session.error;
        status.expired();
        return;
      }
      if (session.data.session.user.id !== account.user.id) { status.expired(); return; }
      const batch = takeBatch(journal);
      if (batch.length) {
        if (!(await account.persist()) || account !== current || stopping) return;
        const push = await client.rpc('forma_push', { operations: batch });
        if (account !== current || stopping) return;
        if (push.error) throw push.error;
        const revisions = new Map(push.data.map(({ id, revision }) => [id, revision]));
        for (const operation of batch) {
          if (!revisions.has(operation.id)) throw new CloudError('push', 'Сервер не подтвердил запись.');
          acknowledge(journal, operation, revisions.get(operation.id));
        }
        if (!(await account.persist()) || account !== current || stopping) return;
      }
      let rows;
      do {
        const pull = await client.from('forma_records').select('kind,record_id,revision,payload,change_seq')
          .gt('change_seq', journal.cursor).order('change_seq').limit(50);
        if (account !== current || stopping) return;
        if (pull.error) throw pull.error;
        rows = pull.data;
        ingest(journal, rows);
        if (rows.length && !(await account.persist())) return;
      } while (rows.length === 50 && account === current && !stopping);
      allowRefresh = true;
      const conflicts = [...journal.pending.values()].some((entry) => entry.conflict);
      const work = [...journal.pending.values()].some((entry) => !entry.conflict);
      if (work) nextDelay = 150;
      notify(account, conflicts ? 'conflict' : work ? 'pending' : 'synced');
    } catch (error) {
      if (account !== current || stopping) return;
      if (String(error?.code) === '42501' || String(error?.code) === 'PGRST301' || error?.status === 401) {
        status.expired();
        return;
      }
      nextDelay = 15000;
      notify(account, navigator.onLine ? 'error' : 'offline');
    } finally {
      account.running = false;
      if (account === current && !stopping) {
        if (allowRefresh) refreshView();
        const delay = account.queued ? Math.min(nextDelay, 150) : nextDelay;
        account.queued = false;
        requestSync(delay);
      }
    }
  }

  const revisionsOf = (journal) => new Map([...journal.remote].map(([id, value]) => [id, value.revision]));

  function refreshView() {
    const account = current;
    if (!account || account.invalid) return;
    const state = materialize(localView(account.journal), account.media, catalogMachineIds);
    const projected = getProjection(state);
    const unchanged = account.view.size === projected.size && [...projected].every(([id, record]) =>
      same(account.view.get(id)?.payload, record.payload));
    if (!unchanged && !status.canRender()) return;
    account.seenRevisions = revisionsOf(account.journal);
    if (unchanged) return;
    account.view = projected;
    status.records(state);
  }

  function save(state, { workoutDrafts } = {}) {
    const account = current;
    if (!account || stopping) return Promise.resolve(false);
    try {
      const projection = getProjection(state);
      capture(account.journal, account.view, projection, account.seenRevisions);
      account.invalid = false;
      account.view = projection;
      account.media = deviceMedia(state, account.media, catalogMachineIds);
      if (workoutDrafts) account.workoutDrafts = workoutDrafts;
      if (account.journal.pending.size) notify(account, navigator.onLine ? 'pending' : 'offline');
      const saved = account.persist();
      requestSync(800);
      return saved;
    } catch (error) {
      account.invalid = true;
      status.storageError(error?.message);
      return Promise.resolve(false);
    }
  }

  async function stop({ erase = false, signOut = true, forceLock = false } = {}) {
    const account = current;
    if (!account || stopping || (account.invalid && !erase && !forceLock)) return false;
    stopping = true;
    clearTimeout(account.timer);
    const safe = !account.invalid && await account.persist();
    if (!safe && !erase && !forceLock) { stopping = false; requestSync(); return false; }
    current = null;
    status.locked();
    try {
      if (erase) await deleteAccountVault(accountKey(account.user));
      if (signOut && navigator.onLine) await client.auth.signOut({ scope: 'local' });
    } finally { account.unlock(); stopping = false; }
    return safe;
  }

  async function sendRecovery(email) {
    const redirectTo = new URL(location.pathname, location.origin);
    redirectTo.searchParams.set('recovery', '1');
    const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: redirectTo.href });
    if (error?.status === 429 || error?.code === 'over_email_send_rate_limit') {
      throw new CloudError('recovery-rate-limit', 'Письмо для сброса уже запрашивали недавно. Подожди немного и попробуй снова.');
    }
    if (error) throw new CloudError('recovery', 'Не удалось запросить письмо. Повтори позже или обратись к администратору.');
  }
  async function acceptPasswordSession(user, kind) {
    try {
      if (!user) throw new CloudError('link', kind === 'invite'
        ? 'Приглашение недействительно или устарело. Обратись к администратору.'
        : 'Не удалось открыть ссылку. Запроси новую и открой её в той же вкладке.');
      await requireMembership(user);
      passwordSetup = kind;
    } catch (error) {
      await cancelPasswordSetup();
      if (kind === 'invite' && error.code === 'network') {
        throw new CloudError('network', 'Не удалось проверить доступ к Forma. Для повторной попытки попроси новое приглашение.');
      }
      throw error;
    }
  }
  async function beginRecovery(code, flowId) {
    const { data, error } = await client.auth.exchangeCodeForSession(code, { flowId });
    await acceptPasswordSession(!error && data.redirectType === 'recovery' ? data.user : null, 'recovery');
  }
  async function beginInvite(tokenHash) {
    const { data, error } = await client.auth.verifyOtp({ token_hash: tokenHash, type: 'invite' });
    await acceptPasswordSession(!error && data.session ? data.user : null, 'invite');
  }
  async function cancelPasswordSetup(scope = 'local') {
    passwordSetup = null;
    try {
      const { error } = await client.auth.signOut({ scope });
      if (error && scope === 'global') await client.auth.signOut({ scope: 'local' });
      return !error;
    } catch {
      return false;
    } finally {
      volatile.clear();
    }
  }
  async function finishPasswordSetup(password) {
    if (!passwordSetup) throw new CloudError('link', 'Ссылка для установки пароля недействительна.');
    const { error } = await client.auth.updateUser({ password });
    if (error) throw new CloudError('password', 'Не удалось сохранить пароль. Проверь требования к паролю или запроси новую ссылку.');
    return cancelPasswordSetup(passwordSetup === 'recovery' ? 'global' : 'local');
  }
  async function deleteAccount(password) {
    const account = current;
    if (!account) return false;
    const { error } = await client.functions.invoke('forma-delete-account', { body: { password, confirm: 'DELETE' } });
    if (error) throw new CloudError('delete', 'Не удалось удалить аккаунт. Проверь пароль и подключение или обратись к администратору.');
    return stop({ erase: true, signOut: false });
  }

  client.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT' && current && !stopping) setTimeout(() => { if (current && !stopping) status.expired(); }, 0);
  });
  return {
    invokeAI: async (body) => {
      if (!current || stopping) throw new CloudError('auth', 'Нужно войти в аккаунт.');
      const { data, error } = await client.functions.invoke('forma-ai', { body });
      if (error) throw new CloudError('ai', 'ИИ-тренер временно отключён.');
      return data;
    },
    signIn, sendRecovery, beginRecovery, beginInvite, finishPasswordSetup, cancelPasswordSetup,
    deleteAccount, stop, save, requestSync, refreshView,
    user: () => current?.user,
    workoutDrafts: () => current?.workoutDrafts || {},
    saveWorkoutDrafts(drafts, state) {
      if (state) return save(state, { workoutDrafts: drafts });
      if (!current || stopping) return Promise.resolve(false);
      current.workoutDrafts = drafts;
      return current.persist();
    },
    flush: () => current?.invalid ? Promise.resolve(false) : current?.writes || Promise.resolve(true),
    conflicts: () => current ? [...current.journal.pending].filter(([, entry]) => entry.conflict).map(([id, local]) =>
      ({ id, local, remote: current.journal.remote.get(id) })) : [],
    async resolve(id, keepLocal) {
      if (!current || !resolveConflict(current.journal, id, keepLocal)) return false;
      const saved = await current.persist();
      refreshView();
      requestSync();
      return saved;
    },
    preview: (records) => current ? planImport(current.journal, records) : null,
    async import(state, records) {
      const account = current;
      if (!account || stopping) return null;
      const journal = account.journal;
      const plan = planImport(journal, records);
      const oldPending = new Map(journal.pending);
      const oldMedia = account.media;
      for (const record of plan.added) queueChange(journal, record, record.payload);
      const importedMedia = deviceMedia(state, undefined, catalogMachineIds);
      account.media = {
        ...account.media, machines: { ...account.media.machines }, chats: { ...account.media.chats },
      };
      for (const record of plan.added) {
        const entry = record.kind === 'machine' ? 'machines' : record.kind === 'chat' ? 'chats' : null;
        if (entry && Object.hasOwn(importedMedia[entry], record.recordId)) account.media[entry][record.recordId] = importedMedia[entry][record.recordId];
      }
      if (!(await account.persist())) {
        journal.pending = oldPending;
        account.media = oldMedia;
        await account.persist();
        return null;
      }
      refreshView();
      requestSync();
      return plan;
    },
  };
}
