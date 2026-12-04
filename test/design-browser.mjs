import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const { chromium } = await import(process.env.FORMA_PLAYWRIGHT_MODULE || 'playwright');
const base = new URL(process.argv[2] || 'http://127.0.0.1:8794/');
assert.ok(['127.0.0.1', 'localhost'].includes(base.hostname), 'Use an isolated local preview');
const screenshots = process.argv[3];
const axePath = process.env.FORMA_AXE_JS;
if (screenshots) await mkdir(screenshots, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.FORMA_CHROMIUM || '/usr/bin/chromium' });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light', reducedMotion: 'reduce', serviceWorkers: 'block' });
await context.route((url) => url.origin !== base.origin, (route) => route.abort());
const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));

async function go(route) {
  await page.evaluate(async (hash) => {
    if (location.hash === '#' + hash) return;
    const changed = new Promise((resolve) => addEventListener('hashchange', resolve, { once: true }));
    location.hash = hash;
    await changed;
  }, route);
  await page.waitForFunction((name) => document.body.dataset.screen === name, route.split('-')[0]);
}

try {
  await page.goto(base.href);
  await page.locator('#view').waitFor();
  await go('food-history');
  await page.getByText('Истории питания пока нет', { exact: true }).waitFor();
  const routes = await page.evaluate(async () => {
    const { emptyState, dayKey } = await import('./logic.js');
    const { saveState, flush } = await import('./store.js');
    const { HOME } = await import('./home.js');
    const state = emptyState();
    state.settings.tourDone = true;
    const earlier = new Date();
    earlier.setDate(earlier.getDate() - 1);
    state.food.push({ id: 'gold-food', date: earlier.toISOString(), title: 'Синтетическая овсянка', protein: 9, kcal: 240, fat: 0, carbs: 44, meal: 'breakfast' });
    state.measurements.push({ day: dayKey(earlier), isPartial: true, values: { weight: 74 } });
    state.workouts.push({ id: 'gold-workout', title: 'Синтетическая тренировка', date: earlier.toISOString(), finishedAt: earlier.toISOString(),
      exercises: [{ name: 'Жим штанги лёжа', sets: [{ weight: 60, reps: 8, isDone: true }] }] });
    state.templates.push({ id: 'gym-template', kind: 'gym', title: 'Шаблон для проверки',
      items: [{ exercise: 'Жим штанги лёжа', sets: 3, reps: [8, 12] }] });
    state.aiChats = [{ id: 'gold-chat', title: 'Синтетический разговор', created: Date.now(), updated: Date.now(), msgs: [{ role: 'user', text: 'Пример вопроса' }] }];
    saveState(state);
    await flush();
    return [
      'today', 'calendar', 'diary-program', 'diary', 'diary-history', 'programs', 'catalog', 'gym',
      'home', 'plan-' + HOME[0].id, 'build-gym', 'build-home', 'w-gold-workout',
      'diary-stats', 'diary-templates', 'diary-template-gym-template',
      'body', 'analytics', 'analytics-records', 'advisor', 'ex-' + encodeURIComponent('Жим штанги лёжа'),
      'food', 'food-history', 'ai', 'profile', 'profile-goal', 'profile-theme', 'settings',
    ];
  });
  await page.reload();
  await go('diary-program');
  await page.getByRole('link', { name: 'Упражнения', exact: true }).click();
  const search = page.getByRole('searchbox', { name: 'Найти упражнение' });
  await search.fill('совпадений быть не должно');
  await page.locator('#catalog-empty').waitFor();
  await search.fill('жим штанги лёжа');
  assert.equal(await page.locator('.catalog-group .item:visible').count(), 1);

  await go('today');
  const start = Date.now();
  await page.getByRole('button', { name: 'Начать тренировку' }).click();
  await page.getByRole('button', { name: 'Добавить упражнение' }).click();
  const picker = page.getByRole('searchbox', { name: 'Найти упражнение' });
  await picker.fill('жим штанги лёжа');
  await page.locator('[data-pick="Жим штанги лёжа"]').click();
  assert.ok(Date.now() - start < 60000, 'Synthetic browser flow exceeds one minute');
  const weight = page.getByRole('textbox', { name: 'Вес, кг' }).first();
  const reps = page.getByRole('textbox', { name: 'Повторы' }).first();
  await weight.fill('61');
  await weight.press('Enter');
  assert.equal(await reps.evaluate((input) => input === document.activeElement), true);
  await reps.fill('8');
  if (screenshots) {
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: join(screenshots, 'light-active-workout.png') });
  }
  await page.getByRole('button', { name: /Следующий подход/ }).click();
  const set = page.getByRole('button', { name: 'Подход выполнен' }).first();
  assert.equal(await set.evaluate((button) => button === document.activeElement), true);
  await page.keyboard.press('Space');
  assert.equal(await set.getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#workout-progress').getAttribute('value'), '1');
  const moreRest = page.getByRole('button', { name: 'Добавить 15 секунд' });
  await moreRest.focus();
  await page.waitForFunction(() => !!document.querySelector('#timer .time')?.textContent);
  const originalTimerNode = await moreRest.elementHandle();
  await page.waitForFunction((before) => document.querySelector('#timer .time').textContent !== before, await page.locator('#timer .time').innerText());
  assert.equal(await originalTimerNode.evaluate((button) => button === document.activeElement), true);
  await page.keyboard.press('Space');
  assert.equal(await moreRest.evaluate((button) => button === document.activeElement), true);
  await page.getByRole('button', { name: 'Остановить таймер' }).click();
  await page.locator('#timer').waitFor({ state: 'hidden' });

  await page.getByRole('button', { name: 'Действия с упражнением' }).first().click();
  await page.getByRole('button', { name: 'Заменить упражнение' }).click();
  await picker.fill('жим гантелей лёжа');
  await page.locator('[data-pick="Жим гантелей лёжа"]').click();
  await page.getByRole('dialog', { name: 'Заменить упражнение?' }).waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await set.getAttribute('aria-pressed'), 'true');
  await page.getByRole('button', { name: 'Завершить тренировку' }).click();
  const finish = page.locator('[data-how="drop"]');
  if (await finish.isVisible()) await finish.click();
  await go('diary-history');
  await page.locator('.list').getByText('Тренировка', { exact: true }).waitFor();
  await go('analytics-records');
  await page.getByText('Жим штанги лёжа', { exact: true }).waitFor();

  await go('food');
  await page.getByRole('button', { name: 'Добавить', exact: true }).click();
  await page.locator('#food-error').waitFor();
  assert.equal(await page.locator('#f-k').getAttribute('aria-invalid'), 'true');
  await page.locator('#f-title').fill('Синтетический обед');
  await page.locator('#food-meal').selectOption('lunch');
  await page.locator('#f-k').fill('312');
  await page.locator('#f-p').fill('21');
  await page.locator('#f-fat').fill('12,5');
  await page.locator('#f-carbs').fill('30');
  await page.locator('#f-carbs').press('Enter');
  await page.locator('.food-meal').filter({ hasText: 'Обед' }).getByText('Синтетический обед').waitFor();
  await page.getByRole('button', { name: 'Удалить продукт: Синтетический обед' }).click();
  await page.keyboard.press('Escape');
  await page.getByText('Синтетический обед', { exact: true }).waitFor();
  await page.getByText('Быстрое добавление', { exact: true }).click();
  const preset = page.getByRole('button', { name: /^Курица 150 г/ });
  await preset.click();
  assert.equal(await preset.evaluate((button) => button === document.activeElement), true);
  await go('food-history');
  await page.getByText('Синтетическая овсянка').waitFor();
  assert.match(await page.locator('.food-journal').innerText(), /Завтрак.*Ж 0 г · У 44 г/s);
  assert.equal(await page.locator('.food-macros .premium-meter-track').count(), 0);
  const historicalDay = await page.getByLabel('День').inputValue();
  await page.getByRole('button', { name: 'Изменить продукт: Синтетическая овсянка' }).click();
  const foodEditor = page.getByRole('dialog', { name: 'Изменить продукт' });
  assert.equal(await foodEditor.getByLabel('Жиры, г').inputValue(), '0');
  await foodEditor.getByLabel('Углеводы, г').fill('');
  await foodEditor.getByRole('button', { name: 'Сохранить' }).click();
  await foodEditor.waitFor({ state: 'hidden' });
  assert.equal(await page.getByLabel('День').inputValue(), historicalDay);
  assert.match(await page.locator('.food-journal').innerText(), /Ж 0 г/);
  assert.match(await page.locator('.food-macros').innerText(), /Углеводы\s+Нет данных/);

  await go('ai');
  await page.locator('[data-act="ai-history"]').click();
  await page.getByText('Синтетический разговор', { exact: true }).waitFor();
  await page.keyboard.press('Escape');
  await go('settings');
  const backup = page.locator('[data-act="export-encrypted"]');
  await backup.click();
  await page.getByRole('dialog', { name: 'Защищённая копия' }).waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await backup.evaluate((button) => button === document.activeElement), true);
  console.log('PASS flows: catalog search, start and complete a workout, rest timer keyboard, safe replacement, workout history and records, food validation and meals, food history, AI history, backup dialog');

  const failures = [];
  const accessIssues = [];
  let cases = 0;
  let audits = 0;
  if (axePath) await page.evaluate(await readFile(axePath, 'utf8'));
  for (const theme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: theme });
    for (const width of [320, 390, 768, 1024, 1440]) {
      for (const layout of ['portrait', 'landscape']) {
        const height = layout === 'portrait' ? (width === 390 ? 844 : width + 300) : Math.min(720, Math.round(width / 1.6));
        await page.setViewportSize({ width, height });
        for (const route of routes) {
          await go(route);
          const result = await page.evaluate(() => {
            const bar = document.querySelector('.tabbar');
            const baseline = bar.getBoundingClientRect().bottom;
            window.scrollTo(0, document.documentElement.scrollHeight);
            const scrolled = bar.getBoundingClientRect().bottom;
            window.scrollTo(0, 0);
            return { overflow: document.documentElement.scrollWidth - innerWidth,
              bottom: Math.max(Math.abs(baseline - innerHeight), Math.abs(scrolled - baseline)) };
          });
          if (result.overflow > 1 || result.bottom > 1) failures.push({ theme, width, height, route, ...result });
          if (screenshots && width === 1024 && layout === 'landscape' && ['today', 'diary-program', 'body', 'food'].includes(route)) {
            await page.screenshot({ path: join(screenshots, theme + '-desktop-' + route + '.png') });
          }
          if (width === 390 && layout === 'portrait') {
            if (screenshots) await page.screenshot({ path: join(screenshots, theme + '-' + route.split('%')[0] + '.png') });
            if (axePath) {
              const issues = await page.evaluate(async () => {
                const { violations } = await window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] });
                return violations.map(({ id, nodes }) => ({ id, nodes: nodes.map((node) => node.target.join(' ')).slice(0, 8) }));
              });
              for (const issue of issues) accessIssues.push({ theme, route, ...issue });
              audits++;
            }
          }
          cases++;
        }
      }
    }
  }
  assert.deepEqual(failures, [], 'Horizontal overflow or displaced bottom navigation');
  assert.deepEqual(errors, [], 'Uncaught browser errors');
  console.log(`PASS layout: ${cases} cases, no horizontal overflow, nav in viewport, no uncaught JS errors`);
  if (axePath) {
    for (const issue of accessIssues) console.log(JSON.stringify(issue));
    assert.equal(accessIssues.length, 0, 'axe violations across themes and routes');
    console.log(`PASS axe: ${audits} cases`);
  }
} finally {
  await browser.close();
}
