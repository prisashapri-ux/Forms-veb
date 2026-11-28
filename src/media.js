const attr = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Build only media that exists. Video sources stay unloaded until the browser observes them. */
export function mediaGalleryMarkup({ name, photo = '', animation = '', reducedMotion = false }) {
  const label = String(name || 'упражнения');
  const slides = [];
  if (photo) slides.push(`<figure class="media-slide"><img src="${attr(photo)}" alt="Фото: ${attr(label)}" loading="lazy" decoding="async"><figcaption>Фото тренажёра</figcaption></figure>`);
  if (animation) slides.push(`<figure class="media-slide"><video class="ex-video" data-anim-src="${attr(animation)}" ${reducedMotion ? 'data-manual="true" controls' : ''} loop muted playsinline preload="none" aria-label="3D-анимация: ${attr(label)}"></video><figcaption>3D-анимация упражнения</figcaption></figure>`);
  if (!slides.length) return '';
  if (slides.length === 1) return `<div class="media-gallery single" role="group" aria-label="Материалы: ${attr(label)}"><div class="media-track">${slides[0]}</div></div>`;
  return `<div class="media-gallery" role="group" tabindex="0" aria-label="Материалы: ${attr(label)}" aria-description="Прокручивайте по горизонтали, чтобы переключать материалы"><div class="media-track">${slides.join('')}</div></div><p class="media-hint">Смахни, чтобы посмотреть 3D-анимацию</p>`;
}

export function animationVideoMarkup(src, label, { reducedMotion = false, decorative = false } = {}) {
  if (!src || (decorative && reducedMotion)) return '';
  return `<video class="ex-video" data-anim-src="${attr(src)}" ${reducedMotion ? 'data-manual="true" controls' : ''} loop muted playsinline preload="none" aria-label="Анимация: ${attr(label)}" ${decorative ? 'aria-hidden="true"' : ''}></video>`;
}
