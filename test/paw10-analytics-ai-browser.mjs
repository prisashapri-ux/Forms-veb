import assert from 'node:assert/strict';

const { chromium } = await import(process.env.FORMA_PLAYWRIGHT_MODULE || 'playwright');
const base = new URL(process.argv[2] || 'http://127.0.0.1:4175/');
assert.ok(['127.0.0.1', 'localhost'].includes(base.hostname));
const focus = process.argv[3];
const browser = await chromium.launch({ executablePath: process.env.FORMA_CHROMIUM || '/usr/bin/chromium' });

try {
  for (const colorScheme of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme, serviceWorkers: 'block' });
    await context.route((url) => url.origin !== base.origin, (route) => route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(base.href);
    await page.locator('#view').waitFor();
    const next = await page.evaluate(async () => {
      const { emptyState, dayKey } = await import('./logic.js');
      const { saveState, flush } = await import('./store.js');
      const state = emptyState();
      state.settings.tourDone = true;
      const at = (delta) => {
        const date = new Date();
        date.setDate(date.getDate() + delta);
        date.setHours(10, 0, 0, 0);
        return date.toISOString();
      };
      const add = (id, name, date, sets, more = {}) => state.workouts.push({
        id, title: 'Синтетика ' + id, date, finishedAt: date,
        exercises: [{ name, sets }], ...more,
      });
      const lift = 'Жим штанги лёжа', cardio = 'Тестовая гребля';
      state.exercises.push({ name: cardio, group: 'cardio' });
      add('liftDone', lift, at(-2), [{ weight: 40, reps: 10, isDone: true }]);
      add('cardioDone', cardio, at(-1), [
        { weight: 6.5, reps: 1.25, isDone: true },
        { weight: 4, reps: 0, isDone: true },
        { weight: 90, reps: 30, isDone: false },
      ]);
      add('cardioActive', cardio, at(-1), [{ weight: 71, reps: 41, isDone: true }], { finishedAt: null, startedAt: at(-1) });
      add('targetPlan1', lift, at(1), [{ weight: 30, reps: 8, isDone: false }], { planned: true, finishedAt: null });
      const day = dayKey(new Date(at(2)));
      const change = { replace: 'targetPlan1', title: 'Перенос · синтетика', date: day, exercises: [{ name: lift, sets: 3, reps: 8, weight: 40 }] };
      state.aiChats = [{
        id: 'audit-chat', title: 'Синтетический перенос', created: Date.now(), updated: Date.now(),
        msgs: [{ role: 'assistant', text: 'Предложение перенести тренировку.\n[[workout ' + JSON.stringify(change) + ']]\n[[workout повреждённая команда' }],
      }];
      add('legacyScheduled', lift, at(4), [{ weight: 30, reps: 8, isDone: false }], { planned: true, finishedAt: null });
      const legacyProposal = { title: 'Ранее сохранённый план', date: dayKey(new Date(at(4))), exercises: [{ name: lift }] };
      const invalidProposal = { ...legacyProposal, date: '2026-02-31' };
      state.aiChats.push({
        id: 'legacy-chat', title: 'Синтетическая старая история', created: Date.now(), updated: Date.now(),
        msgs: [{ role: 'assistant', text: [invalidProposal, legacyProposal].map((item) => '[[workout ' + JSON.stringify(item) + ']]').join('\n'),
          planned: { 1: 'legacyScheduled' } }],
      });
      saveState(state);
      await flush();
      return day;
    });
    async function go(hash) {
      await page.goto(base.href + '#' + hash);
      await page.waitForFunction((expected) => document.body.dataset.screen === expected, hash.split('-')[0]);
    }

    await page.reload();
    await page.locator('#view').waitFor();
    if (!['ai', 'favorites'].includes(focus)) {
      await go('analytics');
      const cardioCard = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Кардио за период' }) });
      assert.equal(await cardioCard.count(), 1, 'Кардио показано отдельно от тоннажа и подходов');
      assert.match(await cardioCard.innerText(), /10,5/);
      assert.match(await cardioCard.innerText(), /1,25/);
      assert.doesNotMatch(await cardioCard.innerText(), /71|41/);
      await page.getByRole('combobox', { name: 'Тип активности' }).selectOption('cardio');
      assert.equal(await page.getByRole('link', { name: /Тестовая гребля/ }).count(), 1);
      assert.equal(await page.getByRole('link', { name: /Жим штанги/ }).count(), 0);
      await page.getByRole('searchbox', { name: 'Найти в истории упражнений' }).fill('не найдено');
      assert.equal(await page.getByText('Нет упражнений по выбранным фильтрам.').isVisible(), true);
      await page.getByRole('searchbox', { name: 'Найти в истории упражнений' }).fill('гребля');
      await page.getByRole('link', { name: /Тестовая гребля/ }).click();
      await page.getByRole('heading', { name: 'Дистанция, км' }).waitFor();
      assert.doesNotMatch(await page.locator('main').innerText(), /расчётный 1ПМ|41 км/);
      await page.locator('header').getByRole('link').first().click();
      assert.equal(await page.getByRole('searchbox', { name: 'Найти в истории упражнений' }).inputValue(), 'гребля');
    }
    if (!['analytics', 'favorites'].includes(focus)) {
      await go('ai');
      assert.equal(await page.getByRole('heading', { name: 'План из дневника' }).count(), 1);
      await page.getByRole('button', { name: 'История', exact: true }).click();
      await page.getByText('Синтетический перенос').click();
      assert.doesNotMatch(await page.locator('.premium-chat').innerText(), /\[\[workout|повреждённая команда/);
      await page.getByRole('button', { name: 'Изменить в календаре' }).click();
      const dialog = page.getByRole('dialog', { name: 'Проверить изменения календаря' });
      assert.equal(await dialog.count(), 1, 'Перед изменением должен быть просмотр и возможность отмены');
      await dialog.getByRole('button', { name: 'Отмена' }).click();
      assert.equal(await page.getByRole('button', { name: 'Изменить в календаре' }).count(), 1);
      await page.getByRole('button', { name: 'Изменить в календаре' }).click();
      await dialog.getByRole('button', { name: 'Подтвердить' }).click();
      await page.getByText('Изменено в календаре', { exact: true }).waitFor();
      await page.reload();
      await page.locator('#view').waitFor();
      const value = await page.evaluate(async () => {
        const { loadState } = await import('./store.js');
        const { dayKey } = await import('./logic.js');
        const s = await loadState();
        const w = s.workouts.find((entry) => entry.id === 'targetPlan1');
        return [dayKey(new Date(w.date)), w.title, w.planned, s.workouts.filter((entry) => entry.id === w.id).length];
      });
      assert.deepEqual(value, [next, 'Перенос · синтетика', true, 1]);
      await page.getByRole('button', { name: 'История', exact: true }).click();
      await page.getByText('Синтетическая старая история').click();
      assert.equal(await page.getByRole('link', { name: 'В календаре · открыть' }).getAttribute('href'), '#w-legacyScheduled');
      assert.equal(await page.getByRole('button', { name: /В календарь на/ }).count(), 0);
    }
    if (!focus || focus === 'favorites') {
      await go('programs');
      const card = page.locator('section.card').filter({ hasText: 'Старт на тренажёрах' });
      const saved = card.getByRole('button', { name: 'Избранное: Старт на тренажёрах' });
      assert.equal(await saved.count(), 1, 'Программу можно сохранить в избранное');
      await saved.click();
      await page.getByText('Добавлено в избранное', { exact: true }).waitFor();
      assert.equal(await saved.getAttribute('aria-pressed'), 'true');
      await page.reload();
      await page.locator('#view').waitFor();
      assert.equal(await saved.getAttribute('aria-pressed'), 'true');
      await go('profile-favorites');
      assert.equal(await page.getByText('Старт на тренажёрах', { exact: true }).count(), 1);
      await page.getByRole('button', { name: 'Избранное: Старт на тренажёрах' }).click();
      await page.getByText('В избранном пока пусто').waitFor();
      await go('programs-machines2');
      await page.locator('[data-program-id="machines2"] summary').first().click();
      await page.getByRole('button', { name: /Запланировать:/ }).first().click();
      const planner = page.getByRole('dialog', { name: 'Добавить в календарь' });
      await planner.getByLabel('Дата тренировки').fill(next);
      await planner.getByRole('button', { name: 'Сохранить' }).click();
      await page.getByText(/Сохранено на/).waitFor();
      assert.equal(await page.evaluate(async (day) => {
        const { loadState, flush } = await import('./store.js');
        const { dayKey } = await import('./logic.js');
        await flush();
        const { workouts, settings } = await loadState();
        return settings.activeProgram == null && workouts.some((w) => w.programID === 'machines2' &&
          dayKey(new Date(w.date)) === day && w.planned && !w.startedAt && w.exercises.length > 0);
      }, next), true);
      await go('catalog');
      const exercise = page.locator('[data-library-item][data-name="Жим штанги лёжа"]');
      await exercise.click();
      const bookmark = page.getByRole('button', { name: 'Избранное: Жим штанги лёжа' });
      await bookmark.click();
      await page.getByText('Добавлено в избранное', { exact: true }).waitFor();
      await page.getByRole('dialog').getByRole('button', { name: 'Закрыть' }).click();
      await page.getByRole('checkbox', { name: 'Только избранные' }).check();
      assert.equal(await page.locator('[data-library-item]:visible').count(), 1);
      await exercise.click();
      await bookmark.click();
      await page.getByRole('dialog').getByRole('button', { name: 'Закрыть' }).click();
      assert.equal(await page.locator('[data-library-item]:visible').count(), 0);
    }
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`PASS ${focus || 'analytics, AI, favorites and planning'} (${colorScheme})`);
  }
} finally {
  await browser.close();
}
