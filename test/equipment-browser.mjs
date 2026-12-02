import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const { chromium } = await import(process.env.FORMA_PLAYWRIGHT_MODULE || 'playwright');
const base = new URL(process.argv[2]);
assert.ok(['127.0.0.1', 'localhost'].includes(base.hostname), 'Use an isolated local preview');
const output = process.argv[3];
if (output) await mkdir(output, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.FORMA_CHROMIUM || '/usr/bin/chromium' });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
await context.route((url) => url.origin !== base.origin, (route) => route.abort());

try {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const start = performance.now();
  await page.goto(base.href);
  await page.waitForFunction(() => window.__formaBooted);
  console.log('Local cold boot (Chromium, ms):', Math.round(performance.now() - start));
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  assert.deepEqual(await page.evaluate(async () => {
    const names = await caches.keys();
    const cache = await caches.open(names.find((name) => name.startsWith('forma-')));
    return (await cache.keys()).filter((request) => request.url.endsWith('.mp4')).map((request) => request.url);
  }), [], 'MP4 files must stay out of the initial PWA cache');
  await page.evaluate(async () => {
    const { emptyState } = await import('./logic.js');
    const { saveState, flush } = await import('./store.js');
    const state = emptyState();
    state.settings.tourDone = true;
    saveState(state);
    await flush();
  });
  await page.goto(new URL('#gym', base).href);
  await page.reload();
  const ids = ['ddx-t-grif', 'ddx-velo-vert', 'ddx-velo-gorizont', 'ddx-begovaya-mech', 'ddx-grebnoy',
    'ddx-airbike', 'ddx-lyzhny', 'ddx-skillbike', 'ddx-saykl', 'ddx-babochka'];

  for (const id of ids) {
    await page.locator(`.gym-card[data-id="${id}"]`).click();
    const modal = page.getByRole('dialog');
    const gallery = modal.locator('.media-gallery');
    const clip = gallery.locator('video');
    const photo = gallery.locator('img');
    const photoButton = modal.getByRole('button', { name: 'Фото', exact: true });
    const animationButton = modal.getByRole('button', { name: '3D-анимация', exact: true });
    await photo.evaluate((img) => img.decode());
    assert.equal(await clip.getAttribute('src'), null, id);
    assert.equal(await photoButton.getAttribute('aria-pressed'), 'true');
    if (output && id === 'ddx-grebnoy') await page.screenshot({ path: join(output, 'light-rower-photo.png') });
    if (id === 'ddx-grebnoy') {
      const { x, y, width, height } = await gallery.boundingBox();
      const cdp = await context.newCDPSession(page);
      const touch = (type, px) => cdp.send('Input.dispatchTouchEvent', {
        type, touchPoints: px == null ? [] : [{ x: px, y: y + height / 2 }],
      });
      await touch('touchStart', x + width * .87);
      for (const fraction of [.75, .60, .45, .30, .15]) await touch('touchMove', x + width * fraction);
      await touch('touchEnd');
      await cdp.detach();
    } else {
      await animationButton.focus();
      await animationButton.press('Enter');
    }
    await page.waitForFunction(() => {
      const video = document.querySelector('[role="dialog"] .media-gallery video');
      return video?.currentTime > .12 && !video.paused;
    });
    assert.equal(await animationButton.getAttribute('aria-pressed'), 'true');
    if (output && id === 'ddx-grebnoy') await page.screenshot({ path: join(output, 'light-rower-animation.png') });
    if (output && id === 'ddx-saykl') {
      await page.emulateMedia({ colorScheme: 'dark' });
      await page.screenshot({ path: join(output, 'dark-cycle-animation.png') });
    }
    await photoButton.click();
    await page.waitForFunction(() => document.querySelector('[role="dialog"] .media-gallery video')?.paused);
    await modal.getByRole('button', { name: 'Закрыть', exact: true }).click();
  }

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('.gym-card[data-id="ddx-airbike"]').click();
  const modal = page.getByRole('dialog');
  await modal.getByRole('button', { name: '3D-анимация', exact: true }).click();
  const manual = modal.locator('.media-gallery video');
  await page.waitForFunction(() => !!document.querySelector('[role="dialog"] video[src]'));
  assert.equal(await manual.evaluate((video) => video.controls && video.paused), true);
  await modal.getByRole('button', { name: 'Закрыть', exact: true }).click();

  await context.setOffline(true);
  await page.goto(new URL('#today', base).href);
  await page.reload();
  await page.getByRole('button', { name: 'Начать тренировку' }).waitFor();
  assert.deepEqual(errors, []);
  console.log('PASS equipment: 10 cards, photo and lazy video, touch swipe, keyboard, pause on exit, reduced motion, offline cold reload');
} finally {
  await browser.close();
}
