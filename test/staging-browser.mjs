import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { join, extname } from 'node:path';

const { chromium } = await import(process.env.FORMA_PLAYWRIGHT_MODULE || 'playwright');
const [a, b] = JSON.parse(await readFile(process.argv[2], 'utf8'));
assert.equal(a.email, 'forma-paw10-a@example.com');
assert.equal(b.email, 'forma-paw10-b@example.com');
const audience = 'https://gvnaehkyymirjyhfroga.supabase.co';
assert.equal(process.env.FORMA_SUPABASE_URL, audience);
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const config = await readFile(join(dist, 'cloud-config.js'), 'utf8');
assert.ok(config.includes(audience));
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4' };
let versionBump = false;
const server = createServer((request, response) => {
  const name = new URL(request.url, 'http://localhost').pathname;
  const file = join(dist, name === '/' ? 'index.html' : name);
  if (!file.startsWith(dist)) { response.writeHead(404).end(); return; }
  try {
    if (!statSync(file).isFile()) throw Error();
    response.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
    if (name === '/sw.js' && versionBump) {
      readFile(file, 'utf8').then((contents) => response.end(contents.replace(/const VERSION = '(forma-[a-f0-9]+)'/, "const VERSION = '$1-test'")));
    } else createReadStream(file).pipe(response);
  } catch { response.writeHead(404).end(); }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.FORMA_CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] });
const first = await browser.newContext(), second = await browser.newContext();
const page = await first.newPage(), device = await second.newPage();
const errors = [];
const statuses = [];
for (const tab of [page, device]) {
  tab.on('pageerror', (error) => errors.push(error.message));
  tab.on('response', (response) => { const url = new URL(response.url()); if (url.origin === audience) statuses.push([url.pathname, response.status()]); });
  tab.route((url) => ![base.slice(0, -1), audience].includes(url.origin), (route) => route.abort());
}
const max = { timeout: 12000 };
const tag = crypto.randomUUID().slice(0, 8);
const food = `PAW-10 offline ${tag}`;
const workout = `PAW-10 workout ${tag}`;
const chat = `PAW-10 chat ${tag}`;
const notes = `Изменение офлайн ${tag}`;
const today = new Date();
const measurementDate = new Date(Date.UTC(2040, 0, 1) + (parseInt(tag, 16) % 18000) * 86400000);
const day = measurementDate.toISOString().slice(0, 10);
const id = 'staging-' + tag;
const copy = { version: 2, workouts: [{ id, title: workout, date: today.toISOString(),
  exercises: [{ exerciseName: 'Жим штанги лёжа', sets: [{ weight: 52, reps: 8, isDone: true }] }] }],
  measurements: [{ day: measurementDate.toISOString(), localDay: day, values: { weight: 74, muscleMass: 32 } }],
  aiChats: [{ id, title: chat, created: Date.now(), updated: Date.now(), msgs: [{ role: 'user', text: 'Синтетический вопрос' }] }],
};
const syntheticLegacy = 'LEGACY MAY NOT APPEAR';
async function go(tab, hash) {
  await tab.evaluate((next) => { location.hash = next; }, hash);
  await tab.waitForURL(`**/#${hash}`, max);
  await tab.locator('#view').waitFor(max);
  await tab.waitForFunction((route) => document.body.dataset.screen === route, hash.split('-')[0], max);
}
async function login(tab, account) {
  await tab.getByLabel('Электронная почта', { exact: true }).fill(account.email);
  await tab.getByLabel('Пароль', { exact: true }).fill(account.password);
  await tab.getByRole('button', { name: 'Войти', exact: true }).click();
  await tab.locator('#view').waitFor(max).catch(async () => { throw new Error('Sign-in UI: ' + await tab.locator('#auth-message').innerText()); });
}
async function synced(tab) {
  await go(tab, 'settings');
  await tab.locator('[data-act=cloud-sync]').click();
  await tab.getByText('Синхронизировано', { exact: true }).waitFor(max).catch(async () => {
    throw new Error('Sync status: ' + await tab.locator('#cloud-status').textContent({ timeout: 1000 }) + ' ' + JSON.stringify(statuses.slice(-12)) + ' ' + JSON.stringify(errors));
  });
}
async function importCopy(tab, content) {
  const chooser = tab.waitForEvent('filechooser');
  await tab.locator('[data-act=import-backup]').click();
  await (await chooser).setFiles({ name: 'synthetic-backup.json', mimeType: 'application/json', buffer: Buffer.from(content) });
}
try {
  await page.goto(base + '#diary-history');
  await page.getByRole('heading', { name: 'Вход в Forma' }).waitFor(max);
  assert.equal(await page.locator('.tabbar').isVisible(), false);
  await page.evaluate((marker) => localStorage.setItem('forma-state', JSON.stringify({ workouts: [{ id: 'legacy', title: marker }] })), syntheticLegacy);
  await page.getByRole('button', { name: 'Не помню пароль' }).click();
  await page.getByRole('heading', { name: 'Восстановление доступа' }).waitFor(max);
  await page.getByRole('button', { name: 'Ко входу' }).click();
  await login(page, a);
  await synced(page);
  assert.equal(await page.getByText(syntheticLegacy).count(), 0);
  await importCopy(page, JSON.stringify(copy));
  await page.getByText('Добавится 3 записей.', { exact: false }).waitFor(max);
  await page.locator('[data-import-source]').click();
  await page.getByText('В очереди синхронизации 3.', { exact: false }).waitFor(max);
  await synced(page);
  await importCopy(page, JSON.stringify(copy));
  await page.getByText('Добавится 0 записей. Уже совпадают 3.', { exact: false }).waitFor(max);
  await page.keyboard.press('Escape');

  await device.goto(base + '#settings');
  await login(device, a);
  await synced(device);
  await go(device, 'w-' + id);
  assert.equal(await device.locator('[data-win=title]').inputValue(), workout);
  assert.equal(await device.locator('[data-in=weight]').first().inputValue(), '52');
  await go(page, 'body');
  assert.match(await page.locator('#view').innerText(), /74/);
  await go(page, 'ai');
  await page.locator('[data-act=ai-history]').click();
  await page.getByText(chat, { exact: true }).waitFor(max);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#ai-input').isDisabled(), true);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, max);

  await first.setOffline(true);
  await go(page, 'food');
  await page.locator('#f-title').fill(food);
  await page.locator('#f-p').fill('21');
  await page.locator('#f-k').fill('150');
  await page.locator('#f-fat').fill('5');
  await page.locator('#f-carbs').fill('8');
  await page.locator('#food-meal').selectOption('lunch');
  await page.locator('[data-act=add-food]').click();
  await page.getByText(food, { exact: true }).waitFor(max);
  await go(page, 'w-' + id);
  await page.locator('[data-win=note]').fill(notes);
  await go(page, 'settings');
  assert.match(await page.locator('#cloud-status').innerText(), /Офлайн/);
  await go(device, 'food');
  assert.equal(await device.getByText(food, { exact: true }).count(), 0);
  await first.setOffline(false);
  await synced(page);
  await synced(device);
  await go(device, 'food');
  const remoteFood = device.locator('.food-meal').filter({ has: device.getByRole('heading', { name: 'Обед' }) });
  await remoteFood.getByText(food, { exact: true }).waitFor(max);
  assert.match(await remoteFood.innerText(), /Ж 5 г · У 8 г/);
  await go(device, 'w-' + id);
  assert.equal(await device.locator('[data-win=note]').inputValue(), notes);
  console.log('PASS staging browser: sign-in, protected route, v2 import preview/retry, workout/sets, InBody, AI history, two contexts, offline replay and PWA service worker');

  await first.setOffline(true);
  await go(page, 'w-' + id);
  await page.locator('[data-win=note]').fill('Локальная версия ' + tag);
  await device.locator('[data-win=note]').fill('Серверная версия ' + tag);
  await synced(device);
  await go(page, 'settings');
  await first.setOffline(false);
  await page.locator('#cloud-conflicts').waitFor(max);
  await page.locator('#cloud-conflicts').click();
  await page.getByRole('heading', { name: 'Разные версии · Тренировка' }).waitFor(max);
  await page.locator('[data-conflict=remote]').click();
  await synced(page);
  await go(page, 'w-' + id);
  assert.equal(await page.locator('[data-win=note]').inputValue(), 'Серверная версия ' + tag);
  console.log('PASS two-device version conflict and explicit resolution');

  await go(page, 'settings');
  const download = page.waitForEvent('download');
  await page.locator('[data-act=export-encrypted]').click();
  await page.locator('#backup-phrase').fill('staging only synthetic passphrase');
  await page.locator('[data-sheet=right]').click();
  const protectedCopy = await readFile(await (await download).path(), 'utf8');
  assert.equal(JSON.parse(protectedCopy).format, 'forma-encrypted-backup');
  assert.equal(protectedCopy.includes(workout), false);
  await importCopy(page, protectedCopy);
  await page.locator('#backup-phrase').fill('staging only synthetic passphrase');
  await page.locator('[data-sheet=right]').click();
  await page.getByRole('heading', { name: 'Добавить записи из копии' }).waitFor(max);
  await page.keyboard.press('Escape');

  const sent = [];
  const networkRequest = (request) => { if (request.url().startsWith(audience + '/rest/')) sent.push(request.url()); };
  page.on('request', networkRequest);
  await page.route(`${audience}/rest/v1/rpc/forma_push`, (route) => route.abort());
  const duringUpdate = 'PAW-10 PWA ' + tag;
  await go(page, 'food');
  await page.locator('#f-title').fill(duringUpdate);
  await page.locator('#f-p').fill('15');
  await page.locator('#f-k').fill('100');
  await page.locator('[data-act=add-food]').click();
  await page.getByText(duringUpdate, { exact: true }).waitFor(max);
  await go(page, 'settings');
  await page.waitForFunction(() => document.querySelector('#cloud-status').textContent.includes('будет повтор'), null, max);
  assert.ok(sent.some((url) => url.endsWith('/rpc/forma_push')));
  await page.unroute(`${audience}/rest/v1/rpc/forma_push`);
  versionBump = true;
  await page.evaluate(() => { navigator.serviceWorker.getRegistration().then((registration) => registration.update()).catch(() => {}); });
  await page.getByRole('heading', { name: 'Вход в Forma' }).waitFor(max);
  await login(page, a);
  await synced(page);
  await go(page, 'food');
  await page.getByText(duringUpdate, { exact: true }).waitFor(max);
  await synced(device);
  await go(device, 'food');
  await device.getByText(duringUpdate, { exact: true }).waitFor(max);
  console.log('PASS PWA service worker replacement and replay of the previous unsent write');

  await go(page, 'settings');
  await page.locator('[data-act=cloud-logout]').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Выйти', exact: true }).click();
  await page.getByRole('heading', { name: 'Вход в Forma' }).waitFor(max);
  await login(page, b);
  await synced(page);
  await go(page, 'food');
  assert.equal(await page.getByText(food, { exact: true }).count(), 0);
  await go(page, 'w-' + id);
  assert.equal(await page.locator('[data-win=title]').count(), 0);
  await go(page, 'ai');
  await page.locator('[data-act=ai-history]').click();
  assert.equal(await page.getByText(chat, { exact: true }).count(), 0);
  await page.keyboard.press('Escape');
  console.log('PASS encrypted export/import, logout lock and A→B switch in the same browser profile');

  const problems = [];
  for (const width of [320, 390, 768, 1024, 1440]) {
    for (const height of [Math.min(width - 60, 900), Math.max(width + 120, 700)]) {
      await page.setViewportSize({ width, height });
      for (const theme of ['light', 'dark']) {
        await go(page, 'profile-theme');
        await page.locator(`[data-act=theme][data-theme=${theme}]`).first().click();
        for (const route of ['today', 'diary-program', 'diary-history', 'body', 'analytics', 'food', 'ai', 'profile', 'settings']) {
          await go(page, route);
          const flags = await page.evaluate(() => {
            const limit = innerWidth;
            const nav = document.querySelector('.tabbar');
            const bounds = [...nav.querySelectorAll('a')].map((el) => el.getBoundingClientRect());
            return { nav: nav.checkVisibility() && bounds.every((r) => r.left >= -1 && r.right <= limit + 1 && r.bottom <= innerHeight + 1),
              overflow: Math.max(document.body.scrollWidth, document.documentElement.scrollWidth) > limit + 1 };
          });
          if (!flags.nav || flags.overflow) problems.push({ width, height, theme, route, ...flags });
        }
      }
    }
  }
  console.log('Layout issues:', JSON.stringify(problems));
  assert.deepEqual(problems, [], 'layout matrix');
  assert.deepEqual(errors, [], 'page JavaScript errors');
  console.log('PASS 20 viewport/theme combinations × 9 authenticated routes');
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
}
