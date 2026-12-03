import test from 'node:test';
import assert from 'node:assert/strict';
import { animationVideoMarkup, mediaGalleryMarkup } from '../src/media.js';

test('machine gallery shows the photo before a lazy 3D animation', () => {
  const html = mediaGalleryMarkup({ name: 'Жим <ногами>', photo: 'data:image/jpeg;base64,abc', animation: 'anim-press.mp4' });
  assert.ok(html.indexOf('Фото тренажёра') < html.indexOf('3D-анимация упражнения'));
  assert.match(html, /src="data:image\/jpeg;base64,abc"/);
  assert.match(html, /data-anim-src="anim-press\.mp4"/);
  assert.match(html, /preload="none"/);
  assert.match(html, /<button[^>]+data-media-slide="1"[^>]*>3D-анимация<\/button>/);
  assert.doesNotMatch(html, /<video[^>]*\ssrc=/);
  assert.match(html, /Жим &lt;ногами&gt;/);
});

test('gallery omits media that does not exist', () => {
  const html = mediaGalleryMarkup({ name: 'Становая тяга', photo: 'photo.jpg' });
  assert.equal((html.match(/class="media-slide"/g) || []).length, 1);
  assert.doesNotMatch(html, /video|будет позже|скоро/);
  assert.equal(mediaGalleryMarkup({ name: 'Без материалов' }), '');
});

test('reduced motion leaves animation under explicit user control', () => {
  const html = animationVideoMarkup('anim-row.mp4', 'Тяга', { reducedMotion: true });
  assert.match(html, /data-manual="true" controls/);
  assert.match(html, /preload="none"/);
  assert.doesNotMatch(html, / autoplay/);
  assert.equal(animationVideoMarkup('anim-row.mp4', 'Тяга', { reducedMotion: true, decorative: true }), '');
});

test('3D gallery keeps the machine photo as its poster and offers a retry', () => {
  const html = mediaGalleryMarkup({ name: 'Гребной тренажёр', photo: 'photo.jpg', animation: 'anim-row.mp4' });
  assert.match(html, /<video[^>]+poster="photo\.jpg"/);
  assert.match(html, /<[^>]+role="status"[^>]*>/);
  assert.match(html, /<button[^>]*>Повторить<\/button>/);
});

test('3D gallery provides manual playback for both motion preferences', () => {
  for (const reducedMotion of [false, true]) {
    const html = mediaGalleryMarkup({ name: 'Гребной тренажёр', animation: 'anim-row.mp4', reducedMotion });
    assert.match(html, /<button[^>]*>Воспроизвести<\/button>/);
    assert.doesNotMatch(html, / autoplay/);
  }
});
