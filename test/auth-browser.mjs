import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const { chromium } = await import(process.env.FORMA_PLAYWRIGHT_MODULE || 'playwright');
const base = new URL(process.argv[2]);
assert.ok(['127.0.0.1', 'localhost'].includes(base.hostname), 'Use an isolated local preview');
const output = process.argv[3];
if (output) await mkdir(output, { recursive: true });
const fakeOrigin = 'https://aaaaaaaaaaaaaaaaaaaa.supabase.co';
const user = { id: '04eb4914-8bfd-4f98-9e40-20925f1fb28e', email: 'pilot@example.invalid', aud: 'authenticated' };
const accessToken = [Buffer.from('{"alg":"HS256"}').toString('base64url'),
  Buffer.from(JSON.stringify({ sub: user.id, exp: Math.floor(Date.now() / 1000) + 300 })).toString('base64url'),
  'synthetic'].join('.');
const session = { user, access_token: accessToken, refresh_token: 'synthetic-refresh', expires_in: 300, token_type: 'bearer' };
const browser = await chromium.launch({ executablePath: process.env.FORMA_CHROMIUM || '/usr/bin/chromium' });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
const requests = [];
const checks = [];
const inviteTokens = new Set(['synthetic-invite-denied', 'synthetic-invite-admitted']);
let admit = true;
let globalLogoutFails = false;
const logoutScopes = [];

try {
  await context.route((url) => url.origin !== base.origin, async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== fakeOrigin) return route.abort();
    const request = route.request();
    const payload = request.postDataJSON() || {};
    if (url.pathname === '/auth/v1/recover') {
      requests.push({ ...payload, redirect: url.searchParams.get('redirect_to') });
      return route.fulfill({ json: {} });
    }
    if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'pkce') {
      const challenge = createHash('sha256').update(payload.code_verifier).digest('base64url');
      checks.push(challenge === requests.at(-1).code_challenge);
      return route.fulfill(checks.at(-1) ? { json: session } : { status: 400, json: { msg: 'Verifier mismatch' } });
    }
    if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password') return route.fulfill({ json: session });
    if (url.pathname === '/auth/v1/verify' && payload.type === 'invite') {
      return route.fulfill(inviteTokens.delete(payload.token_hash)
        ? { json: session }
        : { status: 400, json: { msg: 'Invite unavailable' } });
    }
    if (url.pathname === '/rest/v1/forma_members') {
      return route.fulfill({ json: admit ? [{ user_id: user.id }] : [] });
    }
    if (url.pathname === '/rest/v1/forma_records') return route.fulfill({ json: [] });
    if (url.pathname === '/auth/v1/user' && request.method() === 'PUT') {
      checks.push(payload.password === 'synthetic-passphrase');
      return route.fulfill({ json: user });
    }
    if (url.pathname === '/auth/v1/logout') {
      const scope = url.searchParams.get('scope');
      logoutScopes.push(scope);
      return route.fulfill(globalLogoutFails && scope === 'global'
        ? { status: 503, json: { msg: 'Synthetic logout outage' } }
        : { status: 204 });
    }
    return route.abort();
  });

  const page = await context.newPage();
  await page.goto(base.href);
  if (output) {
    await page.getByRole('heading', { name: 'Вход в Forma' }).waitFor();
    await page.screenshot({ path: join(output, 'light-auth-login.png') });
  }
  async function recover() {
    await page.getByRole('button', { name: 'Не помню пароль' }).click();
    await page.getByLabel('Электронная почта').fill(user.email);
    await page.getByRole('button', { name: 'Запросить письмо' }).click();
    await page.waitForFunction(() => !document.querySelector('#cloud-login button[type=submit]').disabled);
    const callback = new URL(requests.at(-1).redirect);
    callback.searchParams.set('code', 'synthetic-code');
    await page.goto(callback.href);
    await page.getByRole('heading', { name: 'Новый пароль' }).waitFor({ timeout: 5000 });
    assert.equal(new URL(page.url()).search, '');
    if (output && !globalLogoutFails) await page.screenshot({ path: join(output, 'light-auth-recovery.png') });
    await page.getByLabel('Новый пароль').fill('synthetic-passphrase');
    await page.getByRole('button', { name: 'Сменить пароль' }).click();
  }

  await recover();
  await page.getByText('Пароль обновлён. Войди с новым паролем.').waitFor();
  assert.deepEqual(checks, [true, true]);
  globalLogoutFails = true;
  await recover();
  await page.getByText('Пароль обновлён. Завершить сеансы на других устройствах не удалось.').waitFor({ timeout: 5000 });
  assert.deepEqual(logoutScopes, ['global', 'global', 'local']);

  const invite = (tokenHash) => {
    const url = new URL(base.href);
    url.hash = new URLSearchParams({ type: 'invite', token_hash: tokenHash });
    return url.href;
  };
  admit = false;
  await page.goto(invite('synthetic-invite-denied'));
  await page.getByText('Этот аккаунт пока не допущен в Forma.').waitFor({ timeout: 5000 });
  admit = true;
  await page.goto(invite('synthetic-invite-denied'));
  await page.getByText('Приглашение недействительно или устарело. Обратись к администратору.').waitFor({ timeout: 5000 });
  await page.goto(invite('synthetic-invite-admitted'));
  await page.getByRole('heading', { name: 'Активация приглашения' }).waitFor({ timeout: 5000 });
  assert.equal(new URL(page.url()).hash, '');
  if (output) {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.screenshot({ path: join(output, 'dark-auth-invite.png') });
  }
  await page.getByLabel('Новый пароль').fill('synthetic-passphrase');
  await page.getByRole('button', { name: 'Задать пароль' }).click();
  await page.getByText('Пароль задан. Войди в Forma.').waitFor();
  assert.deepEqual(checks, [true, true, true, true, true]);

  const vaultId = `forma-v1:${fakeOrigin}:${user.id}`;
  const password = 'synthetic-passphrase';
  const draftTitle = 'Синтетический черновик в защищённом кеше';
  await page.addInitScript((id) => {
    window.testVaultWrites = [];
    const originalPut = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      const request = originalPut.call(this, value, key);
      if (key === id) this.transaction.addEventListener('complete', () => window.testVaultWrites.push(value), { once: true });
      return request;
    };
  }, vaultId);
  async function signInBuilder() {
    await page.getByLabel('Электронная почта').fill(user.email);
    await page.getByLabel('Пароль', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Войти', exact: true }).click();
    await page.getByLabel('Название шаблона', { exact: true }).waitFor();
  }
  await page.goto(new URL('#build-gym', base).href);
  await page.reload();
  await signInBuilder();
  await page.getByLabel('Название шаблона', { exact: true }).fill(draftTitle);
  await page.getByRole('button', { name: 'Добавить упражнение' }).click();
  await page.getByRole('searchbox', { name: 'Найти упражнение' }).fill('Отжимания');
  await page.locator('[data-pick="Отжимания"]').click();
  await page.waitForFunction(() => window.testVaultWrites.length >= 3);
  await page.reload();
  await signInBuilder();
  assert.equal(await page.getByLabel('Название шаблона', { exact: true }).inputValue(), draftTitle);
  await page.getByText('Отжимания', { exact: true }).waitFor();
  await page.locator('main [data-act="b-save"]').click();
  await page.waitForFunction(() => window.testVaultWrites.length >= 2);
  const saved = await page.evaluate(async ({ id, secret, title }) => {
    const { deriveKey, unseal } = await import('./vault.js');
    const snapshots = window.testVaultWrites;
    const key = await deriveKey(secret, snapshots[0].salt);
    return Promise.all(snapshots.map(async (value) => {
      const { journal, workoutDrafts } = JSON.parse(await unseal(key, id, value));
      return {
        draft: workoutDrafts.gym?.t.title === title,
        template: journal.pending.some(([, entry]) => entry.kind === 'template' && entry.payload?.title === title),
      };
    }));
  }, { id: vaultId, secret: password, title: draftTitle });
  assert.ok(saved.every(({ draft, template }) => draft || template), 'Saving a template removed the only copy of the draft');
  assert.ok(saved.some(({ draft, template }) => !draft && template), 'The template and draft removal were not saved together');
  console.log('PASS mocked Auth: recovery, password reset, logout failure, membership and invites, callback cleanup, encrypted workout draft persistence');
} finally {
  await browser.close();
}
