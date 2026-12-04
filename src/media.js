const attr = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Build only media that exists. Video sources stay unloaded until the browser observes them. */
export function mediaGalleryMarkup({ name, photo = '', animation = '', poster = photo, reducedMotion = false }) {
  const label = String(name || 'упражнения');
  const slides = [];
  if (photo) slides.push(`<figure class="media-slide"><img src="${attr(photo)}" alt="Фото: ${attr(label)}" loading="lazy" decoding="async"><figcaption>Фото тренажёра</figcaption></figure>`);
  if (animation) slides.push(`<figure class="media-slide" data-media-animation>
      <video class="ex-video" data-anim-src="${attr(animation)}"${poster ? ` poster="${attr(poster)}"` : ''}${reducedMotion ? ' data-manual="true"' : ''} loop muted playsinline preload="none" aria-label="3D-анимация: ${attr(label)}"></video>
      <figcaption>3D-анимация упражнения</figcaption>
      <div class="media-status" data-media-status hidden><p class="small" role="status"></p><button class="btn small secondary" type="button" data-media-retry hidden>Повторить</button></div>
      <button class="btn small secondary media-play" type="button" data-media-play>Воспроизвести</button>
    </figure>`);
  if (!slides.length) return '';
  if (slides.length === 1) return `<div class="media-gallery single" role="group" aria-label="Материалы: ${attr(label)}"><div class="media-track">${slides[0]}</div></div>`;
  return `<div class="media-carousel"><div class="media-gallery" role="group" tabindex="0" aria-label="Материалы: ${attr(label)}" aria-description="Прокручивайте по горизонтали или выберите материал кнопкой"><div class="media-track">${slides.join('')}</div></div>
    <div class="media-options" role="group" aria-label="Выбор материала"><button type="button" data-media-slide="0" aria-pressed="true">Фото</button><button type="button" data-media-slide="1" aria-pressed="false">3D-анимация</button></div></div>`;
}

export function animationVideoMarkup(src, label, { reducedMotion = false, decorative = false } = {}) {
  if (!src || (decorative && reducedMotion)) return '';
  return `<video class="ex-video" data-anim-src="${attr(src)}" ${reducedMotion ? 'data-manual="true" controls' : ''} loop muted playsinline preload="none" aria-label="Анимация: ${attr(label)}" ${decorative ? 'aria-hidden="true"' : ''}></video>`;
}
