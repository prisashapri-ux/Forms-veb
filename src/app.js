// «Форма» в браузере: интерфейс. Данные живут в IndexedDB этого устройства.
import * as L from './logic.js';
import { animationVideoMarkup, mediaGalleryMarkup } from './media.js';
import { MACHINE_VIDEO } from './machine-media.js';
import { CATALOG } from './catalog.js';
import { lineChart, barChart, dualChart, normScale, sparkline, rings } from './charts.js';
import { loadState, saveState, flush as flushLocal, clearState, persist, replaceStateWithSnapshot, loadSnapshot } from './store.js';
import { parsePdf, InBodyError } from './parser.js';
import { demoState } from './demo.js';
import { figureSVG } from './figures.js';
import { HOME, HOME_CATALOG, homeById, homeSteps, homeMinutes, homeWorkout, homeScaled, HOME_LEVEL_EVERY, countable } from './home.js';
import { PULLUP_CATALOG } from './extras.js';
import * as AI from './ai.js';
import { openTour, tourOpen } from './tour.js';
import { parseRoute, TAB_OF } from './navigation.js';
import { parseAuthLink } from './auth-link.js';
import cloudConfig from './cloud-config.js';
import { backupLimit, project, readStableBackup } from './sync.js';
import { decryptBackup, encryptBackup } from './vault.js';
import { activityKind, activityLabels, activitySets, activitySummary, exerciseHistory } from './analytics.js';

Object.assign(CATALOG, HOME_CATALOG, PULLUP_CATALOG);

const { num, signed, metricValue, tonnage, plural, fmtDay, dayKey, toDate, METRIC_INFO } = L;

// ───────── Иконки (линейные, 24×24) ─────────
const I = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
const icon = {
  body: I('<circle cx="12" cy="4.5" r="2"/><path d="M5 8.5h14M12 8.5v5.5M12 14l-3 7M12 14l3 7"/>'),
  diary: I('<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>'),
  chart: I('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  food: I('<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2.5 1.5-3.5 4-3.5 7.5H17"/>'),
  gear: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>'),
  upload: I('<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>'),
  back: I('<path d="M15 5l-7 7 7 7"/>'),
  check: I('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  x: I('<path d="M6 6l12 12M18 6L6 18"/>'),
  chev: I('<path d="M9 5l7 7-7 7"/>', 'class="chev" width="18" height="18"'),
  more: I('<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>'),
  list: I('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>'),
  book: I('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5zM19 19v2H6"/>'),
  dumbbell: I('<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>'),
  doc: I('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>'),
  home: I('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>'),
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="4" width="4.5" height="16" rx="1.4" fill="currentColor"/><rect x="14" y="4" width="4.5" height="16" rx="1.4" fill="currentColor"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5v13a1 1 0 0 0 1.5.86L15 13.7V18a1 1 0 0 0 2 0V6a1 1 0 0 0-2 0v4.3L5.5 4.64A1 1 0 0 0 4 5.5z" fill="currentColor"/></svg>',
  prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 5.5v13a1 1 0 0 1-1.5.86L9 13.7V18a1 1 0 0 1-2 0V6a1 1 0 0 1 2 0v4.3l9.5-5.66A1 1 0 0 1 20 5.5z" fill="currentColor"/></svg>',
  sound: I('<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'),
  mute: I('<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/>'),
  clock: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  bell: I('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>'),
  flame: I('<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3 0-3-1-5.5.5-8z"/>'),
  repeat: I('<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>'),
  scale: I('<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 9a5 5 0 0 1 8 0l-3 3"/>'),
  bolt: I('<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>'),
  drop: I('<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>'),
  heart: I('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
  trend: I('<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>'),
  moon: I('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'),
  scaleBal: I('<path d="M12 3v18M5 21h14M6 7h12M6 7l-3 7a3 3 0 0 0 6 0L6 7zM18 7l-3 7a3 3 0 0 0 6 0l-3-7z"/>'),
  person: I('<circle cx="12" cy="7" r="3.5"/><path d="M5 21a7 7 0 0 1 14 0"/>'),
  key: I('<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>'),
  calendar: I('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  spark: I('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z"/>'),
  compose: I('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>'),
  camera: I('<path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.8l1.5-2h6.4l1.5 2h1.8A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><circle cx="12" cy="12.5" r="3.5"/>'),
  copy: I('<rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>'),
  up: I('<path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/>'),
  info: I('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>'),
  lock: I('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>'),
};

// Цвет группы мышц для картинок упражнений.
const GROUP_COLOR = { chest: 'var(--red)', back: 'var(--blue)', legs: 'var(--orange)', glutes: 'var(--pink)', shoulders: 'var(--purple)', biceps: 'var(--teal)', triceps: 'var(--indigo)', core: 'var(--green)', cardio: 'var(--pink)', other: 'var(--muted)' };
const TIP_ICON = { progress: 'trend', recovery: 'moon', balance: 'scaleBal', body: 'person', habit: 'calendar' };

// ───────── Состояние ─────────
let state = L.emptyState();
const ui = { gymQ: '', gymG: '', gymType: '', gymBrand: '', catalogQuery: '', catalogGroup: '', catalogType: '',
  libraryScroll: {}, calMonth: null, bodyMetric: 'weight', segMode: null, period: 28, timer: null, pdfjs: null };

let cloud = null;
let cloudGym = null;
let authView = 'login';
let vaultNeedsPassword = false;
let syncState = 'pending';

function save() {
  if (!cloudConfig) saveState(state);
  else cloud?.save(state);
}
function flush() { return cloudConfig ? cloud?.flush() || Promise.resolve(true) : flushLocal(); }
let snapAt = null; // когда сделана копия перед последним восстановлением из файла
addEventListener('forma-save-failed', () => toast('Не получилось сохранить: память браузера заполнена. Сохрани копию в Настройках.'));
const groupOf = (name) => L.groupOfIn(state, name);
const volumeOf = (w) => L.workoutVolume(w, groupOf);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const $ = (sel, root = document) => root.querySelector(sel);
const parseNum = (s) => { const v = Number(String(s).replace(',', '.').replace(/\s/g, '')); return Number.isFinite(v) ? v : null; };
const completedWorkout = (w) => L.isCompletedWorkout(w, groupOf);
const doneWs = () => state.workouts.filter(completedWorkout);
const recordedWs = () => doneWs().filter((w) => L.workoutSetCount(w, groupOf) > 0);
const newestFirst = (a, b) => toDate(b.date) - toDate(a.date);
const workoutsSorted = () => [...state.workouts].sort(newestFirst);
const latestCompletedWorkout = () => doneWs().sort(newestFirst)[0];
const activeWorkout = () => state.workouts.filter(L.isActiveWorkout).sort((a, b) => toDate(b.startedAt) - toDate(a.startedAt))[0];
const fullMeasurements = () => state.measurements.filter((m) => !m.isPartial && !m.source);
const latestFull = () => fullMeasurements().at(-1) || null;

/** Квадратная картинка упражнения в цвете группы мышц. */
function thumb(name, { animate = false, size = '' } = {}) {
  const g = groupOf(name);
  // Упражнение на тренажёре из зала: вместо схемы-человечка настоящее фото тренажёра.
  // В тренировке (animate) — 3D-анимация упражнения, если она есть.
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
  animate &&= !reducedMotion;
  const vid = animate && exVideoSrc(name);
  if (vid) return `<span class="thumb photo vid ${size}">${animationVideoMarkup(vid, name, { decorative: true })}</span>`;
  const pic = machineFor(name)?.photo;
  if (pic) return `<span class="thumb photo ${size}"><img src="${pic}" alt="" loading="lazy"></span>`;
  return `<span class="thumb ${size}" style="--g:${GROUP_COLOR[g] || 'var(--accent)'}">${figureSVG(name, g, { animate, frame: animate ? null : 1 })}</span>`;
}
/** Диапазон повторов: из программы или из своей тренировки конструктора. */
function rangeFor(w, name) {
  const r = L.programRange(w, name);
  if (r || typeof w.programID !== 'string' || !w.programID.startsWith('tpl:')) return r;
  const t = (state.templates || []).find((x) => x.id === w.programID.slice(4));
  return t?.items.find((i) => i.exercise === name)?.reps || null;
}
const CUSTOM_COLORS = [['#8e8e93', '#636366'], ['#ff6482', '#ff2d55'], ['#ffb340', '#ff9500'], ['#5ac8fa', '#007aff'], ['#d17cff', '#af52de'], ['#4cd964', '#28a745']];
/** Комплекс для дома: готовый или свой. */
function planById(id) {
  const h = homeById(id);
  if (h) return homeScaled(h, doneWs().filter((w) => w.programID === `home:${id}`).length);
  const i = (state.templates || []).findIndex((t) => t.kind === 'home' && t.id === id);
  if (i < 0) return null;
  const t = state.templates[i];
  const [c1, c2] = CUSTOM_COLORS[(i % (CUSTOM_COLORS.length - 1)) + 1];
  return { ...t, custom: true, level: '', equipment: 'Своя тренировка', summary: '', c1, c2 };
}
const isHomeWorkout = (w) => typeof w.programID === 'string' && w.programID.startsWith('home:');
const setGroup = (w, e) => isHomeWorkout(w) ? 'home' : groupOf(e.name);
const markedSet = (w, e, s) => s.isDone !== false && L.validSet(s, setGroup(w, e));
const previousWorkoutEntry = (w, name, before = w.date) => L.previousEntry(
  doneWs().filter((x) => isHomeWorkout(x) === isHomeWorkout(w)), name, before, w.id, groupOf);

function toast(text) {
  $('.toast')?.remove();
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.textContent = text;
  document.body.append(t);
  setTimeout(() => t.remove(), 2600);
}

// ───────── Листы (модальные окна) ─────────
let sheetClose = null;
function openSheet({ title, body, left = 'Отмена', right = null, onRight = null, onOpen = null }) {
  closeSheet();
  const opener = document.activeElement;
  const back = document.createElement('div');
  back.className = 'sheet-back';
  back.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <header><button class="text-btn" data-sheet="left">${esc(left)}</button><h3>${esc(title)}</h3>
    ${right ? `<button class="text-btn" data-sheet="right">${esc(right)}</button>` : '<span style="min-width:70px"></span>'}</header>
    <div class="body">${body}</div></div>`;
  back.addEventListener('click', (e) => {
    if (e.target === back || e.target.closest('[data-sheet="left"]')) closeSheet();
    else if (e.target.closest('[data-sheet="right"]')) onRight?.(back);
  });
  back.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); closeSheet(); }
  });
  document.body.append(back);
  const background = [$('#app'), $('.tabbar'), $('#timer')];
  background.forEach((node) => { node.inert = true; });
  document.body.style.overflow = 'hidden';
  sheetClose = () => {
    back.remove();
    background.forEach((node) => { node.inert = false; });
    document.body.style.overflow = '';
    (opener?.isConnected && !opener.closest('[hidden]') ? opener : $('#view'))?.focus({ preventScroll: true });
  };
  onOpen?.(back);
  if (!back.contains(document.activeElement)) back.querySelector('[data-sheet="left"]').focus({ preventScroll: true });
  return back;
}
function closeSheet() { sheetClose?.(); sheetClose = null; }

function confirmSheet(title, text, action, onYes, danger = true) {
  openSheet({
    title, body: `<p style="margin:0">${esc(text)}</p><button class="btn ${danger ? 'danger' : ''} block" data-yes>${esc(action)}</button>`,
    onOpen: (el) => el.querySelector('[data-yes]').addEventListener('click', () => { closeSheet(); onYes(); }),
  });
}

// ───────── Маршрутизация ─────────
const route = () => parseRoute(location.hash);
const go = (hash) => { location.hash = hash; };
addEventListener('hashchange', () => {
  const previous = document.body.dataset.screen;
  if (previous === 'gym' || previous === 'catalog') ui.libraryScroll[previous] = scrollY;
  $('.toast')?.remove(); closeSheet(); render(true);
});

const premiumIcon = (name) => `<svg class="premium-svg" viewBox="0 0 24 24" aria-hidden="true"><use href="premium-icons.svg#${name}"/></svg>`;
const TABS = [
  ['today', 'Сегодня', 'home', 'today'],
  ['diary', 'Тренировки', 'gym', 'programs'],
  ['library', 'Библиотека', 'layers', 'catalog'],
  ['body', 'Прогресс', 'chart', 'body'],
  ['profile', 'Профиль', 'person', 'profile'],
];
const TAB_TITLE = { today: 'Сегодня', body: 'Прогресс', diary: 'Тренировки', gym: 'Тренажёры', home: 'Дома', ai: 'ИИ-тренер', analytics: 'Динамика', food: 'Питание', profile: 'Профиль' };

function render(scrollTop = false) {
  if (cloudConfig && !cloud?.user()) return;
  $('.tabbar').hidden = false;
  const r = route();
  const views = { today: viewToday, profile: viewProfile, body: viewBody, diary: viewDiary, w: viewWorkout, programs: viewPrograms, catalog: viewCatalog, home: viewHome, plan: viewPlan, build: viewBuild, gym: viewGym, calendar: viewCalendar, advisor: viewAdvisor, ai: viewAI, analytics: viewAnalytics, ex: viewExercise, food: viewFood, settings: viewSettings };
  const v = views[r.name](r.arg);
  if (r.name === 'settings' && r.arg === 'ai') setTimeout(() => { $('#ai-settings')?.scrollIntoView({ block: 'start' }); }, 0);
  const y = scrollY;
  const tab = TAB_OF[r.name];
  document.documentElement.dataset.theme = L.validTheme(state.settings.theme) ? state.settings.theme : 'system';
  document.documentElement.dataset.palette = ['premium', 'energy', 'balance'].includes(state.settings.palette) ? state.settings.palette : 'premium';
  document.body.dataset.screen = r.name;
  document.body.classList.toggle('drive-training-design', !!v.trainingDesign);
  if (r.name !== 'build') ui.draft = null;
  document.body.dataset.tab = tab;
  document.body.classList.toggle('chat-mode', r.name === 'ai');
  document.body.classList.toggle('premium-page', !!v.premium);
  const header = v.premium || `top ${v.top.includes('data-nav') ? 'nav' : ''}`;
  $('#app').innerHTML = `<header class="${header}">${v.top}</header><main class="view ${v.premium ? 'premium-view' : ''} ${v.cls || ''}" id="view" tabindex="-1">${v.html}</main>`;
  $('#tabs').innerHTML = TABS.map(([id, t, ic, href]) => `<a href="#${href}" data-tab-id="${id}" class="${tab === id ? 'on' : ''}" ${tab === id ? 'aria-current="page"' : ''}>${premiumIcon(ic)}<span>${t}</span></a>`).join('');
  document.title = v.title ? `${v.title} · Форма` : 'Форма';
  if (scrollTop && !tourOpen()) $('#view').focus({ preventScroll: true });
  v.after?.();
  scrollTo(0, scrollTop ? ui.libraryScroll[r.name] || 0 : y);
  updateSyncStatus();
  lockUpdate();
}

const todayEyebrow = () => new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
const topTitle = (t, right = '', eyebrow = todayEyebrow()) => `<div class="tt">${eyebrow ? `<span class="date-eyebrow">${esc(eyebrow)}</span>` : ''}<h1>${esc(t)}</h1></div>${right}`;
const topBack = (href, t, right = '') => {
  const back = TAB_TITLE[href.slice(1)] || 'Назад';
  return `<a class="back-btn" href="${href}" data-nav aria-label="Назад: ${esc(back)}">${icon.back}<span>${esc(back)}</span></a><h1 class="small">${esc(t)}</h1><span class="nav-right">${right}</span>`;
};
const banner = (html, btn, ic = icon.info, color = 'var(--orange)') => `<div class="banner"><span class="ic" style="background:${color}">${ic}</span><span class="grow">${html}</span>${btn}</div>`;

function demoBanner() {
  if (!state.demo) return '';
  return banner('Сейчас показаны <b>примерные данные</b>, не твои. Удали их, когда загрузишь свой отчёт.', '<button class="btn small secondary" data-act="clear-demo">Удалить</button>');
}

function sectionNav(label, links, current) {
  return `<nav class="section-nav" aria-label="${label}">${links.map(([id, title]) =>
    `<a href="#${id}" ${id === current ? 'aria-current="page"' : ''}>${title}</a>`).join('')}</nav>`;
}

const workoutNav = (current) => sectionNav('Тренировки', [
  ['diary-program', 'Программа'], ['diary', 'Дневник'], ['diary-history', 'История'],
], current);
const libraryNav = (current) => sectionNav('Каталог', [['catalog', 'Упражнения'], ['gym', 'Оборудование']], current);
const progressNav = (current) => sectionNav('Прогресс', [
  ['body', 'Состав тела'], ['analytics', 'Динамика'], ['analytics-records', 'Рекорды'],
], current);

function nutritionToday(items = state.food.filter((f) => dayKey(f.date) === dayKey(new Date()))) {
  const latest = latestFull();
  const goal = state.settings.nutritionGoal || L.defaultGoal(latest);
  const weight = [...state.measurements].reverse().find((m) => m.values.weight != null)?.values.weight;
  const targets = L.nutritionTargets(latest, weight, goal);
  return { goal, targets, ...nutritionTotals(items) };
}

function nutritionTotals(items) {
  return items.reduce((total, f) => ({
    kcal: total.kcal + f.kcal, protein: total.protein + f.protein,
  }), { kcal: 0, protein: 0 });
}

const preferredTheme = matchMedia('(prefers-color-scheme: dark)');
preferredTheme.addEventListener?.('change', () => {
  const toggle = document.querySelector('.premium-icon[data-act="theme"]');
  if (!toggle || L.validTheme(state.settings.theme) && state.settings.theme !== 'system') return;
  toggle.dataset.theme = preferredTheme.matches ? 'light' : 'dark';
  toggle.setAttribute('aria-label', preferredTheme.matches ? 'Светлая тема' : 'Тёмная тема');
  toggle.innerHTML = premiumIcon(preferredTheme.matches ? 'sun' : 'moon');
});

function themeButton() {
  const current = state.settings.theme;
  const dark = current === 'dark' || (current !== 'light' && preferredTheme.matches);
  return `<button class="premium-icon" data-act="theme" data-theme="${dark ? 'light' : 'dark'}"
    aria-label="${dark ? 'Светлая тема' : 'Тёмная тема'}">${premiumIcon(dark ? 'sun' : 'moon')}</button>`;
}

function premiumHeader(title) {
  return { title, premium: 'premium-head', cls: 'premium-screen',
    top: `<h1>${esc(title)}</h1>${themeButton()}` };
}

function upcomingWorkout(program = L.programById(state.settings.activeProgram)) {
  const workouts = workoutsSorted();
  const active = activeWorkout();
  const planned = workouts.filter((w) => w.planned && !w.finishedAt && dayKeyOf(w.date) >= dayKeyOf(new Date())).at(-1);
  const dayIndex = program ? L.nextDay(program, state.workouts, groupOf) : 0;
  const day = program?.days[dayIndex];
  const workout = active || planned;
  return {
    title: workout?.title || day?.title || 'Первая тренировка',
    label: active ? 'Тренировка идёт' : planned && dayKeyOf(planned.date) !== dayKeyOf(new Date()) ? fmtDay(planned.date) : 'Тренировка сегодня',
    minutes: workout ? estWorkout(workout) : day ? estItems(day.items) : 0,
    exercises: workout?.exercises.length ?? day?.items.length ?? 0,
    href: workout ? `#w-${esc(workout.id)}` : '#diary-program',
    start: active ? `<a class="premium-primary" href="#w-${esc(active.id)}">${premiumIcon('play')} Продолжить тренировку</a>`
      : `<button class="premium-primary" ${planned ? `data-act="w-start" data-id="${esc(planned.id)}"`
        : program ? `data-act="start-program" data-day="${dayIndex}"` : 'data-act="new-workout"'}>${premiumIcon('play')} Начать тренировку</button>`,
  };
}

function weeklyActivity() {
  const now = new Date();
  const monday = L.weekStart(now);
  const today = dayKeyOf(now);
  const completed = new Set(doneWs().map((w) => dayKeyOf(w.date)));
  const plans = new Set(state.workouts.filter((w) => w.planned).map((w) => dayKeyOf(w.date)));
  const todayWorkout = workoutsSorted().find((w) => dayKeyOf(w.date) === today && (w.finishedAt || w.planned || L.isActiveWorkout(w)));
  let count = 0;
  const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((label, i) => {
    const date = new Date(monday);
    date.setDate(date.getDate() + i);
    const key = dayKeyOf(date);
    const done = completed.has(key);
    const planned = plans.has(key);
    if (done) count++;
    return `<button class="premium-day ${done ? 'done' : planned ? 'plan' : ''}" data-act="cal-day" data-day="${key}"
      aria-label="${label}, ${fmtDay(key)}${done ? ', есть завершённая тренировка' : ''}${planned ? ', есть план' : ''}" ${key === today ? 'aria-current="date"' : ''}>${label}<span aria-hidden="true">${done ? '✓' : planned ? '·' : ''}</span></button>`;
  }).join('');
  const detailTitle = todayWorkout?.title || (count ? 'Неделя в движении' : 'Неделя только начинается');
  const detail = todayWorkout
    ? `${todayWorkout.finishedAt ? 'Завершённая тренировка' : todayWorkout.planned ? 'Тренировка запланирована' : 'Тренировка идёт'} · ${estText(estWorkout(todayWorkout))} · ${todayWorkout.exercises.length} ${plural(todayWorkout.exercises.length, 'упражнение', 'упражнения', 'упражнений')}`
    : 'Открой календарь, чтобы выбрать день или запланировать тренировку.';
  return `<section class="premium-week premium-card"><div class="premium-week-head"><div><span class="premium-week-kicker">${count ? 'ТВОЙ РИТМ' : 'НАЧНИ СЕГОДНЯ'}</span><h3>Активность недели</h3>
      <p>7 дней, отметки тренировок и календарь</p></div><a class="premium-week-calendar" href="#calendar">${premiumIcon('cal')}<span>Календарь</span></a></div>
    <div class="premium-week-summary"><div class="premium-week-ring" style="--week-progress:${count / 7 * 100}%"><b>${count}<small>/7</small></b></div>
      <div class="premium-week-count"><strong>${count} ${plural(count, 'активный день', 'активных дня', 'активных дней')}</strong><span>за эту неделю</span></div>
      <a class="premium-week-detail" href="${todayWorkout ? `#w-${encodeURIComponent(todayWorkout.id)}` : '#calendar'}"><small>Сегодня · ${fmtDay(today)}</small><b>${esc(detailTitle)}</b><span>${esc(detail)} <i aria-hidden="true">›</i></span></a></div>
    <div class="premium-week-days-head"><h4>Текущая неделя</h4><a href="#calendar">Перейти к дню →</a></div><div class="premium-days">${days}</div></section>`;
}

function nutritionMeter(label, value, target, unit = '', color = '') {
  const percent = Math.round(value / target * 100);
  return `<a class="premium-card premium-nut" href="#food">
    <div class="premium-label">${label}</div>
    <div class="premium-num">${num(value)}<small> / ${num(target, 0)}${unit}</small></div>
    <div class="premium-meter"><span class="premium-meter-track" aria-hidden="true"><span style="width:${Math.max(0, Math.min(100, percent))}%;${color}"></span></span><span>${percent}%</span></div>
  </a>`;
}

function premiumShortcuts(items) {
  return `<nav class="premium-shortcuts" aria-label="Быстрые переходы">${items.map(([href, label, iconName]) =>
    `<a href="#${href}">${premiumIcon(iconName)}<span>${label}</span></a>`).join('')}</nav>`;
}

function viewToday() {
  const { goal, targets, kcal, protein } = nutritionToday();
  const next = upcomingWorkout();
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 6 ? 'Доброй ночи!' : hour < 12 ? 'Доброе утро!' : hour < 18 ? 'Добрый день!' : 'Добрый вечер!';
  return {
    title: 'Сегодня', premium: 'premium-hero',
    top: `<div class="premium-brand">Форма <b>2.0</b></div>
      <p class="premium-date">Сегодня, ${now.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}</p>
      <div class="premium-tools">${themeButton()}<a href="#calendar" aria-label="Календарь">${premiumIcon('cal')}</a></div>
      <h1>${greeting}</h1><p class="premium-subtitle">Время для прогресса</p>`,
    html: `<section class="premium-card premium-today-metrics" aria-label="Сегодняшние показатели">
      <a class="premium-calorie-ring" href="#food" style="--day-progress:${Math.max(0, Math.min(100, kcal / targets.kcal * 100))}%">
        <span>${premiumIcon('chart')}</span><b>${num(kcal, 0)}</b><small>из ${num(targets.kcal, 0)} ккал</small></a>
      <div class="premium-today-stats"><a href="#food"><span>${premiumIcon('chart')}</span><b>${num(protein, 0)} г</b><small>белок</small></a>
        <a href="#profile-goal"><span>${premiumIcon('ai')}</span><b>${goalTitle(goal)}</b><small>твоя цель</small></a></div>
      </section>
      ${demoBanner()}
      <section class="premium-card premium-workout"><div class="premium-row">
        <span class="premium-label">${esc(next.label)}</span><a class="premium-chevron" href="${next.href}" aria-label="Подробнее о тренировке">›</a></div>
        <h2>${esc(next.title)}</h2><div class="premium-meta">
        ${next.minutes ? `<span>${premiumIcon('clock')} ${estText(next.minutes)}</span>` : ''}
        <span>${premiumIcon('gym')} ${next.exercises} ${plural(next.exercises, 'упражнение', 'упражнения', 'упражнений')}</span>
        </div>${next.start}</section>
      <h3 class="premium-section">Питание сегодня</h3>
      <div class="premium-nutrition">${nutritionMeter('Калории', kcal, targets.kcal)}
        ${nutritionMeter('Белок', protein, targets.protein, ' г')}</div>
      ${weeklyActivity()}
      ${premiumShortcuts([['food', 'Питание', 'chart'], ['programs', 'Программы', 'gym'], ['catalog', 'Библиотека', 'layers'], ['body', 'Прогресс', 'chart']])}`,
  };
}

const THEMES = [['system', 'Системная'], ['light', 'Светлая'], ['dark', 'Тёмная']];
const goalTitle = (id) => id === 'gain' ? 'Набор мышечной массы' : L.GOALS[id].title;

function premiumTile(iconName, title, detail, href, action = '') {
  const content = `${premiumIcon(iconName)}<strong>${title}</strong><small>${detail}</small>`;
  return href ? `<a class="premium-card premium-tile" href="${href}">${content}</a>`
    : `<button class="premium-card premium-tile" ${action}>${content}</button>`;
}

function premiumLine(iconName, title, detail, href, action = '') {
  const content = `${premiumIcon(iconName)}<span>${title}<small>${detail}</small></span><b aria-hidden="true">›</b>`;
  return href ? `<a class="premium-line" href="${href}">${content}</a>`
    : `<button class="premium-line" ${action}>${content}</button>`;
}

const favoriteKey = (kind, id) => `${kind}:${id}`;
const isFavorite = (kind, id) => L.cleanFavorites(state.settings.favorites).includes(favoriteKey(kind, id));

function favoriteButton(kind, id, title) {
  return `<button class="icon-btn" data-act="favorite" data-kind="${kind}" data-id="${esc(id)}" aria-label="Избранное: ${esc(title)}" aria-pressed="${isFavorite(kind, id)}">${icon.heart}</button>`;
}

function viewFavorites() {
  const items = L.cleanFavorites(state.settings.favorites).flatMap((key) => {
    const split = key.indexOf(':');
    const kind = key.slice(0, split), id = key.slice(split + 1);
    const item = kind === 'program' ? L.programById(id) : kind === 'home' ? planById(id)
      : kind === 'template' ? state.templates.find((t) => t.id === id)
      : kind === 'exercise' ? state.exercises.find((e) => e.name === id)
      : machines().find((m) => m.id === id);
    if (!item) return [];
    const title = item.title || item.name;
    const content = `<span class="grow title">${esc(title)}</span>${icon.chev}`;
    const target = kind === 'program' ? `#programs-${encodeURIComponent(id)}` : kind === 'home' || item.kind === 'home' ? `#plan-${encodeURIComponent(id)}`
      : kind === 'template' ? `#build-gym-${encodeURIComponent(id)}` : '';
    const open = kind === 'exercise' ? `data-act="exercise-info" data-name="${esc(id)}"` : `data-act="gym-open" data-id="${esc(id)}"`;
    return [`<div class="item">${target ? `<a class="item-main" href="${target}">${content}</a>`
      : `<button class="item-main" ${open}>${content}</button>`}${favoriteButton(kind, id, title)}</div>`];
  });
  return {
    title: 'Избранное', top: topBack('#profile', 'Избранное'),
    html: items.length ? `<section class="card list">${items.join('')}</section>`
      : '<section class="card empty"><h2>В избранном пока пусто</h2><p>Сохраняй программы и материалы из каталога, чтобы быстро вернуться к ним.</p><a class="btn" href="#programs">Программы</a></section>',
  };
}

function viewProfile(section) {
  if (section === 'favorites') return viewFavorites();
  const { goal, targets } = nutritionToday();
  const theme = L.validTheme(state.settings.theme) ? state.settings.theme : 'system';
  const palette = ['premium', 'energy', 'balance'].includes(state.settings.palette) ? state.settings.palette : 'premium';
  const paletteOptions = [['premium', 'Премиум', '#ee4c13'], ['energy', 'Энергия', '#60b800'], ['balance', 'Баланс', '#1685df']];
  const completed = doneWs().length;
  const lastWeight = state.measurements.filter((m) => Number.isFinite(m.values.weight)).sort((a, b) => a.day.localeCompare(b.day)).at(-1);
  const stats = `<div class="premium-profile-stats">
    <div><b>${completed}</b><span>тренировок</span></div>
    <div><b>${state.measurements.length}</b><span>замеров</span></div>
    <div><b>${lastWeight ? `${num(lastWeight.values.weight, 1)} кг` : '—'}</b><span>последний вес</span></div></div>`;
  const controls = section === 'goal' ? `<section class="premium-card premium-panel"><h2>Моя цель</h2>
    <div class="seg" role="group" aria-label="Цель питания">${Object.keys(L.GOALS).map((id) =>
      `<button class="${goal === id ? 'on' : ''}" aria-pressed="${goal === id}" data-act="goal" data-g="${id}">${goalTitle(id)}</button>`).join('')}</div></section>`
    : section === 'theme' ? `<section class="premium-card premium-panel"><h2>Оформление</h2>
    <div class="seg" role="group" aria-label="Тема приложения">${THEMES.map(([id, label]) =>
      `<button class="${theme === id ? 'on' : ''}" aria-pressed="${theme === id}" data-act="theme" data-theme="${id}">${label}</button>`).join('')}</div></section>` : '';
  return {
    ...premiumHeader('Профиль'),
    html: `<section class="premium-card premium-profile-hero"><div class="premium-profile-copy"><p class="premium-label">FORMA 2.0</p><h2>Профиль</h2><p>Твои данные и настройки</p></div><span class="premium-profile-portrait" aria-hidden="true">${premiumIcon('person')}</span></section>
      ${stats}
      <h3 class="premium-section">Мои данные</h3>
      <section class="premium-card premium-panel">
      ${premiumLine('person', 'Мои показатели', lastWeight ? `Вес ${num(lastWeight.values.weight, 1)} кг · замер ${fmtDay(lastWeight.day)}` : 'Добавь первый замер в разделе «Прогресс»', '#body')}
      ${premiumLine('chart', 'Моя цель', goalTitle(goal), '#profile-goal')}
      ${premiumLine('gym', 'Избранное', 'Сохранённые программы и упражнения', '#profile-favorites')}
      ${premiumLine('gym', 'Питание', `${num(targets.kcal, 0)} ккал · ${num(targets.protein, 0)} г белка`, '#food')}
      </section>
      <h3 class="premium-section">Оформление</h3>
      <section class="premium-card premium-panel"><div class="premium-palette-options" role="group" aria-label="Цветовая концепция">${paletteOptions.map(([id, label, color]) => `<button class="premium-palette ${palette === id ? 'selected' : ''}" data-act="palette" data-palette="${id}" aria-pressed="${palette === id}"><i style="--swatch:${color}"></i><span>${label}</span></button>`).join('')}</div>
      <div class="seg" role="group" aria-label="Тема приложения">${THEMES.map(([id, label]) => `<button class="${theme === id ? 'on' : ''}" aria-pressed="${theme === id}" data-act="theme" data-theme="${id}">${label}</button>`).join('')}</div></section>${controls}
      <h3 class="premium-section">Данные и настройки</h3>
      <section class="premium-card premium-panel">
      ${premiumLine('cal', 'Резервная копия', 'Экспорт и восстановление данных', null, 'data-act="backup-options"')}
      ${premiumLine('person', 'Настройки', 'Таймер и предпочтения', '#settings')}
      ${premiumLine('ai', 'Обучение', 'Как пользоваться Формой', null, 'data-act="tour"')}</section>`,
  };
}

// ───────── Тело ─────────
function delta(metric, value, prev) {
  if (value == null || prev == null) return '';
  const d = value - prev;
  const info = METRIC_INFO[metric];
  const unit = metric === 'fatPercent' ? 'п. п.' : info.unit;
  const difference = `${signed(d, info.digits)}${unit ? ` ${unit}` : ''}`;
  if (Math.abs(d) < 1e-9) return '<span class="delta flat">без изменений</span>';
  return `<span class="delta flat">${difference}</span>`;
}

function seriesFor(metric, measurements) {
  return measurements.filter((m) => Number.isFinite(m.values[metric])).map((m) => ({ date: m.day, value: m.values[metric], partial: m.isPartial, measurement: m }));
}

function bodyChart(points, metric, options = {}) {
  if (!points.length) return '<p class="premium-notice">За этот период нет данных по показателю.</p>';
  const info = METRIC_INFO[metric];
  return lineChart(points, { label: info.title, ...options, pointDetails: ({ measurement, value }) => ({
    label: `${fmtDay(measurement.day)}${measurementTime(measurement)} · ${metricValue(value, metric)} · ${measurementSource(measurement)}`,
    day: measurement.day, index: state.measurements.indexOf(measurement),
  }) });
}

function trendLine(points) {
  const recent = points.filter((p) => L.daysBetween(p.date, new Date()) <= 120);
  const slope = L.monthlySlope(recent);
  return slope == null ? null : slope;
}

function viewBody() {
  const measurements = state.measurements.filter((m) => L.isCalendarDay(m.day)).sort((a, b) => a.day.localeCompare(b.day));
  const period = ui.bodyDays || 31;
  const periodMeasurements = L.measurementsInPeriod(measurements, ui.bodyRange || period);
  const previous = viewBodyDetails(measurements, periodMeasurements);
  const types = [['weight', 'Вес'], ['muscleMass', 'Мышцы'], ['fatPercent', 'Жир']];
  const stats = types.map(([metric, label]) => {
    const points = seriesFor(metric, measurements);
    const point = points.at(-1);
    const prior = point && [...points].reverse().find((p) => p.date < point.date)?.value;
    const info = METRIC_INFO[metric];
    return `<button class="premium-card premium-stat" data-act="body-metric" data-m="${metric}" aria-pressed="${ui.bodyMetric === metric}">
      <span class="premium-label">${label}</span><strong>${point ? `${num(point.value, info.digits)} <small>${info.unit}</small>` : '—'}</strong>
      ${point ? `<span class="premium-label">${fmtDay(point.date)}</span>${delta(metric, point.value, prior)}` : ''}</button>`;
  }).join('');
  const points = seriesFor(ui.bodyMetric, periodMeasurements);
  const measurement = measurements.at(-1);
  const previousWeight = measurements.filter((m) => Number.isFinite(m.values.weight)).at(-2);
  const weightChange = measurement && previousWeight ? measurement.values.weight - previousWeight.values.weight : null;
  const label = ui.bodyMetric === 'weight' ? 'Динамика веса' : METRIC_INFO[ui.bodyMetric].title;
  return {
    ...premiumHeader('Прогресс'),
    html: `${progressNav('body')}${demoBanner()}<div class="premium-stats">${stats}</div>
      <section class="premium-card premium-progress-hero"><div><span class="premium-label">ПОСЛЕДНИЙ ЗАМЕР</span><h2>${measurement && Number.isFinite(measurement.values.weight) ? `${num(measurement.values.weight, 1)} <small>кг</small>` : 'Добавь первый замер'}</h2><p>${measurement ? `${fmtDay(measurement.day)}${weightChange == null ? '' : ` · ${weightChange > 0 ? '+' : ''}${num(weightChange, 1)} кг к предыдущему`}` : 'Данные будут отображаться здесь'}</p></div><span class="premium-progress-mark">${premiumIcon('chart')}</span></section>
      <section class="premium-card premium-panel premium-graph">
        <div class="premium-row"><h2>${esc(label)}</h2><select id="premium-body-period" aria-label="Период замеров">
          <option value="31" ${!ui.bodyRange && period === 31 ? 'selected' : ''}>Месяц</option><option value="7" ${!ui.bodyRange && period === 7 ? 'selected' : ''}>Неделя</option>
          <option value="all" ${!ui.bodyRange && period === 'all' ? 'selected' : ''}>Все даты</option><option value="range" ${ui.bodyRange ? 'selected' : ''}>Диапазон</option></select></div>
        ${ui.bodyRange ? `<button class="text-btn" data-act="body-range">${fmtDay(ui.bodyRange.start)} — ${fmtDay(ui.bodyRange.end)}</button>` : ''}
        ${measurement ? bodyChart(points, ui.bodyMetric, { height: 145, label }) : '<p class="premium-notice">Добавь замер, чтобы увидеть динамику.</p>'}</section>
      <section class="premium-card premium-panel"><div class="premium-row"><div><h2>InBody</h2>
        <p class="premium-label">${measurement ? `Последний замер · ${fmtDay(measurement.day)}${measurementTime(measurement)} · ${measurementSource(measurement)}` : 'Замеров пока нет'}</p></div></div>
        <button class="premium-primary" data-act="import-pdf">Импорт PDF InBody</button>
        <button class="btn secondary block" data-act="weigh-in">Записать вес</button>
        ${measurement ? '<button class="btn ghost block" data-act="body-history">История замеров</button>' : ''}</section>
      <details class="premium-card premium-more" ${ui.bodyDetails ? 'open' : ''}><summary>${measurement ? 'Замеры и подробные показатели' : 'Другие способы начать'}</summary><div>${previous.html}</div></details>`,
    after: () => {
      const details = $('.premium-more');
      details.addEventListener('toggle', () => { ui.bodyDetails = details.open; });
      $('#premium-body-period').addEventListener('change', (event) => {
        const value = event.target.value;
        if (value === 'range') {
          event.target.value = ui.bodyRange ? 'range' : String(period);
          bodyRangeSheet(measurements);
          return;
        }
        ui.bodyRange = null; ui.bodyDays = value === 'all' ? value : Number(value); ui.bodyLimit = 12;
        render(); $('#premium-body-period').focus({ preventScroll: true });
      });
    },
  };
}

function bodyRangeSheet(measurements) {
  const range = ui.bodyRange || { start: measurements[0]?.day || dayKey(), end: measurements.at(-1)?.day || dayKey() };
  openSheet({
    title: 'Диапазон замеров',
    body: `<form class="card stack" id="body-range-form" novalidate>
      <div class="field"><label for="body-start">Дата начала</label><input type="date" id="body-start" name="start" value="${range.start}" required aria-describedby="body-range-error"></div>
      <div class="field"><label for="body-end">Дата окончания</label><input type="date" id="body-end" name="end" value="${range.end}" required aria-describedby="body-range-error"></div>
      <p class="form-error" id="body-range-error" role="status" hidden></p>
      <button class="btn block" type="submit">Применить</button><button class="btn secondary block" type="button" data-reset>Сбросить</button></form>`,
    onOpen: (sheet) => {
      const form = $('#body-range-form', sheet);
      const apply = (value) => {
        ui.bodyRange = value; ui.bodyDays = 31; ui.bodyLimit = 12;
        closeSheet(); render(); $('#premium-body-period').focus({ preventScroll: true });
      };
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const { start, end } = Object.fromEntries(new FormData(form));
        if (L.isCalendarDay(start) && L.isCalendarDay(end) && start <= end) { apply({ start, end }); return; }
        const error = $('#body-range-error', form);
        error.textContent = 'Укажи обе даты. Дата начала должна быть не позже даты окончания.';
        error.hidden = false;
        (L.isCalendarDay(start) ? form.elements.end : form.elements.start).focus();
      });
      $('[data-reset]', form).addEventListener('click', () => apply(null));
    },
  });
}

function viewBodyDetails(ms, periodMeasurements) {
  const gear = `<button class="icon-btn" data-act="go" data-to="settings" aria-label="Настройки">${icon.gear}</button>`;
  const importBtn = `<button class="icon-btn" data-act="import-pdf" aria-label="Загрузить отчёт InBody">${icon.upload}</button>`;
  if (!ms.length) {
    return {
      title: 'Прогресс', top: topTitle('Прогресс', gear),
      html: `<section class="card empty">
        <div class="art">${icon.doc}</div>
        <h2>Загрузи отчёт InBody</h2>
        <p>Скачай PDF в приложении DDX Fitness и выбери его здесь. «Форма» разберёт вес, мышцы, жир, сегменты и таблицу истории.</p>
        <button class="btn block" data-act="import-pdf">${icon.upload} Выбрать PDF</button>
        <button class="btn ghost block" data-act="load-demo">Посмотреть на примере</button>
      </section>
      <section class="card"><h2>Уже пользуешься «Формой» на iPhone?</h2>
        <p class="muted small" style="margin:0 0 10px">Сделай резервную копию в настройках приложения и загрузи файл здесь: замеры, тренировки и питание перенесутся.</p>
        <button class="btn secondary block" data-act="import-backup">Загрузить резервную копию</button></section>`,
    };
  }
  const full = [...ms].reverse().find((m) => !m.isPartial && !m.source);
  const prevOf = (metric, before) => [...ms].reverse().find((m) => m.day < before && m.values[metric] != null)?.values[metric];
  const CARD_LOOK = { weight: [icon.scale, 'var(--purple)'], muscleMass: [icon.bolt, 'var(--orange)'], fatPercent: [icon.drop, 'var(--teal)'], fatMass: [icon.drop, 'var(--indigo)'] };
  const metric = ui.bodyMetric;
  const cards = ['weight', 'muscleMass', 'fatPercent', 'fatMass'].map((m) => {
    const src = [...ms].reverse().find((x) => x.values[m] != null);
    if (!src) return '';
    const v = src.values[m];
    const points = seriesFor(m, ms);
    const tr = trendLine(points);
    const [ic, col] = CARD_LOOK[m];
    return `<button class="metric ${m === metric ? 'on' : ''}" style="--accent:${col}" aria-pressed="${m === metric}" data-act="body-metric" data-m="${m}">
      <span class="label">${ic}${METRIC_INFO[m].title}</span>
      <span class="value">${num(v, METRIC_INFO[m].digits)}<small>${METRIC_INFO[m].unit === '%' ? '%' : METRIC_INFO[m].unit}</small></span>
      ${sparkline(points.slice(-10), col)}
      ${delta(m, v, prevOf(m, src.day)) || '<span class="delta flat">первый замер</span>'}
      ${tr != null ? `<span class="delta flat">тренд ${signed(tr, 1)} ${METRIC_INFO[m].unit}/мес</span>` : ''}
    </button>`;
  }).join('');

  const pts = seriesFor(metric, periodMeasurements);
  const range = [...ms].reverse().find((m) => m.ranges?.[metric])?.ranges[metric];
  let tl = null;
  const slope = L.monthlySlope(pts.filter((p) => L.daysBetween(p.date, new Date()) <= 120));
  if (slope != null && pts.length >= 3) {
    const recent = pts.filter((p) => L.daysBetween(p.date, new Date()) <= 120);
    const t = recent.map((p) => toDate(p.date).getTime()), first = Math.min(...t), last = Math.max(...t);
    const mx = t.reduce((a, b) => a + (b - first) / L.DAY_MS, 0) / t.length, my = recent.reduce((a, p) => a + p.value, 0) / recent.length;
    const perDay = slope / 30, span = (last - first) / L.DAY_MS;
    tl = [{ date: new Date(first), value: my - perDay * mx }, { date: new Date(last), value: my + perDay * (span - mx) }];
  }
  const available = Object.keys(METRIC_INFO).filter((m) => ms.some((x) => x.values[m] != null));
  const chart = `<section class="card" id="body-detail-chart">
    <h2>${METRIC_INFO[metric].title}<span class="aside">${pts.length} ${plural(pts.length, 'замер', 'замера', 'замеров')}</span></h2>
    <div class="chips" role="group" aria-label="Показатель состава тела">${available.map((m) => `<button class="chip ${m === metric ? 'on' : ''}" aria-pressed="${m === metric}" data-act="body-metric" data-m="${m}">${METRIC_INFO[m].short}</button>`).join('')}</div>
    <div style="margin-top:10px">${bodyChart(pts, metric, { band: range, trendLine: tl })}</div>
    <div class="legend">${range && pts.length ? `<span style="--c:var(--accent-soft)">норма ${num(range.min)}–${num(range.max)} ${METRIC_INFO[metric].unit}</span>` : ''}${pts.some((p) => p.partial) ? '<span style="--c:var(--fill2)">пустые точки из таблицы истории</span>' : ''}${tl ? '<span style="--c:var(--muted)">пунктир: тренд</span>' : ''}</div>
  </section>`;

  let norms = '';
  if (full) {
    const rows = ['weight', 'muscleMass', 'fatPercent', 'fatMass', 'water', 'protein', 'bone', 'visceralFat', 'bmi', 'fatFreeMass']
      .filter((m) => full.values[m] != null).map((m) => {
        const r = full.ranges?.[m];
        const v = full.values[m];
        const st = r ? (v < r.min ? 'below' : v > r.max ? 'above' : 'normal') : null;
        return `<div class="norm-row"><span class="name">${METRIC_INFO[m].title} ${st ? `<span class="badge ${st}">${L.STATUS_TITLES[st]}</span>` : ''}</span><span class="val">${metricValue(v, m)}</span>${r ? `<div class="bar">${normScale(v, r)}</div>` : ''}</div>`;
      }).join('');
    norms = `<section class="card"><h2>Показатели и нормы<span class="aside">${fmtDay(full.day)}</span></h2>${rows}</section>`;
  }

  let segs = '';
  const reports = [...ms].reverse().filter((m) => !m.isPartial && !m.source);
  const segSources = {
    muscle: reports.find((m) => Object.keys(m.segmentMuscle || {}).length),
    fat: reports.find((m) => Object.keys(m.segmentFat || {}).length),
  };
  if (segSources.muscle || segSources.fat) {
    const mode = ui.segMode || (segSources.muscle ? 'muscle' : 'fat');
    const segSrc = segSources[mode];
    const data = mode === 'muscle' ? segSrc?.segmentMuscle : segSrc?.segmentFat;
    const cells = L.SEGMENTS_ORDER.map((s) => {
      const v = data?.[s];
      return `<div class="seg-cell ${s}">${s === 'trunk' ? `<svg class="silhouette" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="10" r="6" fill="currentColor"/><path d="M20 22h24l-3 20h-4l-2 18h-6l-2-18h-4z" fill="currentColor" opacity="0.85"/><path d="M20 22l-7 18M44 22l7 18" stroke="currentColor" stroke-width="5" stroke-linecap="round" opacity="0.5"/></svg>` : ''}<span class="t">${L.SEGMENT_TITLES[s]}</span><span class="v">${v ? `${num(v.kg, 2)} кг` : '—'}</span>
        ${v?.percent != null ? `<span class="small muted tabular">${num(v.percent, 1)}% нормы</span>` : ''}${v?.status ? `<span><span class="badge ${v.status}">${L.STATUS_TITLES[v.status]}</span></span>` : ''}</div>`;
    }).join('');
    const sm = segSrc?.segmentMuscle;
    const notes = [];
    for (const [a, b, t] of [['leftArm', 'rightArm', 'Руки'], ['leftLeg', 'rightLeg', 'Ноги']]) {
      if (Number.isFinite(sm?.[a]?.kg) && Number.isFinite(sm?.[b]?.kg) && Math.max(sm[a].kg, sm[b].kg) > 0) {
        const diff = Math.abs(sm[a].kg - sm[b].kg) / Math.max(sm[a].kg, sm[b].kg) * 100;
        notes.push(`${t} · разница сторон ${num(diff, 0)}%`);
      }
    }
    segs = `<section class="card"><h2>Сегменты${segSrc ? `<span class="aside">${fmtDay(segSrc.day)}</span>` : ''}</h2>
      <div class="seg" role="group" aria-label="Сегменты состава тела" style="margin-bottom:12px"><button class="${mode === 'muscle' ? 'on' : ''}" aria-pressed="${mode === 'muscle'}" data-act="seg-mode" data-m="muscle">Мышцы</button><button class="${mode === 'fat' ? 'on' : ''}" aria-pressed="${mode === 'fat'}" data-act="seg-mode" data-m="fat">Жир</button></div>
      ${segSrc ? `<div class="body-map">${cells}</div>` : '<p class="premium-notice">По этой группе сегментов нет данных.</p>'}
      ${mode === 'muscle' && notes.length ? `<div class="side-note">${notes.join('. ')}.</div>` : ''}</section>`;
  }

  let goals = '';
  if (full) {
    const kv = [
      ['Обмен веществ', full.values.bmr != null ? `${num(full.values.bmr, 0)} ккал` : null],
      ['Суточная норма', full.dailyCalories != null ? `${num(full.dailyCalories, 0)} ккал` : null],
      ['Идеальный вес', full.idealWeight != null ? `${num(full.idealWeight)} кг` : null],
      ['До идеала: вес', full.toIdealWeight != null ? `${signed(full.toIdealWeight)} кг` : null],
      ['До идеала: жир', full.toIdealFat != null ? `${signed(full.toIdealFat)} кг` : null],
      ['До идеала: мышцы', full.toIdealMuscle != null ? `${signed(full.toIdealMuscle)} кг` : null],
    ].filter((x) => x[1]);
    if (kv.length) goals = `<section class="card"><h2>Обмен и цели<span class="aside">${fmtDay(full.day)}</span></h2><dl class="kv">${kv.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></section>`;
  }

  const limit = ui.bodyLimit || 12;
  const list = [...periodMeasurements].reverse().slice(0, limit).map((m) => {
    const value = m.values[metric];
    const change = value == null ? '' : delta(metric, value, prevOf(metric, m.day)) || '<span class="delta flat">первый замер</span>';
    return `<button class="item" data-act="measurement" data-day="${m.day}" data-index="${state.measurements.indexOf(m)}">
      <div class="grow"><div class="title">${fmtDay(m.day)}${measurementTime(m)}</div><div class="sub">${measurementSource(m)}</div></div>
      <span class="body-history-value"><span class="value">${value == null ? 'Нет данных' : metricValue(value, metric)}</span>${change}</span>${icon.chev}</button>`;
  }).join('');

  const backupNudge = !state.demo && (state.workouts.length + state.measurements.length) > 3 && (!state.settings.lastBackup || L.daysBetween(state.settings.lastBackup, new Date()) > 14)
    ? banner('Сохрани резервную копию, чтобы перенести дневник или восстановить данные.', '<button class="btn small secondary" data-act="export">Сохранить</button>', icon.upload, 'var(--blue)') : '';

  // Сводка: оценка InBody кольцом и мышцы/жир относительно нормы.
  const score = full?.values.score;
  const normFrac = (k) => { const r = full?.ranges?.[k], v = full?.values[k]; return r?.max > 0 && v != null ? Math.min(1, v / r.max) : 0; };
  const summary = full && ['score', 'muscleMass', 'fatPercent'].some((m) => full.values[m] != null) ? `<section class="card rings-card">
      ${rings([{ frac: score != null ? score / 100 : 0, color: 'var(--purple)' }, { frac: normFrac('muscleMass'), color: 'var(--orange)' }, { frac: normFrac('fatPercent'), color: 'var(--teal)' }], { label: 'Сводка последнего отчёта InBody' })}
      <div class="ring-legend">
        <div><div class="l" style="color:var(--purple)">Оценка InBody</div><div class="v">${score != null ? num(score, 0) : '—'}<small> / 100</small></div></div>
        <div><div class="l" style="color:var(--orange)">Мышцы</div><div class="v">${metricValue(full.values.muscleMass, 'muscleMass')}</div></div>
        <div><div class="l" style="color:var(--teal)">Жир</div><div class="v">${metricValue(full.values.fatPercent, 'fatPercent')}</div></div>
      </div></section>
      <p class="footnote">Отчёт InBody · ${fmtDay(full.day)}${measurementTime(full)}${full.conditions ? ` · ${conditionsText(full.conditions)}` : ''}. Кольца мышц и жира показывают долю от верхней границы диапазона отчёта.</p>` : '';

  return {
    title: 'Прогресс', top: topTitle('Прогресс', `${importBtn}${gear}`),
    html: `${backupNudge}${summary}
      <div class="section-title">Показатели</div>
      <div class="grid2">${cards}</div>${chart}${norms}${segs}${goals}
      <section id="body-history" class="card" aria-labelledby="body-history-heading">
        <h2 id="body-history-heading" tabindex="-1">Замеры<span class="aside">${METRIC_INFO[metric].title}</span></h2>
        ${list ? `<div class="list">${list}</div>` : '<p class="premium-notice">За этот период нет замеров.</p>'}
        ${periodMeasurements.length > limit ? '<button class="btn ghost block" data-act="body-more">Показать ещё замеры</button>' : ''}</section>
      <button class="btn block" data-act="import-pdf">${icon.upload} Загрузить новый отчёт</button>`,
  };
}

const TIME_TITLES = { morning: 'утро', day: 'день', evening: 'вечер' };
function conditionsText(c) {
  return [TIME_TITLES[c.timeOfDay] || '', c.fasted ? 'натощак' : 'после еды', c.afterWorkout ? 'после тренировки' : null].filter(Boolean).join(', ');
}
const isStandard = (c) => c && c.timeOfDay === 'morning' && c.fasted && !c.afterWorkout;

function measurementSource(m) {
  if (m.isPartial) return 'История InBody';
  if (m.source === 'manual') return 'Ручной вес';
  if (m.source) return 'Вес из копии';
  return 'Отчёт InBody';
}

function measurementTime(m) {
  return L.isMeasurementTime(m.time) ? ` · ${m.time}` : '';
}

function measurementSheet(day, index) {
  const selected = state.measurements[index];
  const m = selected?.day === day ? selected : state.measurements.find((x) => x.day === day);
  if (!m) return;
  const rows = Object.keys(METRIC_INFO).filter((k) => m.values[k] != null).map((k) => `<dt>${METRIC_INFO[k].title}</dt><dd>${metricValue(m.values[k], k)}</dd>`).join('');
  const metric = ui.bodyMetric;
  const prior = state.measurements.filter((x) => x.day < m.day && x.values[metric] != null).sort((a, b) => a.day.localeCompare(b.day)).at(-1);
  const change = m.values[metric] == null ? 'Нет данных' : delta(metric, m.values[metric], prior?.values[metric]) || 'первый замер';
  openSheet({
    title: `${fmtDay(m.day)}${measurementTime(m)}`, left: 'Закрыть',
    body: `<div class="card"><p class="small muted">${measurementSource(m)}</p><dl class="kv">${rows}</dl>
      <p class="small muted" style="margin:10px 0 0">${METRIC_INFO[metric].title} · ${change}</p>${m.conditions ? `<p class="small muted" style="margin:10px 0 0">Условия: ${conditionsText(m.conditions)}</p>` : ''}${m.isPartial ? '<p class="small muted" style="margin:10px 0 0">Неполный замер: взят из таблицы истории в более позднем отчёте.</p>' : ''}</div>
      <button class="btn danger block" data-del>Удалить замер</button>`,
    onOpen: (el) => el.querySelector('[data-del]').addEventListener('click', () => {
      state.measurements = state.measurements.filter((x) => x !== m);
      save(); closeSheet(); render(); toast('Замер удалён');
    }),
  });
}

function weighInSheet() {
  const today = dayKey();
  openSheet({
    title: 'Записать вес',
    body: `<form class="card stack" id="weigh-in-form" novalidate>
      <div class="field"><label for="weigh-day">Дата замера</label><input id="weigh-day" name="day" type="date" value="${today}" max="${today}" required aria-describedby="weigh-existing weigh-error"></div>
      <div class="field"><label for="weigh-time">Время замера (необязательно)</label><input id="weigh-time" name="time" type="time" aria-describedby="weigh-error"></div>
      <div class="field"><label for="weigh-weight">Вес, кг</label><input id="weigh-weight" name="weight" inputmode="decimal" required aria-describedby="weigh-error"></div>
      <p class="form-error" id="weigh-error" role="status" hidden></p>
      <p class="warn" id="weigh-existing" role="status" hidden></p>
      <button class="btn block" type="submit">Сохранить вес</button></form>`,
    onOpen: (el) => {
      const form = $('#weigh-in-form', el), date = $('#weigh-day', form);
      const submit = $('button[type="submit"]', form), warning = $('#weigh-existing', form), error = $('#weigh-error', form);
      function checkDay() {
        const matches = state.demo ? [] : state.measurements.filter((m) => m.day === date.value);
        const protectedDay = matches.some((m) => m.isPartial || m.source !== 'manual');
        warning.textContent = protectedDay ? 'На эту дату уже есть замер. Он будет сохранён. Выбери другую дату.'
          : matches.length ? 'Ручной вес за эту дату будет заменён.' : '';
        warning.hidden = !matches.length;
        submit.textContent = matches.length && !protectedDay ? 'Заменить вес' : 'Сохранить вес';
        submit.disabled = protectedDay;
        return !protectedDay;
      }
      date.addEventListener('input', checkDay);
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        if ((cloudConfig && !cloud?.user()) || !checkDay()) return;
        for (const input of form.querySelectorAll('input')) input.removeAttribute('aria-invalid');
        const { measurement, field, error: message } = L.manualMeasurement(Object.fromEntries(new FormData(form)));
        if (!measurement) {
          const input = form.elements[field];
          input.setAttribute('aria-invalid', 'true');
          error.textContent = message;
          error.hidden = false;
          input.focus();
          return;
        }
        if (state.demo) clearDemo(false);
        state.measurements = L.mergeMeasurements(state.measurements, [measurement]).list;
        save(); closeSheet(); ui.bodyMetric = 'weight'; render(); toast('Вес сохранён');
      });
      checkDay();
    },
  });
}

// ───────── Импорт PDF ─────────
async function loadPdfJs() {
  if (ui.pdfjs) return ui.pdfjs;
  const lib = await import('./vendor/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href;
  ui.pdfjs = lib;
  return lib;
}

function pickFile(accept, cb) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = accept;
  input.style.display = 'none';
  input.addEventListener('change', () => { const f = input.files?.[0]; input.remove(); if (f) cb(f); });
  document.body.append(input);
  input.click();
}

async function importPdf(file) {
  toast('Читаю отчёт…');
  let report;
  try {
    const pdfjs = await loadPdfJs();
    report = await parsePdf(pdfjs, await file.arrayBuffer());
  } catch (e) {
    toast(e instanceof InBodyError ? e.message : 'Не получилось прочитать PDF. Проверь, что это отчёт InBody из DDX.');
    console.error(e);
    return;
  }
  if (report.date > dayKey(new Date())) { toast('Дата в отчёте из будущего. Проверь файл.'); return; }
  previewReport(report);
}

function previewReport(report) {
  const prevFull = [...fullMeasurements()].reverse().find((m) => m.day < report.date);
  const cond = { timeOfDay: prevFull?.conditions?.timeOfDay || 'morning', fasted: prevFull?.conditions?.fasted ?? true, afterWorkout: prevFull?.conditions?.afterWorkout ?? false };
  const exists = state.demo ? null : state.measurements.find((m) => m.day === report.date);
  const keys = ['weight', 'muscleMass', 'fatPercent', 'fatMass', 'score', 'water', 'protein', 'bone', 'visceralFat', 'bmi', 'fatFreeMass', 'bmr'];
  const rows = keys.filter((k) => report.values[k] != null).map((k) => `<dt>${METRIC_INFO[k].title}</dt><dd>${metricValue(report.values[k], k)}</dd>`).join('');
  const segN = Math.max(Object.keys(report.segmentMuscle).length, Object.keys(report.segmentFat).length);
  const profile = [report.age != null ? `${report.age} лет` : '', report.heightCm != null ? `${num(report.heightCm, 0)} см` : ''].filter(Boolean).join(' · ');
  const condHtml = () => `
    <div class="seg" role="radiogroup" aria-label="Время замера">${['morning', 'day', 'evening'].map((t) => `<button class="${cond.timeOfDay === t ? 'on' : ''}" data-cond-time="${t}">${TIME_TITLES[t][0].toUpperCase() + TIME_TITLES[t].slice(1)}</button>`).join('')}</div>
    <label class="toggle-row"><span class="grow">Натощак</span><input type="checkbox" class="switch" id="cond-fasted" ${cond.fasted ? 'checked' : ''}></label>
    <label class="toggle-row"><span class="grow">После тренировки</span><input type="checkbox" class="switch" id="cond-after" ${cond.afterWorkout ? 'checked' : ''}></label>
    <p class="warn" id="cond-warn" ${prevFull?.conditions && isStandard(prevFull.conditions) !== isStandard(cond) ? '' : 'hidden'}>Прошлый замер был в других условиях (${prevFull?.conditions ? conditionsText(prevFull.conditions) : ''}). Сравнивай такие замеры осторожно: вода и еда сдвигают вес и мышцы на 1–2 кг.</p>`;
  openSheet({
    title: 'Новый замер', right: 'Сохранить',
    body: `<div class="card"><h2>${fmtDay(report.date)}${measurementTime(report)}${profile ? `<span class="aside">${profile}</span>` : ''}</h2><dl class="kv">${rows}</dl>
      <p class="small muted" style="margin:10px 0 0">${segN ? `Сегментный анализ: ${segN} из 5 частей тела. ` : ''}${report.history.length ? `Таблица истории: ${report.history.length} ${plural(report.history.length, 'замер', 'замера', 'замеров')}, прошлые добавятся как неполные.` : ''}</p>
      ${exists ? `<p class="warn" style="margin:8px 0 0">Замер за этот день будет заменён отчётом InBody. Источник существующего замера — ${measurementSource(exists).toLowerCase()}.</p>` : ''}</div>
      <div class="card"><h2>Условия замера</h2><div id="cond">${condHtml()}</div><p class="small muted" style="margin:8px 0 0">Честно сравнивать можно только замеры в одинаковых условиях. Лучше всего утром, натощак, до тренировки.</p></div>`,
    onOpen: (el) => {
      const box = el.querySelector('#cond');
      box.addEventListener('click', (e) => {
        const b = e.target.closest('[data-cond-time]');
        if (b) { cond.timeOfDay = b.dataset.condTime; box.innerHTML = condHtml(); }
      });
      box.addEventListener('change', () => {
        cond.fasted = el.querySelector('#cond-fasted').checked;
        cond.afterWorkout = el.querySelector('#cond-after').checked;
        box.innerHTML = condHtml();
      });
    },
    onRight: () => {
      if (state.demo) clearDemo(false);
      const { list, added } = L.mergeMeasurements(state.measurements, L.measurementsFromReport(report, { ...cond }));
      state.measurements = list;
      save(); closeSheet(); ui.bodyMetric = 'weight';
      go('body'); render(true);
      toast(`Замер сохранён${added > 1 ? `, из истории добавлено ${added - 1}` : ''}`);
    },
  });
}

// ───────── Дневник ─────────
function workoutStats(w) {
  const vol = volumeOf(w), sets = L.workoutSetCount(w, groupOf);
  return [`${w.exercises.length} ${plural(w.exercises.length, 'упражнение', 'упражнения', 'упражнений')}`, `${sets} ${plural(sets, 'подход', 'подхода', 'подходов')}`, vol ? tonnage(vol) : null, w.durationMinutes ? `${w.durationMinutes} мин` : null].filter(Boolean);
}

function workoutPeriodStats(month, offset) {
  const now = new Date();
  const start = month ? new Date(now.getFullYear(), now.getMonth() + offset, 1, 12) : L.weekStart(now);
  if (!month) start.setDate(start.getDate() + offset * 7);
  const end = new Date(start);
  if (month) end.setMonth(end.getMonth() + 1);
  else end.setDate(end.getDate() + 7);
  const startDay = dayKey(start), endDay = dayKey(end);
  const workouts = doneWs().filter((w) => {
    const day = dayKey(w.date);
    return day >= startDay && day < endDay;
  });
  return { start, end, workouts };
}

function workoutStatsCard(month = false, offset = 0) {
  const { start, workouts } = workoutPeriodStats(month, offset);
  const perWeek = L.programById(state.settings.activeProgram)?.perWeek || 3;
  const mins = workouts.reduce((sum, w) => sum + (w.durationMinutes || 0), 0);
  const sets = workouts.reduce((sum, w) => sum + L.workoutSetCount(w, groupOf), 0);
  const days = new Set(workouts.map((w) => dayKey(w.date)));
  const percent = month ? 0 : Math.round(workouts.length / perWeek * 100);
  const score = month ? `${workouts.length}` : `${workouts.length}/${perWeek}`;
  const elapsed = mins > 59 ? `${Math.floor(mins / 60)} ч ${mins % 60} мин` : `${mins} мин`;
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const done = days.has(dayKey(date));
    const label = date.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
    return `<li aria-label="${esc(label)}, ${done ? 'есть тренировка' : 'без тренировки'}"><span>${date.toLocaleDateString('ru-RU', { weekday: 'short' })}</span><b class="${done ? 'done' : ''}" aria-hidden="true">${done ? '✓' : '○'}</b></li>`;
  }).join('');
  return `<section class="card diary-statistics ${month ? 'month-statistics' : ''}">
    <div class="diary-stat-values"><div class="diary-stat-ring" style="--done:${Math.min(100, percent)}%"><div><b>${score}</b><span>${plural(workouts.length, 'тренировка', 'тренировки', 'тренировок')}</span></div></div>
      <dl><div><dt>${icon.clock} Время</dt><dd>${elapsed}</dd></div><div><dt>${icon.dumbbell} Подходы</dt><dd>${sets}</dd></div>
      ${month ? '<div><dt>Дни тренировок</dt><dd>' + days.size + '</dd></div>' : '<div><dt>Цель недели</dt><dd>' + percent + '%</dd></div>'}</dl></div>
    ${month ? '' : `<ul class="diary-stat-days" aria-label="Тренировки по дням">${weekDays}</ul>`}</section>`;
}

function viewDiaryStats() {
  const month = !!ui.diaryStatsMonth;
  const offset = ui.diaryStatsOffset || 0;
  const { start, end } = workoutPeriodStats(month, offset);
  end.setDate(end.getDate() - 1);
  const period = month ? start.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' }) : `${fmtDay(start, false)} — ${fmtDay(end, false)}`;
  const tip = currentTips()[0];
  return {
    title: 'Статистика тренировок', top: topBack('#diary', 'Статистика'), cls: 'drive-diary-stats', trainingDesign: true,
    html: `<div class="seg diary-stat-period" role="group" aria-label="Период">${['Неделя', 'Месяц'].map((label, i) =>
      `<button class="${i === Number(month) ? 'on' : ''}" aria-pressed="${i === Number(month)}" data-act="diary-stat-period" data-month="${i}">${label}</button>`).join('')}</div>
      <div class="diary-stat-navigation"><button class="icon-btn" data-act="diary-stat-step" data-d="-1" aria-label="Предыдущий период">${icon.back}</button>
        <strong aria-live="polite">${esc(period)}</strong><button class="icon-btn" data-act="diary-stat-step" data-d="1" aria-label="Следующий период" ${offset >= 0 ? 'disabled' : ''}>${icon.chev}</button></div>
      ${workoutStatsCard(month, offset)}
      <a class="card advisor-card" href="#advisor"><div class="cat">${icon.bolt} Советник Forma</div>
        ${tip ? `<b>${esc(tip.title)}</b><p>${esc(tip.text)}</p>` : '<p>Открой советник, чтобы посмотреть рекомендации по тренировкам.</p>'}</a>
      <section class="card list">${premiumLine('cal', 'Календарь тренировок', 'Дни с планом и выполнением', '#calendar')}
      ${premiumLine('gym', 'Программа', 'Выбрать или открыть текущий план', '#programs')}
      ${premiumLine('chart', 'Подробная статистика', 'Динамика и рекорды', '#analytics')}</section>`,
  };
}

/** Примерное время: по подходам, отдыху из настроек и личному темпу из истории. */
function estItems(items) {
  return L.estimateMinutes(items.map((x) => (groupOf(x.exercise) === 'cardio' ? { cardio: true, minutes: x.minutes } : { sets: x.sets })), state.settings.restSeconds || 120, L.personalPace(doneWs()));
}
function estWorkout(w) {
  return estItems(w.exercises.map((e) => {
    const work = e.sets.filter((s) => !s.isWarmup);
    return { exercise: e.name, sets: work.length || e.sets.length, minutes: groupOf(e.name) === 'cardio' ? e.sets.reduce((a, s) => a + (s.weight || 0), 0) : 0 };
  }));
}
const estText = (m) => (m ? `≈ ${m} мин` : '');

function workoutRow(w) {
  const first = w.exercises[0]?.name;
  const home = isHomeWorkout(w);
  return `<a class="item" href="#w-${w.id}">${first ? thumb(first) : `<span class="thumb">${icon.dumbbell}</span>`}
    <span class="grow"><span class="title"><b>${esc(w.title)}</b></span>
      <div class="sub">${w.exercises.map((e) => esc(e.name)).slice(0, 3).join(', ') || 'Без упражнений'}${w.exercises.length > 3 ? ` и ещё ${w.exercises.length - 3}` : ''}</div>
      <div class="stat-line">${home ? `<span>${w.durationMinutes || 0} мин</span><span>${w.exercises.length} ${plural(w.exercises.length, 'упражнение', 'упражнения', 'упражнений')}</span>` : workoutStats(w).map((x) => `<span>${x}</span>`).join('')}${w.planned && !home && w.exercises.length ? `<span>${estText(estWorkout(w))}</span>` : ''}
      ${w.planned ? '<span class="badge plan">запланирована</span>' : L.isActiveWorkout(w) ? '<span class="badge normal">идёт</span>' : completedWorkout(w) ? '' : w.finishedAt ? '<span class="badge normal">без выполнения</span>' : '<span class="badge normal">черновик</span>'}</div></span>
    <span class="value small">${fmtDay(w.date, false)}</span>${icon.chev}</a>`;
}

function viewTrainingProgram() {
  const program = L.programById(state.settings.activeProgram);
  const next = upcomingWorkout(program);
  const week = L.weekStart(new Date());
  const count = program ? doneWs().filter((w) => w.programID === program.id && toDate(w.date) >= week).length : 0;
  return {
    ...premiumHeader('Тренировки'),
    html: `${workoutNav('diary-program')}${demoBanner()}
      <section class="premium-card premium-workout"><p class="premium-label">Текущая программа</p>
      <h2>${program ? esc(program.title) : 'Выбери программу'}</h2>
      ${program ? `<div class="premium-meta">${program.perWeek} ${plural(program.perWeek, 'день', 'дня', 'дней')} в неделю</div>
        <div class="premium-progress" aria-hidden="true"><span style="width:${Math.min(100, 100 * count / program.perWeek)}%"></span></div>
        <p class="premium-label" style="margin-top:6px">${count} из ${program.perWeek} тренировок за неделю</p>${next.start}`
        : '<a class="premium-primary" href="#programs">Выбрать программу</a>'}</section>
      <h3 class="premium-section">Выбери тренировку</h3>
      <div class="premium-tilegrid">${premiumTile('gym', 'В зале', 'Программы и упражнения', '#programs')}
      ${premiumTile('home', 'Дома', 'Домашние комплексы', '#home')}
      ${premiumTile('gym', 'Каталог', 'Упражнения и оборудование', '#catalog')}
      ${premiumTile('cal', 'Создать', 'Своя тренировка', '#build-gym')}</div>
      <div class="workout-shortcuts training-links">
        <a class="btn secondary" href="#catalog">${icon.list} Упражнения</a>
        <a class="btn secondary" href="#analytics-records">${premiumIcon('chart')} Рекорды</a>
      </div>
      <h3 class="premium-section">Следующая тренировка</h3>
      <div class="premium-card premium-panel">${premiumLine('gym', esc(next.title),
        next.minutes ? `${estText(next.minutes)} · ${next.exercises} ${plural(next.exercises, 'упражнение', 'упражнения', 'упражнений')}` : 'Дневник тренировок',
        next.href === '#diary-program' ? '#diary' : next.href)}</div>`,
  };
}

function viewDiary(section) {
  if (section === 'program') return viewTrainingProgram();
  if (section === 'stats') return viewDiaryStats();
  if (section === 'templates' || section.startsWith('template-')) return viewGymTemplates(section);
  const history = section === 'history';
  const ws = workoutsSorted().filter((w) => !history || (!w.planned && !L.isActiveWorkout(w)));
  const active = activeWorkout();
  const last = latestCompletedWorkout();
  const program = L.programById(state.settings.activeProgram);
  let next = '';
  if (program) {
    const d = L.nextDay(program, state.workouts, groupOf);
    const day = program.days[d];
    const first = day.items[0]?.exercise;
    next = `<section class="card next-up">
      <div><div class="small muted">${esc(program.title)} · день ${d + 1} из ${program.days.length} · ${estText(estItems(day.items))}</div>
      <h2 style="margin:4px 0 6px;font:700 24px/29px var(--font-display)">${esc(day.title)}</h2>
      <div class="small muted">${day.items.map((i) => esc(i.exercise)).join(' · ')}</div></div>
      ${first ? figureSVG(first, groupOf(first)) : ''}
      <button class="btn block" data-act="start-program" data-day="${d}">${icon.play} Начать тренировку</button></section>`;
  } else {
    next = `<section class="card next-up"><div><div class="small muted">Программа</div><h2 style="margin:4px 0 6px;font:700 24px/29px var(--font-display)">Тренируйся по плану</h2>
      <div class="small muted">«Форма» будет предлагать следующий день и сама прибавлять веса.</div></div>${figureSVG('Жим штанги лёжа', 'chest')}
      <button class="btn block" data-act="go" data-to="programs">Выбрать программу</button></section>`;
  }
  const mine = (state.templates || []).filter((t) => t.kind === 'gym');
  const mineHtml = `<div class="workout-section-heading"><h2>Мои тренировки</h2><a class="text-btn" href="#diary-templates">Все шаблоны</a></div><section class="card list thumbs">
    ${mine.map((t) => `<div class="item"><button class="item-main" data-act="tpl-start" data-id="${t.id}">${t.items[0] ? thumb(t.items[0].exercise) : `<span class="thumb">${icon.dumbbell}</span>`}<span class="grow"><span class="title"><b>${esc(t.title)}</b></span><div class="sub">${t.items.map((x) => esc(x.exercise)).join(', ')}</div>${t.items.length ? `<div class="stat-line"><span>${estText(estItems(t.items))}</span><span>${(() => { const n = t.items.reduce((a, x) => a + (x.sets || 0), 0); return `${n} ${plural(n, 'подход', 'подхода', 'подходов')}`; })()}</span></div>` : ''}</span></button>
      <a class="text-btn" href="#build-gym-${t.id}">Изменить</a>${favoriteButton('template', t.id, t.title)}</div>`).join('')}
    <a class="item" href="#build-gym"><span class="thumb" style="--g:var(--orange)">${icon.plus}</span><span class="grow"><span class="title">Собрать свою тренировку</span><div class="sub">Свои упражнения, подходы и повторы</div></span>${icon.chev}</a></section>`;
  const actions = `<section class="card list">
    <button class="item" data-act="new-workout"><span class="thumb" style="--g:var(--orange)">${active ? icon.play : icon.plus}</span><span class="grow title">${active ? 'Продолжить тренировку' : 'Пустая тренировка'}</span>${icon.chev}</button>
    ${last ? `<button class="item" data-act="repeat-last"><span class="thumb" style="--g:var(--blue)">${icon.repeat}</span><span class="grow"><span class="title">Повторить последнюю</span><div class="sub">${esc(last.title)}</div></span>${icon.chev}</button>` : ''}
    <a class="item" href="#home"><span class="thumb" style="--g:var(--pink)">${icon.home}</span><span class="grow title">Тренировка дома</span>${icon.chev}</a>
    <a class="item" href="#programs"><span class="thumb" style="--g:var(--purple)">${icon.list}</span><span class="grow"><span class="title">Программы</span>${program ? `<div class="sub">${esc(program.title)}</div>` : ''}</span>${icon.chev}</a>
  </section>`;
  let list = '';
  if (!ws.length) {
    list = `<section class="card empty"><div class="art">${icon.dumbbell}</div><h2>${history ? 'История тренировок пока пуста' : 'Тренировок пока нет'}</h2>${history ? '<a class="btn" href="#diary">К дневнику</a>' : '<p>Начни пустую тренировку, выбери программу или позанимайся дома. Подходы из прошлого раза подставятся сами.</p>'}</section>`;
  } else {
    let month = '';
    let group = [];
    const flushGroup = () => { if (group.length) list += `<div class="section-title">${month[0].toUpperCase() + month.slice(1)}</div><section class="card list thumbs">${group.join('')}</section>`; group = []; };
    for (const w of (section === 'history' ? ws : ws.slice(0, 60))) {
      const m = toDate(w.date).toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' }).replace(' г.', '');
      if (m !== month) { flushGroup(); month = m; }
      group.push(workoutRow(w));
    }
    flushGroup();
  }
  const shortcuts = `<div class="workout-shortcuts">
    <a class="btn secondary" href="#home">${icon.home} Дома</a>
    <a class="btn secondary" href="#gym">${icon.dumbbell} Тренажёры</a>
    <a class="btn secondary" href="#build-gym">${icon.plus} Создать</a>
  </div>`;
  return { ...premiumHeader('Тренировки'), trainingDesign: true,
    html: `${workoutNav(history ? 'diary-history' : 'diary')}${demoBanner()}${history ? list : `${next}${shortcuts}${actions}${mineHtml}<section aria-labelledby="diary-stat-title"><div class="workout-section-heading"><h2 id="diary-stat-title">Статистика недели</h2><a class="text-btn" href="#diary-stats">Подробнее</a></div>${workoutStatsCard()}</section>${calendarCard()}${advisorCard()}<a class="btn secondary block" href="#catalog">Справочник упражнений</a>${list}`}` };
}

function viewGymTemplates(section) {
  const templates = state.templates.filter((t) => t.kind === 'gym');
  const chosen = section.startsWith('template-');
  const template = chosen && templates.find((t) => t.id === section.slice('template-'.length));
  const stats = (t) => `${t.items.length} ${plural(t.items.length, 'упражнение', 'упражнения', 'упражнений')}${t.items.length ? ` · ${estText(estItems(t.items))}` : ''}`;
  const tabs = `<nav class="section-nav" aria-label="Шаблоны для зала"><a href="#diary-templates" aria-current="page">Мои шаблоны (${templates.length})</a><a href="#build-gym">Новый шаблон</a></nav>`;
  if (!template) {
    return { title: 'Шаблоны для зала', top: topBack('#diary', 'Шаблоны для зала'), cls: 'drive-builder', trainingDesign: true,
      html: `${tabs}${chosen ? '<p class="card empty" role="status">Шаблон не найден.</p>' : ''}
        ${templates.length ? `<section class="card list thumbs">${templates.map((t) => `<div class="item"><a class="item-main" href="#diary-template-${esc(t.id)}">
          ${t.items[0] ? thumb(t.items[0].exercise) : `<span class="thumb">${icon.dumbbell}</span>`}<span class="grow"><b>${esc(t.title)}</b><small class="sub">${stats(t)}</small></span>${icon.chev}</a>
          ${favoriteButton('template', t.id, t.title)}</div>`).join('')}</section>` : '<section class="card empty"><h2>Своих шаблонов пока нет</h2><p>Собери упражнения и сохрани их для следующей тренировки.</p></section>'}
        <a class="btn block" href="#build-gym">${icon.plus} Создать шаблон</a>` };
  }
  return { title: template.title, top: topBack('#diary-templates', 'Шаблон для зала'), cls: 'drive-builder', trainingDesign: true,
    html: `<section class="card builder-hero"><span class="builder-symbol">${icon.dumbbell}</span><div class="grow"><h2>${esc(template.title)}</h2><span class="muted">${stats(template)}</span></div>${favoriteButton('template', template.id, template.title)}</section>
      <div class="workout-section-heading"><h2>Упражнения (${template.items.length})</h2><a class="text-btn" href="#build-gym-${esc(template.id)}">Изменить</a></div>
      <div class="card list thumbs">${template.items.map((item, i) => `<button class="item" data-act="exercise-info" data-name="${esc(item.exercise)}">
        <span class="builder-order">${i + 1}</span>${thumb(item.exercise)}<span class="grow"><b>${esc(item.exercise)}</b><small class="sub">${item.sets} × ${item.reps[0]}–${item.reps[1]}</small></span>${icon.chev}</button>`).join('')}</div>
      <button class="btn block" data-act="tpl-start" data-id="${esc(template.id)}" ${template.items.length ? '' : 'disabled'}>${icon.play} Начать тренировку</button>` };
}

function emptyWorkout() {
  return { id: L.uid(), date: new Date().toISOString(), title: 'Тренировка', note: '', durationMinutes: null, programID: null, programDay: null, finishedAt: null, exercises: [] };
}

function repeatWorkout(source) {
  const w = emptyWorkout();
  w.title = source.title;
  if (isHomeWorkout(source)) w.programID = source.programID;
  w.exercises = source.exercises.map((e) => ({
    name: e.name,
    sets: e.sets.filter((s) => s.isDone !== false && L.validSet(s, setGroup(source, e))).map(({ count, ...s }) => ({ ...s, isDone: false })),
  })).filter((e) => e.sets.length);
  return w;
}

function resumeWorkout() {
  if (player.el) { toast('Домашняя тренировка уже открыта'); return true; }
  const active = activeWorkout();
  if (!active) return false;
  go(`w-${active.id}`);
  return true;
}

function beginWorkout(w) {
  if (L.isActiveWorkout(w)) return true;
  if (w.finishedAt || completedWorkout(w) || resumeWorkout()) return false;
  const now = new Date().toISOString();
  if (w.planned) w.date = now;
  delete w.planned;
  w.startedAt = now;
  if (!state.workouts.includes(w)) state.workouts.push(w);
  save();
  return true;
}

function isWorkoutDraft(w) {
  return !w.planned && !w.startedAt && !w.finishedAt && !completedWorkout(w);
}

function newWorkout(fromProgram = null, dayIndex = 0) {
  if (resumeWorkout()) return;
  if (state.demo) clearDemo(false);
  const w = fromProgram ? L.workoutFromProgram(fromProgram, dayIndex, doneWs(), groupOf) : emptyWorkout();
  if (beginWorkout(w)) go(`w-${w.id}`);
}

/** Строка про гриф под упражнением со штангой: вес грифа и блины на сторону. */
function barLine(e) {
  const b = L.barInfo(e.name, machineFor(e.name));
  if (!b) return '';
  const w = e.sets.find((x) => !x.isWarmup && x.weight > 0)?.weight;
  const side = L.platesPerSide(w, b);
  return `<div class="ex-meta">Гриф ${num(b.kg, 1)} кг${b.mode === 'plates' ? ', в дневнике только блины' : ''}${side != null ? ` · ${num(w, 2)} кг: по ${num(side, 2)} кг на сторону` : ''}</div>`;
}
/** Отрезок дома: секунды и, если записали, повторы. */
const homeSetText = (s) => (s.count ? `${s.count} повт. за ${s.reps} с` : `${s.reps} с`);
/** Подход строкой: у кардио минуты, километры и уровень, у остальных вес×повторы. */
function setText(s, name, w) {
  if (isHomeWorkout(w)) return homeSetText(s);
  if (groupOf(name) !== 'cardio') return `${num(s.weight, 2)}×${s.reps}`;
  return [s.weight ? `${num(s.weight, 2)} мин` : '', s.reps ? `${num(s.reps, 10)} км` : '', s.level ? `ур. ${num(s.level, 1)}` : ''].filter(Boolean).join(' · ') || '—';
}

// ───────── Календарь тренировок ─────────
const dayKeyOf = (d) => { const x = toDate(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const WORKOUT_MIN_DATE = '1900-01-01';
function dateInputValue(date) {
  const d = toDate(date);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
function workoutMaxDate(w) {
  const now = new Date();
  return w.planned ? `${now.getFullYear() + 10}-12-31` : dayKeyOf(now);
}
const planDateText = (date) => `Запланирована на ${fmtDay(date)}, ${toDate(date).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`;

function saveWorkoutDate(w, input) {
  const d = new Date(input.value);
  const day = input.value.slice(0, 10);
  const error = $('#w-date-error');
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(input.value) || !Number.isFinite(+d) ||
      day < WORKOUT_MIN_DATE || day > workoutMaxDate(w) || dateInputValue(d) !== input.value) {
    input.value = dateInputValue(w.date);
    input.setAttribute('aria-invalid', 'true');
    error.textContent = `Укажи дату от 1900 года ${w.planned ? `до конца ${workoutMaxDate(w).slice(0, 4)} года` : 'до сегодняшнего дня'} и проверь время.`;
    error.hidden = false;
    return;
  }
  w.date = d.toISOString();
  input.removeAttribute('aria-invalid');
  error.hidden = true;
  $('#workout-day').textContent = fmtDay(w.date);
  const plan = $('#workout-plan-date');
  if (plan) plan.textContent = planDateText(w.date);
  save();
}
const calBase = () => { const d = ui.calMonth ? new Date(ui.calMonth) : new Date(); d.setDate(1); d.setHours(12, 0, 0, 0); return d; };
function workoutsByDay() {
  const map = new Map();
  for (const w of state.workouts) { const k = dayKeyOf(w.date); if (!map.has(k)) map.set(k, []); map.get(k).push(w); }
  return map;
}
function monthGrid(base, byDay, small = false) {
  const y = base.getFullYear(), m = base.getMonth();
  const first = (new Date(y, m, 1).getDay() + 6) % 7;
  const days = new Date(y, m + 1, 0).getDate();
  const today = dayKeyOf(new Date());
  let cells = '';
  for (let i = 0; i < first; i++) cells += '<span></span>';
  for (let d = 1; d <= days; d++) {
    const k = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const ws = byDay.get(k) || [];
    const home = ws.length && ws.every((w) => isHomeWorkout(w));
    const plan = ws.length && ws.every((w) => w.planned);
    cells += `<button class="cal-d ${plan ? 'plan' : ws.length ? (home ? 'has home' : 'has') : ''} ${k === today ? 'today' : ''}" data-act="cal-day" data-day="${k}" aria-label="${fmtDay(k)}${ws.length ? `, тренировок: ${ws.length}` : ''}">${d}</button>`;
  }
  return `<div class="cal ${small ? 'small' : ''}"><div class="cal-w">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((t) => `<span>${t}</span>`).join('')}</div><div class="cal-g">${cells}</div></div>`;
}
const monthTitle = (d) => { const t = d.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' }).replace(' г.', ''); return t[0].toUpperCase() + t.slice(1); };
function calendarCard() {
  const base = calBase();
  const byDay = workoutsByDay();
  const prefix = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}`;
  const n = [...byDay.keys()].filter((k) => k.startsWith(prefix)).length;
  return `<div class="section-title">Календарь</div><section class="card cal-card">
    <div class="cal-head"><button class="icon-btn" data-act="cal-month" data-d="-1" aria-label="Прошлый месяц">${icon.back}</button>
    <a href="#calendar" class="grow"><b>${monthTitle(base)}</b><div class="small muted">${n ? `${n} ${plural(n, 'день', 'дня', 'дней')} с тренировкой` : 'Тренировок не было'}</div></a>
    <button class="icon-btn fwd" data-act="cal-month" data-d="1" aria-label="Следующий месяц">${icon.back}</button></div>
    ${monthGrid(base, byDay, true)}</section>`;
}
function viewCalendar() {
  const byDay = workoutsByDay();
  const base = calBase();
  const months = [];
  for (let i = 0; i < 6; i++) { const d = new Date(base); d.setMonth(d.getMonth() - i); months.push(d); }
  const total = (d) => { const p = dayKeyOf(d).slice(0, 7); return [...byDay.entries()].filter(([k, ws]) => k.startsWith(p) && ws.some(completedWorkout)).length; };
  return { title: 'Календарь', top: topBack('#today', 'Календарь'),
    html: months.map((d, i) => `<section class="card cal-card">${i === 0 ? `<div class="cal-head">
      <button class="icon-btn" data-act="cal-month" data-d="-1" aria-label="Прошлый месяц">${icon.back}</button>
      <h2 class="grow">${monthTitle(d)}</h2>
      <button class="icon-btn fwd" data-act="cal-month" data-d="1" aria-label="Следующий месяц">${icon.back}</button></div>` :
    `<h2>${monthTitle(d)}${total(d) ? ` · ${total(d)} ${plural(total(d), 'день', 'дня', 'дней')}` : ''}</h2>`}${monthGrid(d, byDay)}</section>`).join('') +
    '<p class="small muted" style="text-align:center">Зал отмечен акцентным цветом, дом — розовым, планы — контуром. Нажми на любой день, чтобы открыть тренировку или сохранить новую.</p>' };
}
function calDay(k) {
  const ws = workoutsByDay().get(k) || [];
  const date = new Date(`${k}T12:00:00`);
  const title = date.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
  const today = dayKeyOf(new Date());
  const program = L.programById(state.settings.activeProgram);
  const last = latestCompletedWorkout();
  const opt = (kind, id, name, sub, ic, color) => `<button class="item" data-act="plan-day" data-day="${k}" data-kind="${kind}" data-id="${esc(String(id ?? ''))}"><span class="thumb" style="--g:${color}">${ic}</span><span class="grow"><span class="title">${esc(name)}</span>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}</span><span class="add-ic">${icon.plus}</span></button>`;
  const opts = [
    ...(state.templates || []).filter((t) => t.kind === 'gym' && t.items.length).map((t) => opt('tpl', t.id, t.title, `${estText(estItems(t.items))} · ${t.items.map((x) => x.exercise).slice(0, 3).join(', ')}`, icon.dumbbell, 'var(--orange)')),
    ...(program ? (() => { const d = L.nextDay(program, doneWs(), groupOf); return [opt('program', d, program.days[d].title, `${program.title} · день ${d + 1} · ${estText(estItems(program.days[d].items))}`, icon.list, 'var(--purple)')]; })() : []),
    ...(last ? [opt('repeat', last.id, `Как «${last.title}»`, `${fmtDay(last.date, false)} · ${last.exercises.length} ${plural(last.exercises.length, 'упражнение', 'упражнения', 'упражнений')} · ${last.durationMinutes ? `${last.durationMinutes} мин` : estText(estWorkout(last))}`, icon.repeat, 'var(--blue)')] : []),
    opt('empty', '', 'Пустая тренировка', 'Упражнения добавишь потом', icon.plus, 'var(--gray, #8e8e93)'),
  ].join('');
  openSheet({
    title: title[0].toUpperCase() + title.slice(1), left: 'Закрыть',
    body: `${ws.length ? `<section class="card list thumbs">${ws.map(workoutRow).join('')}</section>` : `<p class="muted" style="margin:0">${k > today ? 'На этот день пока ничего нет.' : k === today ? 'Сегодня тренировки ещё не было.' : 'В этот день тренировки не было.'}</p>`}
      ${k === today ? `<button class="btn block" data-act="new-workout">${icon.play} Начать тренировку сейчас</button>` : ''}
      <div class="section-caption" style="margin:4px 0 -4px">Сохранить на этот день</div>
      <section class="card list">${opts}</section>
      <p class="small muted" style="margin:0">Тренировка сохранится в календаре и не начнётся. Открой её в нужный день и отмечай подходы.</p>`,
  });
}

/** Сохраняет тренировку на выбранный день, не открывая её. */
function planDay(k, kind, id, programID = state.settings.activeProgram) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || dayKeyOf(k) !== k || k < WORKOUT_MIN_DATE || k > workoutMaxDate({ planned: true })) {
    toast('Выбери допустимую дату в календаре');
    return;
  }
  let w;
  if (kind === 'tpl') {
    const t = (state.templates || []).find((x) => x.id === id);
    if (!t) return;
    w = L.workoutFromProgram({ id: `tpl:${t.id}`, title: t.title, days: [{ title: t.title, items: t.items }] }, 0, doneWs(), groupOf);
    w.programDay = null;
  } else if (kind === 'program') {
    const program = L.programById(programID);
    if (!program) return;
    w = L.workoutFromProgram(program, +id || 0, doneWs(), groupOf);
  } else {
    const src = kind === 'repeat' ? doneWs().find((x) => x.id === id) : null;
    w = src ? repeatWorkout(src) : emptyWorkout();
  }
  if (state.demo) clearDemo(false);
  const [y, m, d] = k.split('-').map(Number);
  const at = new Date(); at.setFullYear(y, m - 1, d);
  if (k !== dayKeyOf(new Date())) at.setHours(18, 0, 0, 0);
  w.date = at.toISOString();
  w.finishedAt = null;
  w.planned = true;
  for (const e of w.exercises) for (const x of e.sets) x.isDone = false;
  state.workouts.push(w);
  save(); closeSheet(); render(); calDay(k);
  toast(`Сохранено на ${at.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}`);
}

// ───────── Мой зал: свои тренажёры с фото и настройками ─────────
const machines = () => (state.machines ||= []);
const machineFor = (exercise) => {
  const q = String(exercise).toLowerCase();
  return machines().find((x) => x.exercise.toLowerCase() === q) || machines().find((x) => x.exercises?.some((e) => e.name.toLowerCase() === q)) || null;
};
let gymBusy = false;

function addToWorkout(name, sets) {
  if (player.el) { toast('Сначала закончи домашнюю тренировку'); return null; }
  const w = activeWorkout() || emptyWorkout();
  if (isHomeWorkout(w)) { go(`w-${w.id}`); toast('Сначала закончи домашнюю тренировку'); return null; }
  if (!beginWorkout(w)) return null;
  if (!w.exercises.some((e) => e.name === name)) w.exercises.push({ name, sets });
  return w;
}

function lastResult(name) {
  const prev = previousWorkoutEntry({}, name, new Date(Date.now() + 864e5).toISOString());
  if (!prev) return '';
  const sets = L.workingSets(prev.e, setGroup(prev.w, prev.e));
  return sets.length ? `${fmtDay(prev.w.date, false)}: ${sets.map((q) => setText(q, name, prev.w)).join(', ')}` : '';
}

let gymTried = false;
const equipmentGroups = (m) => [...new Set([m.group, ...(m.exercises || []).map((x) => x.group)])];
const equipmentType = (m) => m.type || (m.group === 'cardio' ? L.GROUPS.cardio : '');
const activityTypes = { strength: 'Силовые', cardio: 'Кардио' };
const exerciseType = (e) => e.group === 'cardio' ? 'cardio' : e.group !== 'other' && countable(e.name) ? 'strength' : '';
const libraryGroups = (items, selected, action, all = 'Все группы') => `<div class="chips" role="group" aria-label="Группы мышц">
  ${[['', all], ...Object.entries(L.GROUPS).filter(([g]) => items.includes(g))].map(([g, label]) =>
    `<button class="chip${selected === g ? ' on' : ''}" aria-pressed="${selected === g}" data-act="${action}" data-g="${g}">${label}</button>`).join('')}</div>`;
const libraryFacet = (id, label, options, value) => options.length ? `<label>${label}
  <select id="${id}"><option value="">Все</option>${options.map(([key, text]) =>
    `<option value="${esc(key)}" ${key === value ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select></label>` : '';
const uniqueOptions = (items) => [...new Set(items.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ru')).map((item) => [item, item]);
const libraryFavorites = (scope) => `<label><input type="checkbox" id="${scope}-favorites" ${ui[scope + 'Favorites'] ? 'checked' : ''}> Только избранные</label>`;
const bindLibraryFavorites = (scope, filter) => {
  $(`#${scope}-favorites`)?.addEventListener('change', (event) => { ui[scope + 'Favorites'] = event.target.checked; filter(); });
  filter();
};

function viewGym() {
  const all = machines();
  if (!all.length && !gymSyncing && !gymTried) { gymTried = true; setTimeout(() => syncGymBase(true), 0); }
  const hasKey = !!AI.available();
  const groups = Object.keys(L.GROUPS);
  const listed = all.filter((m) => !ui.gymG || equipmentGroups(m).includes(ui.gymG)).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  const hay = (m) => [m.name, m.brand, equipmentType(m), m.exercise, m.about, ...equipmentGroups(m).map((g) => L.GROUPS[g]),
    ...(m.exercises || []).flatMap((x) => [x.name, x.muscle])].join(' ');
  const tools = `<div class="gym-tools">
    <button class="btn" data-act="${hasKey ? 'gym-find' : 'go'}" data-to="ai" ${gymBusy ? 'disabled' : ''}>${icon.camera} ${gymBusy ? 'Смотрю…' : 'Узнать по фото'}</button>
    <button class="btn secondary" data-act="gym-manual">${icon.plus} Добавить</button></div>`;
  const typeFacet = libraryFacet('gym-type', 'Тип', uniqueOptions(all.map(equipmentType)), ui.gymType);
  const brandFacet = libraryFacet('gym-brand', 'Производитель', uniqueOptions(all.map((m) => m.brand)), ui.gymBrand);
  const filter = all.length ? `<input class="search" id="gym-q" type="search" aria-label="Найти оборудование" placeholder="Поиск: тренажёр, упражнение, мышца" value="${esc(ui.gymQ)}" autocomplete="off">
    ${libraryGroups(all.flatMap(equipmentGroups), ui.gymG, 'gym-group', `Все · ${all.length}`)}
    ${typeFacet || brandFacet ? `<div class="library-facets">${typeFacet}${brandFacet}</div>` : ''}${libraryFavorites('gym')}` : '';
  const card = (m) => `<button class="gym-card" data-act="gym-open" data-id="${esc(m.id)}" data-library-item data-library-favorite="${esc(favoriteKey('machine', m.id))}" data-hay="${esc(hay(m))}" data-type="${esc(equipmentType(m))}" data-brand="${esc(m.brand)}">
      <span class="pic" style="--g:${GROUP_COLOR[m.group] || 'var(--accent)'}">${m.photo ? `<img src="${m.photo}" alt="" loading="lazy">` : thumb(m.exercise)}</span>
      <b>${esc(m.name)}</b><span class="small muted">${m.exercises?.length > 1 ? `${m.exercises.length} ${plural(m.exercises.length, 'упражнение', 'упражнения', 'упражнений')}` : esc(m.exercise !== m.name ? m.exercise : L.GROUPS[m.group])}${m.brand ? ` · ${esc(m.brand)}` : ''}</span>
      ${L.machineSettingsText(m) ? `<span class="small set">${esc(L.machineSettingsText(m))}</span>` : ''}</button>`;
  const cards = all.length ? `<div id="gym-grid" class="stack">${(ui.gymG ? [ui.gymG] : groups).map((g) => {
    const items = ui.gymG ? listed : listed.filter((m) => m.group === g);
    return items.length ? `<section data-library-group><h2 class="section-caption">${L.GROUPS[g]}</h2><div class="gym-grid">${items.map(card).join('')}</div></section>` : '';
  }).join('')}</div><p class="small muted" id="gym-none" role="status" hidden style="text-align:center">Ничего не нашлось</p>`
    : `<section class="card empty"><h2>${gymSyncing ? 'Загружаю тренажёры…' : 'Тренажёры не загрузились'}</h2><p>${gymSyncing ? 'Это пара секунд.' : 'Нужен интернет. Проверь связь и попробуй ещё раз.'}</p>${gymSyncing ? '' : '<button class="btn" data-act="gym-sync">Загрузить ещё раз</button>'}</section>`;
  const files = all.length ? `<div class="section-title">Ещё</div><section class="card list">
    <button class="item" data-act="gym-export"><span class="thumb" style="--g:var(--blue)">${icon.copy}</span><span class="grow"><span class="title">Поделиться своими тренажёрами</span><div class="sub">С настройками сиденья</div></span>${icon.chev}</button>
    <button class="item" data-act="gym-import"><span class="thumb" style="--g:var(--teal)">${icon.up}</span><span class="grow"><span class="title">Загрузить из файла</span><div class="sub">Если друг поделился своими</div></span>${icon.chev}</button></section>` : '';
  return { title: 'Тренажёры', top: topTitle('Тренажёры', '', all.length ? `${all.length} ${plural(all.length, 'тренажёр', 'тренажёра', 'тренажёров')} в зале` : ''), trainingDesign: true, html: `${libraryNav('gym')}${tools}${filter}${cards}${files}`,
    after: () => {
      ui.gymType = $('#gym-type')?.value || '';
      ui.gymBrand = $('#gym-brand')?.value || '';
      bindLibraryFavorites('gym', () => filterLibrary('#gym-none', ui.gymQ, ui.gymType, ui.gymBrand));
    } };
}

async function gymFind() {
  pickFile('image/*', async (f) => {
    gymBusy = true; if (route().name === 'gym') render();
    try {
      const { image, thumb: small } = await aiPhotoFrom(f);
      const photo = await shrinkPhoto(image, 360);
      const refs = machines().filter((x) => x.photo).slice(0, 20);
      const r = await AI.identifyMachine(image, refs, state.exercises.map((e) => e.name), cloud?.invokeAI);
      void small;
      if (r.match != null) { machineSheet(refs[r.match], { found: true }); return; }
      const ex = state.exercises.find((e) => e.name.toLowerCase() === r.exercise.toLowerCase());
      machineSheet({ name: r.name, exercise: ex ? ex.name : r.exercise, group: ex ? ex.group : r.group, settings: '', photo }, { isNew: true, tip: r.tip });
    } catch (e) {
      toast(e.message || 'Не получилось узнать тренажёр');
    } finally {
      gymBusy = false; if (route().name === 'gym') render();
    }
  });
}

/** Уменьшает data URL до max px по длинной стороне (для хранения в «Моём зале»). */
async function shrinkPhoto(url, max) {
  const img = await new Promise((ok, fail) => { const im = new Image(); im.onload = () => ok(im); im.onerror = fail; im.src = url; });
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.7);
}

function machineSheet(m, { isNew = false, found = false, tip = '' } = {}) {
  const last = !isNew ? lastResult(m.exercise) : '';
  const related = m.exercises?.length ? m.exercises : !isNew ? [{ name: m.exercise, group: m.group }] : [];
  const groups = Object.entries(L.GROUPS).map(([k, t]) => `<option value="${k}" ${m.group === k ? 'selected' : ''}>${t}</option>`).join('');
  openSheet({
    title: isNew ? 'Новый тренажёр' : m.name, left: 'Закрыть', right: 'Сохранить',
    body: `${found ? `<div class="gym-found">${icon.check} Это твой тренажёр</div>` : ''}
      ${mediaGalleryMarkup({ name: m.name, photo: m.photo, animation: MACHINE_VIDEO[m.id], reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false })}
      ${!isNew ? `<div class="row"><b>Избранное</b>${favoriteButton('machine', m.id, m.name)}</div>` : ''}
      ${m.about || m.brand || m.ddx ? `<p class="small" style="margin:0">${m.brand ? `<b>${esc(m.brand)}</b>${m.ddx ? ` · №${esc(m.ddx)} в DDX` : ''}<br>` : m.ddx ? `<b>№${esc(m.ddx)} в DDX</b><br>` : ''}${esc(m.about || '')}</p>` : ''}
      <div class="m-tip">${icon.spark}<span><b>Как настроить.</b> ${esc(tip || L.setupHint(m).tip)}</span></div>
      ${L.isBarMachine(m) ? `<div class="section-caption" style="margin:4px 0 -4px">Гриф</div>
      <div class="card m-bar"><label><span>Вес грифа, кг</span><input id="m-bar" inputmode="decimal" maxlength="5" placeholder="${L.BAR_DEFAULT}" value="${m.bar ? num(m.bar, 1).replace(/\s/g, '') : ''}"></label>
        <label><span>В дневник пишу</span><select id="m-barmode"><option value="total">вес с грифом</option><option value="plates" ${m.barMode === 'plates' ? 'selected' : ''}>только блины</option></select></label></div>
      <p class="small muted" style="margin:-4px 0 0">ИИ учтёт гриф, когда советует вес, а в тренировке покажется, сколько блинов вешать на сторону.</p>` : ''}
      <div class="section-caption" style="margin:4px 0 -4px">Мои уровни</div>
      <div class="m-adjust">${(() => { const f = L.setupHint(m).fields; const a = m.adjust || {}; return L.ADJUST.filter(([k]) => !f.length || f.includes(k) || a[k]).map(([k, t]) => `<label><span>${t}</span><input data-adj="${k}" inputmode="text" maxlength="12" placeholder="—" value="${esc(a[k] || '')}"></label>`).join(''); })()}</div>
      ${related.length ? `<div class="section-caption" style="margin:4px 0 -4px">Упражнения</div><div class="card list m-exs">${related.map((x, i) => {
        const result = lastResult(x.name);
        return `<div class="item">${thumb(x.name)}<button type="button" class="grow m-ex-link" data-act="exercise-info" data-name="${esc(x.name)}" data-machine="${esc(m.id)}">
          <span class="title">${esc(x.name)}</span><span class="sub">${esc(x.muscle || L.GROUPS[x.group])}${result ? ` · ${esc(result)}` : ''}</span>
          </button><button class="icon-btn" data-m-ex="${i}" aria-label="Добавить в тренировку: ${esc(x.name)}">${icon.plus}</button></div>`;
      }).join('')}</div>` : ''}
      ${last ? `<p class="small muted" style="margin:0">Прошлый раз ${esc(last)}</p>` : ''}
      <div class="field"><label for="m-name">Название</label><input id="m-name" value="${esc(m.name)}" maxlength="60" placeholder="Например, жим ногами 45°"></div>
      <div class="field"><label for="m-ex">Упражнение</label><input id="m-ex" list="m-ex-list" value="${esc(m.exercise)}" maxlength="60"><datalist id="m-ex-list">${state.exercises.map((e) => `<option value="${esc(e.name)}">`).join('')}</datalist></div>
      <div class="field"><label for="m-group">Мышцы</label><select id="m-group">${groups}</select></div>
      <div class="field"><label for="m-set">Заметка</label><textarea id="m-set" rows="2" maxlength="300" placeholder="Например, валик на 3-й дырке, ручки узкие">${esc(m.settings || '')}</textarea></div>
      <button class="btn block" data-m-workout>${icon.plus} В тренировку</button>
      ${isNew ? '' : '<button class="btn danger block" data-m-del>Удалить тренажёр</button>'}`,
    onRight: (el) => { if (saveMachine(el, m, isNew)) { closeSheet(); render(); toast(isNew ? 'Тренажёр сохранён' : 'Сохранено'); } },
    onOpen: (el) => {
      el.querySelector('#m-ex').addEventListener('change', (e) => { const ex = state.exercises.find((x) => x.name === e.target.value); if (ex) el.querySelector('#m-group').value = ex.group; });
      el.querySelector('[data-m-workout]').addEventListener('click', () => {
        const saved = saveMachine(el, m, isNew);
        if (!saved) return;
        if (state.demo) clearDemo(false);
        const w = addToWorkout(saved.exercise, setsFromPrevious(saved.exercise, new Date().toISOString(), null));
        if (!w) { closeSheet(); render(); return; }
        save(); closeSheet(); go(`w-${w.id}`);
      });
      el.querySelectorAll('[data-m-ex]').forEach((b) => b.addEventListener('click', () => {
        const x = related[+b.dataset.mEx];
        if (state.demo) clearDemo(false);
        const name = aiEnsureExercise({ name: x.name, group: x.group });
        const w = addToWorkout(name, setsFromPrevious(name, new Date().toISOString(), null));
        if (!w) return;
        save(); closeSheet(); go(`w-${w.id}`);
      }));
      el.querySelector('[data-m-del]')?.addEventListener('click', () => { state.machines = machines().filter((x) => x.id !== m.id); save(); closeSheet(); render(); toast('Тренажёр удалён'); });
    },
  });
}

/** Сохраняет форму тренажёра; упражнение заводится в списке, если его не было. */
function saveMachine(el, m, isNew) {
  const name = el.querySelector('#m-name').value.trim();
  if (!name) { toast('Напиши название'); el.querySelector('#m-name').focus(); return null; }
  const exName = el.querySelector('#m-ex').value.trim() || name;
  const group = el.querySelector('#m-group').value;
  const clean = L.cleanMachine({ ...m, id: isNew ? L.uid() : m.id, name, exercise: exName, group, settings: el.querySelector('#m-set').value, ...(el.querySelector('#m-bar') ? { bar: el.querySelector('#m-bar').value.replace(',', '.'), barMode: el.querySelector('#m-barmode').value } : {}), adjust: { ...(m.adjust || {}), ...Object.fromEntries([...el.querySelectorAll('[data-adj]')].map((i) => [i.dataset.adj, i.value])) }, created: m.created || Date.now() });
  const finalEx = aiEnsureExercise({ name: clean.exercise, group: clean.group });
  clean.exercise = finalEx;
  if (isNew) machines().push(clean); else { const i = machines().findIndex((x) => x.id === m.id); if (i >= 0) machines()[i] = clean; else machines().push(clean); }
  Object.assign(m, clean);
  save();
  return clean;
}

let cardioBusy = null;

/** Фото табло кардиотренажёра: ИИ читает минуты, км, уровень и калории и заполняет подход. */
function cardioPhoto(w, ei) {
  const E = w.exercises[ei];
  if (!E) return;
  if (!AI.available()) { toast('Распознавание табло временно отключено'); return; }
  pickFile('image/*', async (f) => {
    const busy = `${w.id}:${ei}`;
    cardioBusy = busy; render();
    try {
      const { image } = await aiPhotoFrom(f);
      const r = await AI.readCardioDisplay(image, E.name, cloud?.invokeAI);
      // Пока ИИ читал табло, данные могли перечитаться: берём тренировку и упражнение заново по id и имени.
      const cw = state.workouts.find((x) => x.id === w.id);
      const CE = cw?.exercises[ei]?.name === E.name ? cw.exercises[ei] : cw?.exercises.find((x) => x.name === E.name);
      if (!CE) return;
      const set = { weight: r.minutes ?? 0, reps: r.km ?? 0, ...(r.level != null ? { level: r.level } : {}), isWarmup: false, isDone: true };
      const recorded = L.validSet(set, 'cardio') && !cw.planned;
      if (recorded) {
        const at = CE.sets.findIndex((x) => !x.isDone && !x.weight && !x.reps);
        CE.sets.splice(at < 0 ? CE.sets.length : at, at < 0 ? 0 : 1, set);
      }
      const line = `${E.name}: ${[r.minutes != null ? `${num(r.minutes, 1)} мин` : '', r.km != null ? `${num(r.km, 2)} км` : '', r.level != null ? `уровень ${num(r.level, 1)}` : '', r.calories != null ? `${r.calories} ккал` : ''].filter(Boolean).join(', ')}`;
      cw.note = (cw.note ? `${cw.note}\n` : '') + line;
      save(); flush();
      toast(`${recorded ? 'Подход записан' : 'Сохранено в заметке'}: ${line.slice(E.name.length + 2)}`);
    } catch (e) {
      toast(e.message || 'Не получилось прочитать табло');
    } finally {
      if (cardioBusy === busy) cardioBusy = null;
      if (route().name === 'w') render();
    }
  });
}

function setsFromPrevious(name, beforeIso, exceptId, programID) {
  const prev = previousWorkoutEntry({ id: exceptId, programID }, name, beforeIso);
  if (!prev) return Array.from({ length: programID?.startsWith('home:') || groupOf(name) === 'cardio' ? 1 : 3 }, () =>
    ({ weight: 0, reps: 0, isWarmup: false, isDone: false }));
  return prev.e.sets.filter((s) => markedSet(prev.w, prev.e, s)).map((s) => ({ weight: s.weight, reps: s.reps, ...(s.level ? { level: s.level } : {}), isWarmup: !!s.isWarmup, isDone: false }));
}

/** Время с начала тренировки: «12:05» или «1:02:30». */
function clockText(w) {
  const sec = Math.max(0, Math.floor((Date.now() - toDate(w.startedAt)) / 1000));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = sec % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`;
}
setInterval(() => { const el = document.getElementById('w-clock'); const w = el && currentWorkout(); if (w?.startedAt) el.textContent = clockText(w); }, 1000);

/** Файл .ics для календаря iPhone: событие на время тренировки и напоминания за час и в момент начала. */
function workoutIcs(w) {
  const t = toDate(w.date);
  const f = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const escI = (x) => String(x).replace(/\\/g, '\\\\').replace(/[,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
  const list = w.exercises.map((e) => { const ws = e.sets.filter((x) => !x.isWarmup); return `${e.name}${ws.length ? `: ${ws.length}×${ws[0].reps}${ws[0].weight ? ` по ${num(ws[0].weight, 1)} кг` : ''}` : ''}`; }).join('\n');
  const url = `${location.origin}${location.pathname}#w-${w.id}`;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Forma//RU', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:${w.id}@forma`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(t)}`, `DTEND:${f(new Date(+t + 3600000))}`,
    `SUMMARY:${escI(`Тренировка: ${w.title}`)}`, `DESCRIPTION:${escI(`${list}\n\nОткрыть в «Форме»: ${url}`)}`, `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escI(`Через час тренировка: ${w.title}`)}`, 'TRIGGER:-PT1H', 'END:VALARM',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escI(`Пора на тренировку: ${w.title}`)}`, 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
function remindWorkout(w) {
  const file = new File([workoutIcs(w)], 'trenirovka.ics', { type: 'text/calendar' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = 'trenirovka.ics';
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  toast('Открой загруженный файл и нажми «Добавить» — календарь напомнит за час и в начале');
}

function validWorkoutRow(w, e, s, ei, si) {
  const invalid = currentWorkout() === w && $(`[data-in][data-e="${ei}"][data-s="${si}"][aria-invalid="true"]`);
  return !invalid && L.validSet(s, setGroup(w, e));
}

function markWorkoutRow(w, ei, si) {
  const e = w.exercises[ei];
  const set = e.sets[si];
  const group = setGroup(w, e);
  if (!validWorkoutRow(w, e, set, ei, si)) {
    toast(group === 'cardio' ? 'Укажи минуты или километры' : group === 'home' ? 'Укажи целое число секунд' : 'Проверь вес и укажи целое число повторов');
    return false;
  }
  if ((w.planned || isWorkoutDraft(w)) && !beginWorkout(w)) return false;
  set.isDone = true;
  save();
  if (L.isActiveWorkout(w)) startTimer(state.settings.restSeconds || 120, w.id, set);
  return true;
}

function finishWorkout(w, how) {
  if (!L.isActiveWorkout(w)) return;
  const total = w.exercises.reduce((n, e) => n + e.sets.length, 0);
  const done = w.exercises.reduce((n, e) => n + e.sets.filter((s) => markedSet(w, e, s)).length, 0);
  const valid = w.exercises.reduce((n, e, ei) => n + e.sets.filter((s, si) => validWorkoutRow(w, e, s, ei, si)).length, 0);
  if (!how && (!done || done < total)) {
    openSheet({
      title: done ? 'Не все подходы отмечены' : 'Нет выполненных подходов', left: 'Назад',
      body: `<p style="margin:0">${done ? `Выполнено ${done} из ${total} подходов. В статистику попадут только выполненные.` : 'В статистику не попадёт запись без выполненных подходов.'}</p>
        ${done ? `<button class="btn block" data-how="drop">Убрать неотмеченные</button>` : ''}
        ${valid > done ? `<button class="btn ${done ? 'secondary' : ''} block" data-how="all">${valid === total ? 'Я сделал все, засчитать' : 'Засчитать заполненные'}</button>` : ''}
        ${done ? '' : '<button class="btn secondary block" data-how="empty">Сохранить без выполнения</button>'}
        <button class="btn ghost block" data-how="back">Вернуться к тренировке</button>`,
      onOpen: (el) => el.addEventListener('click', (ev) => {
        const h = ev.target.closest('[data-how]')?.dataset.how;
        if (!h) return;
        closeSheet();
        if (h !== 'back') finishWorkout(w, h);
      }),
    });
    return;
  }
  w.exercises.forEach((e, ei) => {
    if (how === 'all') e.sets.forEach((s, si) => { s.isDone = markedSet(w, e, s) || validWorkoutRow(w, e, s, ei, si); });
    if (how === 'empty') e.sets.forEach((s) => { s.isDone = false; });
    if (how === 'drop') e.sets = e.sets.filter((s) => markedSet(w, e, s));
  });
  if (how === 'drop') w.exercises = w.exercises.filter((e) => e.sets.length);
  const now = new Date();
  w.finishedAt = now.toISOString();
  const mins = Math.round((now - toDate(w.startedAt)) / 60000);
  if (w.durationMinutes == null && mins > 0 && mins <= 300) w.durationMinutes = mins;
  delete w.startedAt;
  if (ui.timer?.workoutId === w.id) { ui.timer = null; drawTimer(); }
  if (lock.id === w.id) lockStop();
  save(); go('diary'); toast('Тренировка сохранена');
}

function viewWorkout(id) {
  const w = state.workouts.find((x) => x.id === id);
  if (!w) return { title: 'Тренировка', top: topBack('#diary', 'Тренировка'), html: '<section class="card empty"><h2>Тренировка не найдена</h2><a class="btn" href="#diary">К дневнику</a></section>' };
  const active = L.isActiveWorkout(w);
  const next = active && lockNext(w);
  const compact = active && w.exercises.length > 1;
  const selected = Math.max(0, w.exercises.indexOf(ui.selectedWorkoutExercise));
  const editor = w.exercises.includes(ui.selectedWorkoutExercise) ? selected : next ? next.ei : 0;
  const total = w.exercises.reduce((n, e) => n + e.sets.length, 0);
  const completed = w.exercises.reduce((n, e) => n + e.sets.filter((s) => markedSet(w, e, s)).length, 0);
  const percent = total ? Math.round(completed / total * 100) : 0;
  const nextButton = next ? `<button class="btn block workout-primary" data-act="next-set" data-e="${next.ei}" data-s="${next.si}">Следующий подход ${completed + 1}/${total}</button>` : '';
  const index = compact ? `<ol class="workout-index">${w.exercises.map((e, ei) => {
    const finished = e.sets.length > 0 && e.sets.every((set) => markedSet(w, e, set));
    const current = next && next.ei === ei;
    const status = finished ? 'Выполнено' : current ? 'Сейчас' : 'Ожидает';
    const range = rangeFor(w, e.name);
    const rangeText = range ? ` · ${range[0]}–${range[1]} повт.` : '';
    return `<li><button class="workout-index-row" data-act="workout-exercise" data-e="${ei}" aria-pressed="${ei === editor}" aria-controls="workout-editor">
      <span class="workout-order">${ei + 1}</span>${thumb(e.name)}<span class="workout-index-label"><b>${esc(e.name)}</b>
      <small>${e.sets.length} ${plural(e.sets.length, 'подход', 'подхода', 'подходов')}${rangeText} · ${status}</small></span>
      <span class="workout-index-status ${finished ? 'complete' : ''}" aria-hidden="true">${finished ? icon.check : current ? icon.chev : '○'}</span></button></li>`;
  }).join('')}</ol>` : '';
  const blocks = w.exercises.map((e, ei) => {
    if (compact && ei !== editor) return '';
    const g = groupOf(e.name);
    const prev = previousWorkoutEntry(w, e.name);
    const range = rangeFor(w, e.name);
    const sug = prev && !isHomeWorkout(w) ? L.suggest(prev.e.sets, e.name, g, range) : null;
    const isCardio = setGroup(w, e) === 'cardio';
    const prevText = prev ? `Прошлый раз ${fmtDay(prev.w.date, false)}: ${L.workingSets(prev.e, setGroup(prev.w, prev.e)).map((s) => setText(s, e.name, prev.w)).join('; ')}` : 'Первый раз в дневнике';
    const timed = isHomeWorkout(w);
    const note = state.exercises.find((x) => x.name === e.name)?.note;
    let n = 0;
    const rows = e.sets.map((s, si) => {
      const label = s.isWarmup ? 'Р' : String(++n);
      const done = markedSet(w, e, s);
      const current = next && next.ei === ei && next.si === si;
      return `<div class="set-row ${done ? 'done' : ''}${current ? ' next-set-row' : ''}">
        <button class="set-no ${s.isWarmup ? 'warm' : ''}" data-act="toggle-warm" data-e="${ei}" data-s="${si}" aria-label="${label}: ${s.isWarmup ? 'разминочный подход, сделать рабочим' : 'рабочий подход, сделать разминочным'}">${label}</button>
        <input inputmode="decimal" enterkeyhint="next" aria-label="${isCardio ? 'Минуты' : 'Вес, кг'}" data-in="weight" data-e="${ei}" data-s="${si}" value="${s.weight ? num(s.weight, 2).replace(/\s/g, '') : ''}" placeholder="0">
        <input inputmode="${isCardio ? 'decimal' : 'numeric'}" enterkeyhint="${isCardio ? 'next' : 'done'}" aria-label="${isCardio ? 'Километры' : timed ? 'Секунды' : 'Повторы'}" data-in="reps" data-e="${ei}" data-s="${si}" value="${s.reps ? String(s.reps).replace('.', ',') : ''}" placeholder="0">
        ${isCardio ? `<input inputmode="decimal" enterkeyhint="done" aria-label="Уровень сопротивления" data-in="level" data-e="${ei}" data-s="${si}" value="${s.level ? num(s.level, 1).replace(/\s/g, '') : ''}" placeholder="0">` : ''}
        <button class="done-btn ${done ? 'on' : ''}" data-act="toggle-done" data-e="${ei}" data-s="${si}" aria-label="Подход выполнен" aria-pressed="${done}">${icon.check}</button>
        <button class="x-btn" data-act="del-set" data-e="${ei}" data-s="${si}" aria-label="Удалить подход">${icon.x}</button></div>`;
    }).join('');
    return `<section class="card ex-card" ${compact ? 'id="workout-editor"' : ''}>
      ${active && !compact ? `<button class="workout-technique-cover" data-act="exercise-info" data-name="${esc(e.name)}" aria-label="Открыть технику: ${esc(e.name)}">${figureSVG(e.name, g, { animate: false })}<span>${icon.info} Техника</span></button>` : ''}
      <div class="ex-head"><button class="thumb-btn" data-act="exercise-info" data-name="${esc(e.name)}" aria-label="Техника: ${esc(e.name)}">${thumb(e.name, { animate: true, size: 'lg' })}</button>
        <button class="name" data-act="exercise-info" data-name="${esc(e.name)}">${esc(e.name)}<small>${L.GROUPS[g]}${range ? ` · цель ${range[0]}–${range[1]} повт.` : ''}${note ? ` · ${esc(note)}` : ''}</small></button>
        <button class="icon-btn" data-act="ex-menu" data-e="${ei}" aria-label="Действия с упражнением">${icon.more}</button></div>
      <div class="ex-meta">${esc(prevText)}</div>${barLine(e)}${timed && e.sets.some((x) => x.count) ? `<div class="ex-meta">Сегодня: ${e.sets.map((x) => x.count || '—').join(', ')} повт.</div>` : ''}
      ${(() => { const mm = machineFor(e.name); if (!mm) return ''; const st = L.machineSettingsText(mm); return `<button class="my-machine" data-act="gym-open" data-id="${mm.id}">${mm.photo ? `<img src="${mm.photo}" alt="">` : icon.camera}<span class="grow"><b>${esc(mm.name)}</b>${st ? `<span class="m-levels">${esc(st)}</span>` : `<span class="m-hint">${esc(L.setupHint(mm).tip)} <u>Запиши свои уровни</u></span>`}</span>${icon.chev}</button>`; })()}
      ${sug ? `<div class="hint"><div class="grow">Сегодня: <b>${esc(sug.headline)}</b><br><span class="muted small">${esc(sug.reason)}</span></div><button class="btn small secondary" data-act="apply-sug" data-e="${ei}">Подставить</button></div>` : ''}
      <div class="sets ${isCardio ? 'cardio' : ''}"><div class="set-row head"><span>№</span><span>${isCardio ? 'мин' : 'кг'}</span><span>${isCardio ? 'км' : timed ? 'сек' : 'повт'}</span>${isCardio ? '<span>уровень</span>' : ''}<span></span><span></span></div>${rows}</div>
      ${ui.removedSet?.exercise === e ? `<button class="btn secondary block" data-act="restore-set" data-e="${ei}">Вернуть удалённый подход</button>` : ''}
      ${compact ? '' : nextButton}
      ${isCardio ? `<div class="cardio-btns"><button class="btn ghost" data-act="add-set" data-e="${ei}">${icon.plus} Подход</button>
        <button class="btn ghost" data-act="cardio-photo" data-e="${ei}" ${cardioBusy === `${w.id}:${ei}` ? 'disabled' : ''}>${icon.camera} ${cardioBusy === `${w.id}:${ei}` ? 'Читаю табло…' : 'Фото табло'}</button></div>`
        : `<button class="btn ghost block" style="margin-top:6px;min-height:40px" data-act="add-set" data-e="${ei}">${icon.plus} Подход</button>`}
    </section>`;
  }).join('');
  const dateVal = dateInputValue(w.date);
  const vol = volumeOf(w);
  const draft = isWorkoutDraft(w);
  const historical = !w.planned && !active && !draft;
  const details = `<div class="field"><label for="w-title">Название</label><input id="w-title" data-win="title" value="${esc(w.title)}"></div>
    <div class="grid2 dt"><div class="field"><label for="w-date">Дата и время</label><input id="w-date" type="datetime-local" data-win="date" value="${dateVal}" min="${WORKOUT_MIN_DATE}T00:00" max="${workoutMaxDate(w)}T23:59" aria-describedby="w-date-error"><p class="small muted" role="status" id="w-date-error" hidden></p></div>
    <div class="field"><label for="w-dur">Минут</label><input id="w-dur" inputmode="numeric" data-win="durationMinutes" value="${w.durationMinutes ?? ''}" placeholder="—"></div></div>`;
  return {
    title: w.title, cls: active ? 'drive-active-workout' : '', trainingDesign: active,
    top: topBack(historical ? '#diary-history' : '#diary', w.planned ? 'По плану' : 'Тренировка', historical ? `<button class="text-btn" data-act="del-workout">Удалить</button>` : active ? `<button class="icon-btn" data-act="workout-options" aria-label="Действия тренировки">${icon.more}</button>` : ''),
    html: `${w.planned ? `<section class="card plan-card"><div><b id="workout-plan-date">${esc(planDateText(w.date))}</b>
          <div class="small muted">${w.exercises.length ? `Займёт ${estText(estWorkout(w))}. ` : ''}Время можно поменять в деталях. Напоминание можно добавить в системный календарь.</div></div>
          <div class="grid2"><button class="btn" data-act="w-start">${icon.play} Начать сейчас</button><button class="btn secondary" data-act="w-remind">${icon.bell} Напомнить</button></div></section>`
        : draft ? '<section class="card plan-card"><p class="small muted">Это черновик тренировки. Данные подходов сохранятся при старте.</p><button class="btn" data-act="w-start">Начать тренировку</button></section>' : ''}
      <section class="card workout-overview">
        <div class="workout-summary"><div><h2 id="workout-title">${esc(w.title)}</h2><p id="workout-day" ${active ? 'hidden' : ''}>${esc(fmtDay(w.date))}</p>
          ${active ? `<p>Активная тренировка</p><div class="workout-head-metrics">
            <div><b id="w-clock" class="num" aria-label="Время тренировки">${clockText(w)}</b><small>прошло</small></div>
            <div><b class="num">${w.exercises.length}</b><small>${plural(w.exercises.length, 'упражнение', 'упражнения', 'упражнений')}</small></div>
          </div>` : ''}</div>
          ${active ? `<div class="workout-progress-ring" style="--done:${percent}%" aria-hidden="true"><span><b>${completed}/${total}</b><small>подходов</small></span></div>` : ''}</div>
        ${active && total ? `<progress id="workout-progress" aria-label="Выполнено ${completed} из ${total} подходов" value="${completed}" max="${total}"></progress>` : ''}
        ${active ? '' : `<div class="stat-line" id="w-stats">${workoutStats(w).map((s) => `<span>${s}</span>`).join('')}</div>`}
      </section>
      ${active ? `<div class="workout-section-heading"><h2>Упражнения (${w.exercises.length})</h2>${total ? `<span>${percent}%</span>` : ''}</div>` : ''}
      ${index}${compact ? nextButton : ''}
      ${blocks || '<section class="card empty"><p>Добавь первое упражнение. Подходы из прошлого раза подставятся сами.</p></section>'}
      <button class="btn secondary block" data-act="add-exercise">${icon.plus} Добавить упражнение</button>
      <details class="card workout-panel" ${!active ? 'open' : ''}><summary>Заметка к тренировке</summary><div class="field"><label for="w-note">Заметка</label><textarea id="w-note" data-win="note" placeholder="Самочувствие, что поменять в следующий раз">${esc(w.note)}</textarea></div></details>
      <details class="card workout-panel workout-details" ${!active || !w.exercises.length ? 'open' : ''}><summary>Детали тренировки</summary><div class="stack">${details}</div></details>
      ${historical ? `<p class="small muted" style="text-align:center">${completedWorkout(w) ? `Завершена ${fmtDay(w.finishedAt || w.date)}${vol ? `, тоннаж ${tonnage(vol)}` : ''}` : 'Сохранена без выполнения'}</p>` : active ? `<button class="btn block workout-finish" data-act="finish">Завершить тренировку</button>` : '<button class="btn danger block" data-act="del-workout">Удалить тренировку</button>'}`,
  };
}

function currentWorkout() {
  const r = route();
  return r.name === 'w' ? state.workouts.find((x) => x.id === r.arg) : null;
}

function exercisePicker(onPick, title = 'Упражнение') {
  const recentNames = [...new Set(workoutsSorted().flatMap((w) => w.exercises.map((e) => e.name)))].slice(0, 8);
  const listHtml = (q) => {
    const ql = q.trim().toLowerCase();
    const items = state.exercises.filter((e) => !ql || e.name.toLowerCase().includes(ql));
    let html = '';
    if (!ql && recentNames.length) html += `<div class="section-caption">Недавние</div><div class="card list thumbs">${recentNames.map((n) => `<button class="item" data-pick="${esc(n)}">${thumb(n)}<span class="grow"><span class="title">${esc(n)}</span><div class="sub">${L.GROUPS[groupOf(n)]}</div></span></button>`).join('')}</div>`;
    for (const g of Object.keys(L.GROUPS)) {
      const gi = items.filter((e) => e.group === g).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
      if (!gi.length) continue;
      html += `<div class="section-caption">${L.GROUPS[g]}</div><div class="card list thumbs">${gi.map((e) => `<button class="item" data-pick="${esc(e.name)}">${thumb(e.name)}<span class="grow title">${esc(e.name)}</span></button>`).join('')}</div>`;
    }
    if (ql && !items.some((e) => e.name.toLowerCase() === ql)) {
      html = `<div class="card stack"><b>Своё упражнение «${esc(q.trim())}»</b><div class="chips">${Object.entries(L.GROUPS).map(([g, t]) => `<button class="chip" data-new-group="${g}">${t}</button>`).join('')}</div><span class="small muted">Выбери группу мышц, чтобы добавить.</span></div>` + html;
    }
    return html;
  };
  openSheet({
    title,
    body: `<input class="search" id="pick-q" type="search" aria-label="Найти упражнение" placeholder="Поиск или новое упражнение" autocomplete="off"><div id="pick-list" class="stack">${listHtml('')}</div>`,
    onOpen: (el) => {
      const q = el.querySelector('#pick-q');
      const box = el.querySelector('#pick-list');
      q.addEventListener('input', () => { box.innerHTML = listHtml(q.value); });
      box.addEventListener('click', (e) => {
        const p = e.target.closest('[data-pick]');
        const ng = e.target.closest('[data-new-group]');
        if (p) { closeSheet(); onPick(p.dataset.pick); }
        if (ng) {
          const name = q.value.trim().slice(0, 80);
          if (!state.exercises.some((x) => x.name === name)) state.exercises.push({ name, group: ng.dataset.newGroup, isCustom: true, note: '' });
          closeSheet(); onPick(name);
        }
      });
    },
  });
}

/** 3D-анимации техники: короткие зацикленные видео, рендер своей сцены (см. project-files/forma-anim). */
const EX_VIDEO = {
  'Жим гантелей лёжа': 'anim-db-bench.mp4',
  'Жим гантелей на наклонной скамье': 'anim-db-incline.mp4',
  'Жим от груди': 'anim-chest-press.mp4',
  'Шаг и бег на дорожке': 'anim-treadmill.mp4',
  'Бабочка (пек-дек)': 'anim-ddx-babochka.mp4',
  'Тяга горизонтального блока': 'anim-ddx-gorizont-blok.mp4',
  'Тяга верхнего блока': 'anim-ddx-vertikal-rych.mp4',
  'Жим ногами': 'anim-ddx-zhim-nogami.mp4',
  'Разгибание ног в тренажёре': 'anim-ddx-razgibanie-goleni-blok.mp4',
  'Сгибание ног в тренажёре': 'anim-ddx-sgibanie-sidya.mp4',
  'Приседания со штангой': 'anim-ddx-silovaya-stoyka.mp4',
  'Гиперэкстензия': 'anim-ddx-ekstenziya.mp4',
  'Ягодичный мост': 'anim-ddx-yagodichny-most.mp4',
  'Молотки': 'anim-ddx-gantely.mp4',
  'Подъём ног в висе': 'anim-ddx-stoyka-nog.mp4',
  // гантели: у каждого упражнения своя анимация
  'Молот с гантелями': 'anim-ddx-gantely.mp4',
  'Жим гантелей от плеч': 'anim-db-shoulder-press.mp4',
  'Жим гантелей сидя': 'anim-db-shoulder-press.mp4',
  'Отведение плеча с гантелями': 'anim-db-lateral.mp4',
  'Махи гантелями в стороны': 'anim-db-lateral.mp4',
  'Румынская тяга с гантелями': 'anim-db-rdl.mp4',
  'Тяга гантели к поясу с упором': 'anim-db-row.mp4',
  'Тяга гантели в наклоне': 'anim-db-row.mp4',
  'Французский жим с гантелями лёжа': 'anim-db-skull.mp4',
  'Выпады с гантелями с акцентом на ягодицы': 'anim-db-lunge.mp4',
  'Выпады с гантелями': 'anim-db-lunge.mp4',
};
const motionReduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-media-slide]');
  if (button) {
    const carousel = button.closest('.media-carousel');
    const gallery = $('.media-gallery', carousel);
    carousel.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    gallery.scrollTo({ left: Number(button.dataset.mediaSlide) * gallery.clientWidth,
      behavior: motionReduced() ? 'instant' : 'smooth' });
    return;
  }
  const control = event.target.closest('[data-media-play], [data-media-retry]');
  if (!control) return;
  const slide = control.closest('[data-media-animation]');
  const video = $('video', slide);
  if (control.hasAttribute('data-media-retry')) {
    $('[data-media-play]', slide).hidden = false;
    $('[data-media-play]', slide).focus({ preventScroll: true });
    loadAnimation(video, true);
  } else if (video.paused) {
    delete video.dataset.userPaused;
    loadAnimation(video, false, true);
  } else {
    video.dataset.userPaused = 'true';
    video.pause();
  }
});
document.addEventListener('scroll', (event) => {
  const gallery = event.target;
  if (!gallery.matches?.('.media-carousel .media-gallery')) return;
  const active = Math.round(gallery.scrollLeft / gallery.clientWidth);
  for (const button of gallery.parentElement.querySelectorAll('[data-media-slide]')) {
    button.setAttribute('aria-pressed', Number(button.dataset.mediaSlide) === active);
  }
}, true);
const mediaFailure = () => navigator.onLine ? 'Не удалось загрузить 3D-анимацию.' : '3D-анимация недоступна без интернета.';
const mediaStatus = (slide, message, failed = false) => {
  const status = $('[data-media-status]', slide);
  $('p', status).textContent = message;
  status.hidden = !message;
  $('[data-media-retry]', status).hidden = !failed;
};
const loadAnimation = (video, retry = false, manualPlay = false) => {
  if (video.error && !retry) return;
  const slide = video.closest('[data-media-animation]');
  const autoplay = !video.dataset.manual && !video.dataset.userPaused && !motionReduced();
  if (!video.hasAttribute('src') || retry) {
    if (slide) {
      mediaStatus(slide, 'Загружаю 3D-анимацию…');
      video.preload = 'metadata';
    }
    video.src = video.dataset.animSrc;
    video.load();
  }
  if (manualPlay || autoplay) video.play()?.catch?.(() => {});
};
for (const type of ['loadedmetadata', 'playing', 'play', 'pause', 'error']) {
  document.addEventListener(type, (event) => {
    const video = event.target;
    if (!video.matches?.('[data-media-animation] video')) return;
    const slide = video.closest('[data-media-animation]');
    const control = $('[data-media-play]', slide);
    if (type === 'loadedmetadata' || type === 'playing') mediaStatus(slide, '');
    if (type === 'play' || type === 'pause') control.textContent = video.paused ? 'Воспроизвести' : 'Пауза';
    if (type === 'error') {
      mediaStatus(slide, mediaFailure(), true);
      if (document.activeElement === control) $('[data-media-retry]', slide).focus({ preventScroll: true });
      control.hidden = true;
    }
  }, true);
}
for (const type of ['online', 'offline']) addEventListener(type, () => {
  for (const slide of document.querySelectorAll('[data-media-animation]')) {
    if ($('video', slide).error) mediaStatus(slide, mediaFailure(), true);
  }
});
const animationObserver = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.isIntersecting && entry.intersectionRatio >= 0.15) loadAnimation(entry.target);
    else entry.target.pause();
  }
}, { rootMargin: '0px', threshold: 0.15 }) : null;
const observeAnimationVideos = (root) => {
  const videos = [];
  if (root.matches?.('video[data-anim-src]')) videos.push(root);
  videos.push(...(root.querySelectorAll?.('video[data-anim-src]') || []));
  for (const video of videos) {
    if (animationObserver) animationObserver.observe(video);
    else if (!video.closest('.media-carousel')) loadAnimation(video);
  }
};
const releaseAnimationVideos = (root) => {
  const videos = [];
  if (root.matches?.('video[data-anim-src]')) videos.push(root);
  videos.push(...(root.querySelectorAll?.('video[data-anim-src]') || []));
  for (const video of videos) { video.pause(); animationObserver?.unobserve(video); }
};
const animationMutations = new MutationObserver((records) => {
  for (const record of records) {
    for (const node of record.addedNodes) if (node.nodeType === 1) observeAnimationVideos(node);
    for (const node of record.removedNodes) if (node.nodeType === 1) releaseAnimationVideos(node);
  }
});
animationMutations.observe(document.body, { childList: true, subtree: true });
observeAnimationVideos(document);
/** Видео упражнения: своё по названию, иначе анимация тренажёра, к которому оно привязано. */
const exVideoSrc = (name) => EX_VIDEO[name] || MACHINE_VIDEO[machineFor(name)?.id] || '';

function exerciseInfo(name, machineId) {
  const ex = state.exercises.find((x) => x.name === name);
  const info = CATALOG[name];
  const machine = machines().find((m) => m.id === machineId) || machineFor(name);
  const video = EX_VIDEO[name] || MACHINE_VIDEO[machine?.id];
  const group = groupOf(name);
  const poster = machine?.photo || (video ? 'data:image/svg+xml,' + encodeURIComponent(
    figureSVG(name, group, { animate: false }).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" color="#8b65ce" ')
  ) : '');
  const inLibrary = ['gym', 'catalog'].includes(route().name) || (route().name === 'profile' && route().arg === 'favorites');
  const hist = workoutsSorted().filter((w) => w.exercises.some((e) => e.name === name)).slice(0, 5);
  openSheet({
    title: name, left: 'Закрыть',
    body: `${machine?.photo || video ? mediaGalleryMarkup({ name: machine?.name || name, photo: machine?.photo, animation: video, poster, reducedMotion: motionReduced() })
      : `<div class="hero-figure" style="--g:${GROUP_COLOR[group]}">${figureSVG(name, group, { animate: !motionReduced() })}</div>`}
      ${ex ? `<div class="row"><b>Избранное</b>${favoriteButton('exercise', name, name)}</div>` : ''}
      ${machine ? `<div class="m-tip">${icon.spark}<span><b>Как настроить.</b> ${esc(L.setupHint(machine).tip)}${L.machineSettingsText(machine) ? ` <b>Твои уровни: ${esc(L.machineSettingsText(machine))}.</b>` : ''}</span></div>
      <button class="btn secondary block" data-act="gym-open" data-id="${esc(machine.id)}">Оборудование: ${esc(machine.name)}</button>` : ''}
      <div class="card stack"><div class="cat" style="color:${GROUP_COLOR[groupOf(name)]}">${L.GROUPS[groupOf(name)]}</div>${info ? `<div class="muted small" style="margin-top:-6px">${esc(info.muscles)}</div>` : ''}
      ${info?.tips.length ? `<ul class="tips-list">${info.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : (machine?.about ? `<span class="small">${esc(machine.about)}</span>` : '<span class="muted small">Подсказок по технике для этого упражнения нет.</span>')}</div>
      <div class="card"><div class="field"><label for="ex-note">Моя заметка: где тренажёр, настройки сиденья</label><textarea id="ex-note">${esc(ex?.note || '')}</textarea></div></div>
      ${hist.length ? `<div class="section-caption">Последние разы</div><div class="card list">${hist.map((w) => { const e = w.exercises.find((x) => x.name === name); return `<div class="item"><span class="grow"><span class="title">${fmtDay(w.date)}</span><div class="sub tabular">${isHomeWorkout(w) ? e.sets.map(homeSetText).join(', ') : L.workingSets(e).map((s) => setText(s, name, w)).join(', ') || '—'}</div></span></div>`; }).join('')}</div>` : ''}
      <a class="btn secondary block" href="#ex-${encodeURIComponent(name)}">Прогресс по упражнению</a>
      ${inLibrary ? '<button class="btn block" data-catalog-add>В тренировку</button>' : ''}
      ${ex?.isCustom && !state.workouts.some((w) => w.exercises.some((e) => e.name === name)) ? '<button class="btn danger block" data-del-ex>Удалить своё упражнение</button>' : ''}`,
    onOpen: (el) => {
      el.querySelector('[data-catalog-add]')?.addEventListener('click', () => {
        if (state.demo) clearDemo(false);
        const w = addToWorkout(name, setsFromPrevious(name, new Date().toISOString(), null));
        if (!w) return;
        save(); closeSheet(); go(`w-${w.id}`);
      });
      el.querySelector('#ex-note').addEventListener('input', (e) => { if (ex) { ex.note = e.target.value.slice(0, 500); save(); } });
      el.querySelector('[data-del-ex]')?.addEventListener('click', () => { state.exercises = state.exercises.filter((x) => x.name !== name); save(); closeSheet(); render(); });
    },
  });
}

function exerciseMenu(ei) {
  const w = currentWorkout();
  const e = w?.exercises[ei];
  if (!e) return;
  openSheet({
    title: e.name, left: 'Закрыть',
    body: `<button class="btn secondary block" data-m="replace">Заменить упражнение</button>
      ${ei > 0 ? '<button class="btn secondary block" data-m="up">Поднять выше</button>' : ''}
      ${ei < w.exercises.length - 1 ? '<button class="btn secondary block" data-m="down">Опустить ниже</button>' : ''}
      <button class="btn danger block" data-m="delete">Убрать из тренировки</button>`,
    onOpen: (el) => el.addEventListener('click', (ev) => {
      const m = ev.target.closest('[data-m]')?.dataset.m;
      if (!m) return;
      closeSheet();
      if (m === 'replace') {
        exercisePicker((name) => {
          if (e.name === name) return;
          const replace = () => { e.name = name; e.sets = setsFromPrevious(name, w.date, w.id, w.programID); save(); render(); };
          if (e.sets.some((s) => s.isDone)) confirmSheet('Заменить упражнение?', 'Выполненные подходы этого упражнения будут удалены.', 'Заменить', replace);
          else replace();
        }, 'Заменить на');
      } else if (m === 'up' || m === 'down') {
        const j = m === 'up' ? ei - 1 : ei + 1;
        [w.exercises[ei], w.exercises[j]] = [w.exercises[j], w.exercises[ei]];
        save(); render();
      } else if (m === 'delete') {
        w.exercises.splice(ei, 1); save(); render();
      }
    }),
  });
}

// ───────── Таймер отдыха ─────────
let timerTick = null;
let audioCtx = null;
const restSignal = () => L.validRestSignal(state.settings.restSignal) ? state.settings.restSignal : 'both';
const useRestSound = () => ['both', 'sound'].includes(restSignal());
const useRestVibration = () => ['both', 'vibrate'].includes(restSignal());
const restTimeLeft = (timer) => timer.pausedLeft ?? (timer.endsAt - Date.now());
function startTimer(seconds, workoutId, set) {
  ui.timer = { workoutId, set, endsAt: Date.now() + seconds * 1000, notified: false, total: seconds };
  if (useRestSound()) {
    try { audioCtx ||= new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume?.(); } catch { /* без звука */ }
  }
  clearInterval(timerTick);
  timerTick = setInterval(drawTimer, 250);
  drawTimer();
}
function beep() {
  try {
    if (!audioCtx) return;
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = 880; g.gain.value = 0.15; o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + 0.35);
  } catch { /* ignore */ }
}
const restControls = `
    <button data-act="timer-add" data-v="-15" aria-label="Вычесть 15 секунд">−15</button>
    <button data-act="timer-add" data-v="15" aria-label="Добавить 15 секунд">+15</button>
    <button data-act="timer-pause" aria-label="Пауза">${icon.pause}</button>`;
const stopRest = `<button data-act="timer-stop" aria-label="Остановить таймер">${icon.x}</button>`;

function openRestTimer() {
  if (!ui.timer) return;
  const workout = state.workouts.find((w) => w.id === ui.timer.workoutId);
  const exercise = workout?.exercises.find((e) => e.sets.includes(ui.timer.set));
  openSheet({
    title: 'Таймер отдыха', left: 'Закрыть', onOpen: drawTimer,
    body: `<div id="rest-timer-detail" class="rest-timer-detail">
      ${exercise ? `<p class="muted">${esc(exercise.name)}</p>` : ''}
      <div class="time" role="timer"></div><div class="grow" role="status"></div>
      <div class="rest-timer-controls">${restControls}${stopRest}</div>
      <button class="btn secondary" data-act="timer-restart">Начать заново</button>
    </div>`,
  });
}

function drawTimer() {
  const el = $('#timer');
  const detail = $('#rest-timer-detail');
  if (!ui.timer) {
    el.hidden = true;
    document.body.classList.remove('rest-active');
    clearInterval(timerTick);
    if (detail) closeSheet();
    return;
  }
  const left = Math.ceil(restTimeLeft(ui.timer) / 1000);
  const paused = ui.timer.pausedLeft != null;
  if (left <= 0 && !ui.timer.notified) {
    ui.timer.notified = true;
    if (useRestSound()) beep();
    if (useRestVibration()) navigator.vibrate?.([200, 100, 200]);
    lockUpdate();
  }
  if (left < -60) { ui.timer = null; drawTimer(); return; }
  const a = Math.abs(left);
  el.hidden = false;
  document.body.classList.add('rest-active');
  el.classList.toggle('over', left <= 0);
  if (!el.firstChild) el.innerHTML = `<div class="inner">
    <button class="timer-open" data-act="timer-open" aria-label="Открыть таймер отдыха" aria-haspopup="dialog"><span class="time" role="timer"></span></button>
    <span class="grow" role="status"></span>${restControls}${stopRest}</div>`;
  const time = `${left < 0 ? '+' : ''}${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`;
  const status = paused ? 'На паузе' : left > 0 ? 'Отдых' : 'Пора на подход';
  const toggleLabel = paused ? 'Продолжить отдых' : 'Пауза';
  for (const view of detail ? [el, detail] : [el]) {
    const toggle = $('[data-act="timer-pause"]', view);
    if (toggle.getAttribute('aria-label') !== toggleLabel) {
      toggle.setAttribute('aria-label', toggleLabel);
      toggle.innerHTML = paused ? icon.play : icon.pause;
    }
    toggle.disabled = left <= 0 && !paused;
    if ($('.time', view).textContent !== time) $('.time', view).textContent = time;
    if ($('.grow', view).textContent !== status) $('.grow', view).textContent = status;
  }
}

// ───────── Экран блокировки ─────────
// Веб на iPhone не может показать свои кнопки на заблокированном экране, кроме панели плеера.
// Поэтому на время тренировки играет тихий звук, а панель плеера показывает текущий подход:
// ⏭ отмечает подход и запускает отдых, ⏮ отменяет последнюю отметку, пауза ставит режим на паузу.
const lock = { id: null, audio: null, marked: [], paused: false };
const lockSupported = () => 'mediaSession' in navigator;
const lockWorkout = () => (lock.id ? state.workouts.find((x) => x.id === lock.id && L.isActiveWorkout(x)) : null);

/** Следующий неотмеченный подход по порядку (разминочные тоже). */
function lockNext(w) {
  for (let ei = 0; ei < w.exercises.length; ei++) {
    const sets = w.exercises[ei].sets;
    for (let si = 0; si < sets.length; si++) if (!markedSet(w, w.exercises[ei], sets[si])) return { ei, si };
  }
  return null;
}
function lockSetText(w, ei, si) {
  const e = w.exercises[ei], s = e.sets[si];
  const work = e.sets.filter((x) => !x.isWarmup);
  const label = s.isWarmup ? 'разминка' : `подход ${work.indexOf(s) + 1} из ${work.length}`;
  const isCardio = groupOf(e.name) === 'cardio' && !isHomeWorkout(w);
  const what = isCardio ? [s.weight ? `${num(s.weight, 2)} мин` : '', s.reps ? `${s.reps} км` : ''].filter(Boolean).join(', ')
    : isHomeWorkout(w) ? (s.reps ? homeSetText(s) : '')
    : [s.weight ? `${num(s.weight, 2)} кг` : '', s.reps ? `${s.reps} повт.` : ''].filter(Boolean).join(' × ');
  return { name: e.name, label, what };
}
function lockUpdate() {
  if (!lockSupported() || !lock.id) return;
  const w = lockWorkout();
  if (!w) { lockStop(); return; }
  const ms = navigator.mediaSession;
  const nx = lockNext(w);
  const resting = ui.timer?.workoutId === w.id && restTimeLeft(ui.timer) > 0;
  let title, artist;
  if (!nx) { title = 'Все подходы отмечены'; artist = 'Открой «Форму» и заверши тренировку'; }
  else {
    const t = lockSetText(w, nx.ei, nx.si);
    title = resting ? `Отдых · дальше ${t.name}` : `${t.name}`;
    artist = [t.label, t.what].filter(Boolean).join(' · ');
  }
  try {
    ms.metadata = new MediaMetadata({ title, artist, album: lock.paused ? 'Пауза · «Форма»' : '⏭ сделал · ⏮ отменить',
      artwork: [{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-192.png', sizes: '192x192', type: 'image/png' }] });
    ms.playbackState = lock.paused ? 'paused' : 'playing';
    // Полоска на экране блокировки показывает, сколько отдыха прошло.
    if (resting && ui.timer.total && ui.timer.pausedLeft == null) ms.setPositionState?.({ duration: ui.timer.total, position: Math.min(ui.timer.total, Math.max(0, ui.timer.total - restTimeLeft(ui.timer) / 1000)), playbackRate: 1 });
    else ms.setPositionState?.();
  } catch { /* старый Safari: без полоски */ }
}
function lockMark() {
  const w = lockWorkout();
  const nx = w && lockNext(w);
  if (!nx) { lockUpdate(); return; }
  const S = w.exercises[nx.ei].sets[nx.si];
  if (!markWorkoutRow(w, nx.ei, nx.si)) return;
  lock.marked.push(S);
  if (currentWorkout()?.id === w.id) render();
  lockUpdate();
}
function lockUndo() {
  const w = lockWorkout();
  if (!w) return;
  const all = w.exercises.flatMap((e) => e.sets);
  let S;
  while (lock.marked.length && !S) { const c = lock.marked.pop(); if (c.isDone && all.includes(c)) S = c; }
  S ||= all.filter((x) => x.isDone).at(-1);
  if (!S) return;
  S.isDone = false;
  save();
  if (currentWorkout()?.id === w.id) render();
  if (ui.timer?.set === S) { ui.timer = null; drawTimer(); }
  lockUpdate();
}
function lockStart(w) {
  if (!lockSupported()) { toast('Этот браузер не умеет показывать тренировку на экране блокировки'); return; }
  lock.audio ||= Object.assign(new Audio('silence.m4a'), { loop: true, preload: 'auto' });
  lock.id = w.id; lock.marked = []; lock.paused = false;
  const ms = navigator.mediaSession;
  const set = (a, f) => { try { ms.setActionHandler(a, f); } catch { /* действие не поддерживается */ } };
  set('nexttrack', lockMark);
  set('previoustrack', lockUndo);
  set('play', () => { lock.paused = false; lock.audio.play().catch(() => {}); lockUpdate(); });
  set('pause', () => { lock.paused = true; lock.audio.pause(); lockUpdate(); });
  // Без перемотки iOS показывает ⏮ ⏭, а не «±10 секунд».
  for (const a of ['seekbackward', 'seekforward', 'seekto']) set(a, null);
  lock.audio.play().then(() => {
    lockUpdate();
    if (currentWorkout()?.id === w.id) render();
    toast('Готово. Заблокируй телефон: ⏭ на панели плеера отмечает подход');
  }).catch(() => { lock.id = null; toast('Не получилось включить: проверь, что звук не запрещён, и попробуй ещё раз'); });
}
function lockStop() {
  lock.id = null; lock.marked = []; lock.paused = false;
  lock.audio?.pause();
  if (!lockSupported()) return;
  const ms = navigator.mediaSession;
  for (const a of ['nexttrack', 'previoustrack', 'play', 'pause']) { try { ms.setActionHandler(a, null); } catch { /* ignore */ } }
  try { ms.metadata = null; ms.playbackState = 'none'; ms.setPositionState?.(); } catch { /* ignore */ }
}
function lockCard(w) {
  if (!lockSupported() || w.finishedAt || w.planned || !w.exercises.length) return '';
  const on = lock.id === w.id;
  return `<section class="card lock-card ${on ? 'on' : ''}">
    <div class="row"><span class="lock-ic">${on ? icon.next : icon.lock}</span><div class="grow"><b>${on ? 'Подходы отмечаются с экрана блокировки' : 'Отмечать подходы на заблокированном телефоне'}</b>
    <div class="small muted">${on ? 'На панели плеера: ⏭ — подход сделан и пошёл отдых, ⏮ — отменить. Отметка ставит вес и повторы, которые записаны в подходе.' : 'Тренировка появится на экране блокировки, как песня. Музыка из других приложений на это время встанет на паузу.'}</div></div></div>
    <button class="btn ${on ? 'secondary' : ''} block" data-act="${on ? 'lock-off' : 'lock-on'}">${on ? 'Выключить' : 'Включить'}</button>
  </section>`;
}

// ───────── Программы и справочник ─────────
function viewPrograms(selected) {
  const active = state.settings.activeProgram;
  const current = L.programById(selected);
  const cards = (current ? [current] : L.PROGRAMS).map((p) => `<section class="card stack" data-program-id="${esc(p.id)}">
    <div class="row">${thumb(p.days[0].items[0].exercise, { animate: true, size: 'lg' })}<div class="grow"><h2>${esc(p.title)}</h2><div class="small muted">${esc(p.level)} · ${p.perWeek} ${plural(p.perWeek, 'раз', 'раза', 'раз')} в неделю</div>${p.id === active ? '<span class="badge normal">активная</span>' : ''}</div>${favoriteButton('program', p.id, p.title)}</div>
    <p style="margin:0;font-size:15px">${esc(p.summary)}</p>
    ${p.days.map((d, i) => `<details><summary><b>${i + 1}. ${esc(d.title)}</b> <span class="small muted">${estText(estItems(d.items))} · ${d.items.length} упр.</span></summary>
      <div class="list">${d.items.map((x) => `<button class="item" data-act="exercise-info" data-name="${esc(x.exercise)}"><span class="grow">${esc(x.exercise)}</span><span class="small muted">${x.sets}×${x.reps[0]}–${x.reps[1]}</span>${icon.chev}</button>`).join('')}</div>
      <button class="btn secondary block" data-act="plan-program-day" data-id="${esc(p.id)}" data-index="${i}" aria-label="Запланировать: ${esc(d.title)}">В календарь</button></details>`).join('')}
    ${p.id === active ? '<button class="btn secondary" data-act="set-program" data-id="">Отключить программу</button>' : `<button class="btn" data-act="set-program" data-id="${p.id}">Тренироваться по ней</button>`}
  </section>`).join('');
  return {
    ...(current ? { title: current.title, top: topBack('#programs', current.title) } : premiumHeader('Тренировки')),
    trainingDesign: true,
    html: `${current ? workoutNav('diary-program') : sectionNav('Тренировки', [['programs', 'Программы'], ['diary-templates', 'Мои тренировки'], ['build-gym', 'Конструктор']], 'programs')}${current ? '' : `<div class="field"><label for="program-query">Найти программу</label>
      <input id="program-query" type="search" value="${esc(ui.programQuery || '')}"></div>
      <label><input type="checkbox" id="program-favorites" ${ui.programFavorites ? 'checked' : ''}> Только избранные</label>
      <button class="text-btn" id="program-reset" type="button">Сбросить фильтры</button>
      <p id="program-empty" class="card muted" role="status" hidden>Подходящих программ нет.</p>`}
      ${current ? '' : `<section class="premium-card premium-program-focus"><div><span class="premium-label">${active ? 'ТЕКУЩАЯ ПРОГРАММА' : 'ПЛАН ТРЕНИРОВОК'}</span><h2>${active ? esc(L.programById(active)?.title || 'Программа') : 'Пока без активной программы'}</h2><p>${active ? 'Продолжай по плану или открой программу, чтобы посмотреть дни.' : 'Выбери готовую программу или собери свою тренировку.'}</p></div>${active ? `<a class="premium-link-cta" href="#programs-${encodeURIComponent(active)}">Открыть программу</a>` : `<a class="premium-primary" href="#programs">Выбрать программу</a>`}</section>
      ${premiumShortcuts([['diary-templates', 'Мои тренировки', 'gym'], ['build-gym', 'Конструктор', 'layers'], ['home', 'Тренировка дома', 'home'], ['diary-history', 'История', 'cal']])}
      <p class="footnote" style="margin-top:0">Веса растут по двойной прогрессии: сначала добираешь повторы до верха диапазона во всех подходах, потом «Форма» прибавляет вес.</p>`}${cards}`,
    after() {
      $('#program-query')?.addEventListener('input', (ev) => { ui.programQuery = ev.target.value; filterPrograms(); });
      $('#program-favorites')?.addEventListener('change', (ev) => { ui.programFavorites = ev.target.checked; filterPrograms(); });
      $('#program-reset')?.addEventListener('click', () => {
        ui.programQuery = ''; ui.programFavorites = false;
        $('#program-query').value = ''; $('#program-favorites').checked = false;
        filterPrograms(); $('#program-query').focus();
      });
      filterPrograms();
    },
  };
}

function filterPrograms() {
  const empty = $('#program-empty');
  if (!empty) return;
  const cards = [...document.querySelectorAll('[data-program-id]')];
  for (const card of cards) {
    card.hidden = !L.matchesCatalogQuery(card.textContent, ui.programQuery || '') || !!(ui.programFavorites && !isFavorite('program', card.dataset.programId));
  }
  empty.hidden = cards.some((card) => !card.hidden);
}

function planProgramDay(programID, index) {
  const program = L.programById(programID);
  const programDay = program?.days[index];
  if (!programDay) return;
  const today = dayKey(new Date());
  openSheet({
    title: 'Добавить в календарь', right: 'Сохранить',
    body: `<p>${esc(program.title)} · ${esc(programDay.title)}</p><div class="field">
      <label for="program-day">Дата тренировки</label><input type="date" id="program-day" min="${today}" value="${today}" required></div>
      <p id="program-day-error" class="small muted" role="status"></p>`,
    onRight(sheet) {
      const input = $('#program-day', sheet);
      if (!input.checkValidity() || !/^\d{4}-\d{2}-\d{2}$/.test(input.value) || dayKey(L.dayDate(input.value)) !== input.value) {
        $('#program-day-error', sheet).textContent = 'Выбери сегодняшнюю или будущую дату.';
        input.focus();
        return;
      }
      planDay(input.value, 'program', index, programID);
    },
  });
}

function viewCatalog() {
  const activityOptions = Object.entries(activityTypes).filter(([type]) => state.exercises.some((e) => exerciseType(e) === type));
  const facet = libraryFacet('catalog-type', 'Тип активности', activityOptions, ui.catalogType);
  const groups = Object.keys(L.GROUPS).map((g) => {
    if (ui.catalogGroup && ui.catalogGroup !== g) return '';
    const items = state.exercises.filter((e) => e.group === g).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    if (!items.length) return '';
    return `<section class="catalog-group" data-library-group><h2 class="section-caption">${L.GROUPS[g]}</h2><div class="card list thumbs">${items.map((e) =>
      `<button class="item" data-act="exercise-info" data-name="${esc(e.name)}" data-library-item data-library-favorite="${esc(favoriteKey('exercise', e.name))}" data-hay="${esc([e.name, L.GROUPS[g], CATALOG[e.name]?.muscles, e.note, activityTypes[exerciseType(e)]].join(' '))}" data-type="${exerciseType(e)}">${thumb(e.name)}<span class="grow">
      <span class="title">${esc(e.name)}</span><span class="sub">${esc(e.note || CATALOG[e.name]?.muscles || '')}</span></span>
      ${e.isCustom ? '<span class="badge plain">своё</span>' : ''}${icon.chev}</button>`).join('')}</div></section>`;
  }).join('');
  return {
    title: 'Упражнения', top: topBack('#diary-program', 'Упражнения', `<button class="icon-btn" data-act="new-exercise" aria-label="Своё упражнение">${icon.plus}</button>`),
    trainingDesign: true,
    html: `<section class="premium-card premium-library-hero"><div><span class="premium-label">ТВОЯ БАЗА ЗНАНИЙ</span><h2>Библиотека</h2><p>Упражнения и инструменты для твоего плана</p></div></section>
      <div class="premium-library-grid">
      <a class="premium-library-tile library-exercises" href="#catalog"><span>${premiumIcon('gym')}</span><b>Упражнения</b><small>${state.exercises.length} в каталоге</small></a>
      <a class="premium-library-tile library-programs" href="#programs"><span>${premiumIcon('layers')}</span><b>Программы</b><small>${L.PROGRAMS.length} готовых планов</small></a>
      <a class="premium-library-tile library-gym" href="#gym"><span>${premiumIcon('gym')}</span><b>Тренажёры</b><small>Твой зал</small></a>
      <a class="premium-library-tile library-home" href="#home"><span>${premiumIcon('home')}</span><b>Тренировки дома</b><small>Без оборудования и с ним</small></a>
      <a class="premium-library-tile library-food" href="#food"><span>${premiumIcon('chart')}</span><b>Питание</b><small>Дневник и цели</small></a>
      <a class="premium-library-tile library-progress" href="#body"><span>${premiumIcon('chart')}</span><b>Прогресс</b><small>Замеры и динамика</small></a>
      </div>
      <div class="premium-library-title"><h2>Упражнения</h2><a href="#gym">Тренажёры →</a></div>
      ${libraryNav('catalog')}<div class="field"><label for="catalog-search">Найти упражнение</label>
      <input id="catalog-search" type="search" value="${esc(ui.catalogQuery)}" placeholder="Название или группа мышц"></div>
      ${libraryGroups(state.exercises.map((e) => e.group), ui.catalogGroup, 'catalog-group')}
      ${facet ? `<div class="library-facets">${facet}</div>` : ''}
      ${libraryFavorites('catalog')}
      <section class="card empty" id="catalog-empty" hidden><p role="status">Упражнения не найдены. Попробуй другое название.</p></section>${groups}`,
    after: () => bindLibraryFavorites('catalog', () => filterLibrary('#catalog-empty', ui.catalogQuery, ui.catalogType)),
  };
}

function filterLibrary(empty, query, type, brand = '') {
  let found = false;
  const onlyFavorites = route().name === 'gym' ? ui.gymFavorites : ui.catalogFavorites;
  const keys = onlyFavorites ? new Set(L.cleanFavorites(state.settings.favorites)) : null;
  for (const group of document.querySelectorAll('[data-library-group]')) {
    let visible = false;
    for (const item of group.querySelectorAll('[data-library-item]')) {
      item.hidden = (type && item.dataset.type !== type) || (brand && item.dataset.brand !== brand) ||
        (keys && !keys.has(item.dataset.libraryFavorite)) || !L.matchesCatalogQuery(item.dataset.hay, query);
      visible ||= !item.hidden;
    }
    group.hidden = !visible;
    found ||= visible;
  }
  const message = $(empty);
  if (message) message.hidden = found;
}

// ───────── Дома ─────────
function viewHome() {
  const ws0 = L.weekStart(new Date());
  const homeWs = state.workouts.filter(isHomeWorkout);
  const thisWeek = homeWs.filter((w) => toDate(w.date) >= ws0);
  const mins = thisWeek.reduce((a, w) => a + (w.durationMinutes || 0), 0);
  const card = (h0, wide = false) => { const h = planById(h0.id) || h0; return `<a class="home-card ${wide ? 'wide' : ''}" href="#plan-${h.id}" style="--c1:${h.c1};--c2:${h.c2}">
      ${figureSVG(h.items[0][0], groupOf(h.items[0][0]))}
      <span class="meta">${homeMinutes(h)} мин · ${esc(h.equipment.toLowerCase())}</span><span class="ttl">${esc(h.title)}</span></a>`; };
  const grid = (list) => `<div class="home-grid">${card(list[0], true)}${list.slice(1).map((h) => card(h)).join('')}</div>`;
  const base = HOME.filter((h) => !h.group), byG = (g) => HOME.filter((h) => h.group === g);
  const recent = [...homeWs].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 5);
  return {
    title: 'Дома', top: topTitle('Дома'),
    html: `<section class="card rings-card">
        ${rings([{ frac: thisWeek.length / 3, color: 'var(--pink)' }, { frac: mins / 60, color: 'var(--green)' }], { label: 'Тренировки дома на этой неделе' })}
        <div class="ring-legend"><div><div class="l" style="color:var(--pink)">Тренировки дома</div><div class="v">${thisWeek.length}<small> / 3 за неделю</small></div></div>
        <div><div class="l" style="color:var(--green)">Минуты</div><div class="v">${mins}<small> / 60</small></div></div></div></section>
      <div class="section-title">Готовые тренировки</div>
      ${grid(base)}
      <div class="section-title">На перекладине</div>
      ${grid(byG('bar'))}
      <div class="section-title">С резинками</div>
      ${grid(byG('band'))}
      <div class="section-title">Растяжка и осанка</div>
      ${grid(byG('care'))}
      <div class="section-title">Мои тренировки</div>
      <div class="home-grid">${(state.templates || []).filter((t) => t.kind === 'home').map((t) => planById(t.id)).filter((h) => h.items.length).map((h) => card(h)).join('')}
        <a class="home-card add" href="#build-home"><span class="plus">${icon.plus}</span><span class="ttl">Собрать свою</span><span class="meta">упражнения, время и круги</span></a></div>
      <p class="footnote" style="margin-top:-8px">Таймер ведёт по упражнениям сам: показывает, что делать, считает время и отдых, пищит перед сменой. После тренировки она попадёт в дневник.</p>
      ${recent.length ? `<div class="section-title">Недавние</div><section class="card list thumbs">${recent.map(workoutRow).join('')}</section>` : ''}`,
  };
}

/** Уровень нагрузки комплекса: растёт каждые несколько тренировок. */
function levelCard(h) {
  const left = h.stage >= 4 ? 0 : h.stage * HOME_LEVEL_EVERY - h.done;
  return `<section class="card level-card"><div class="lv-dots" aria-hidden="true">${[1, 2, 3, 4].map((k) => `<i class="${k <= h.stage ? 'on' : ''}"></i>`).join('')}</div>
    <div class="grow"><b>Уровень ${h.stage} из 4</b><div class="sub">${h.stage === 1 ? 'Базовая нагрузка.' : `Работа +${5 * (h.stage - 1)} с, отдых короче.`} ${left ? `Следующий уровень через ${left} ${plural(left, 'тренировку', 'тренировки', 'тренировок')}.` : 'Это максимум: дальше прибавляй повторы или бери вариант сложнее.'}</div></div></section>`;
}

function viewPlan(id) {
  const h = planById(id);
  if (!h) return { title: 'Дома', top: topBack('#home', 'Тренировка'), html: '<section class="card empty"><h2>Тренировка не найдена</h2><a class="btn" href="#home">Ко всем</a></section>' };
  const n = h.items.length;
  const list = h.items.map(([ex, sec]) => `<button class="item" data-act="exercise-info" data-name="${esc(ex)}">${thumb(ex, { animate: true })}
    <span class="grow"><span class="title">${esc(ex)}</span><div class="sub">${esc(CATALOG[ex]?.muscles || L.GROUPS[groupOf(ex)])}</div></span><span class="value">${sec} с</span>${icon.chev}</button>`).join('');
  return {
    title: h.title, top: topBack('#home', h.title, h.custom ? `<a class="text-btn" href="#build-home-${h.id}">Изменить</a>` : ''),
    html: `<section class="plan-head" style="--c1:${h.c1};--c2:${h.c2}">
        <h2>${esc(h.title)}</h2>
        <div class="facts"><span>${icon.clock} ${homeMinutes(h)} мин</span><span>${h.rounds} ${plural(h.rounds, 'круг', 'круга', 'кругов')}</span><span>${n} ${plural(n, 'упражнение', 'упражнения', 'упражнений')}</span></div>
        <p>${esc([h.level0 || h.level, h.equipment].filter(Boolean).join(' · '))}</p>
        ${h.items[0] ? figureSVG(h.items[0][0], groupOf(h.items[0][0])) : ''}
      </section>
      ${h.summary ? `<p class="footnote" style="margin-top:-8px">${esc(h.summary)}</p>` : ''}
      ${h.stage ? levelCard(h) : ''}
      <div class="row"><b>Избранное</b>${favoriteButton('home', h.id, h.title)}</div>
      <div class="section-caption">Один круг · отдых ${h.rest} с${h.rounds > 1 ? `, между кругами ${h.roundRest} с` : ''}</div>
      <section class="card list thumbs">${list}</section>
      ${h.items.length ? `<button class="btn block" data-act="play" data-id="${h.id}">${icon.play} Начать</button>` : '<p class="footnote">Добавь упражнения, чтобы начать.</p>'}`,
  };
}

// Плеер: ведёт по шагам «приготовься → работа → отдых», картинка и обратный отсчёт.
const player = { el: null, plan: null, steps: [], i: 0, endsAt: 0, left: 0, paused: false, tick: null, sound: true, startedAt: 0, lastBeep: null, wake: null, drawnStep: -1 };

function say(text) {
  if (!player.sound) return;
  try { const u = new SpeechSynthesisUtterance(text); u.lang = 'ru-RU'; u.rate = 1.05; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* без голоса */ }
}
function tone(freq = 880, len = 0.15) {
  if (!player.sound) return;
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = freq; g.gain.value = 0.18; o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + len);
  } catch { /* ignore */ }
}

function startPlayer(id) {
  const plan = planById(id);
  if (!plan || !plan.items.length || resumeWorkout()) return;
  try { audioCtx ||= new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume?.(); } catch { /* без звука */ }
  Object.assign(player, { plan, steps: homeSteps(plan), savedId: null, done: null, i: 0, paused: false, startedAt: Date.now(), lastBeep: null, drawnStep: -1 });
  player.el = document.createElement('div');
  player.el.className = 'player';
  player.el.setAttribute('role', 'dialog');
  player.el.setAttribute('aria-label', plan.title);
  document.body.append(player.el);
  document.body.style.overflow = 'hidden';
  player.el.addEventListener('click', onPlayerClick);
  navigator.wakeLock?.request('screen').then((l) => { player.wake = l; }).catch(() => {});
  enterStep(0);
  player.tick = setInterval(playerTick, 200);
}

function enterStep(i) {
  player.i = i;
  const st = player.steps[i];
  player.left = st.dur;
  player.endsAt = Date.now() + st.dur * 1000;
  player.lastBeep = null;
  if (st.kind === 'work') say(st.ex);
  else if (st.kind === 'rest') say(st.roundEnd ? 'Отдых. Дальше новый круг' : 'Отдых');
  else say(`Приготовься. ${st.ex}`);
  drawPlayer(true);
}

function playerTick() {
  if (!player.el || player.paused) return;
  const left = Math.max(0, Math.ceil((player.endsAt - Date.now()) / 1000));
  if (left !== player.left) {
    player.left = left;
    if (left > 0 && left <= 3 && player.lastBeep !== left) { player.lastBeep = left; tone(660, 0.12); }
  }
  if (Date.now() >= player.endsAt) {
    tone(990, 0.3);
    navigator.vibrate?.(150);
    if (player.i + 1 < player.steps.length) enterStep(player.i + 1); else finishPlayer(true);
    return;
  }
  drawPlayer(false);
}

function drawPlayer(full) {
  const st = player.steps[player.i];
  const plan = player.plan;
  const works = player.steps.filter((x) => x.kind === 'work');
  const workIdx = player.steps.slice(0, player.i + 1).filter((x) => x.kind === 'work').length - (st.kind === 'work' ? 1 : 0);
  const left = player.paused ? player.left : Math.max(0, (player.endsAt - Date.now()) / 1000);
  const frac = Math.max(0, Math.min(1, left / st.dur));
  const R = 54, C = 2 * Math.PI * R;
  const color = st.kind === 'work' ? 'var(--pink)' : st.kind === 'rest' ? 'var(--teal)' : 'var(--orange)';
  if (full || player.drawnStep !== player.i) {
    player.drawnStep = player.i;
    const nextWork = player.steps.slice(player.i + 1).find((x) => x.kind === 'work');
    const tip = CATALOG[st.ex]?.tips?.[0] || '';
    player.el.innerHTML = `<div class="bars">${works.map((_, k) => `<i class="${k < workIdx ? 'done' : k === workIdx && st.kind === 'work' ? 'now' : ''}"></i>`).join('')}</div>
      <div class="ptop"><button class="icon-btn" data-p="close" aria-label="Закончить">${icon.x}</button><span class="grow">Круг ${st.round} из ${plan.rounds}</span>
        <button class="icon-btn" data-p="sound" aria-label="${player.sound ? 'Выключить звук' : 'Включить звук'}">${player.sound ? icon.sound : icon.mute}</button></div>
      <div class="stage ${st.kind === 'work' ? '' : 'rest'}" style="--pc:${color}">
        <span class="phase">${st.kind === 'work' ? 'Работа' : st.kind === 'rest' ? (st.roundEnd ? 'Отдых между кругами' : 'Отдых') : 'Приготовься'}</span>
        ${figureSVG(st.ex, groupOf(st.ex))}
        <h2 class="ex-name">${st.kind === 'work' ? '' : '<span class="muted" style="font-weight:600;font-size:17px;display:block">Дальше</span>'}${esc(st.ex)}</h2>
        <div class="count-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${R}" fill="none" stroke="${color}" stroke-opacity="0.18" stroke-width="9"/>
          <circle id="p-arc" cx="60" cy="60" r="${R}" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="0" transform="rotate(-90 60 60)"/></svg>
          <span class="count" id="p-count" role="timer"></span></div>
        ${repAsk(player.i - 1) || `<p class="tipline">${esc(tip)}</p>`}
        <p class="next">${st.kind === 'work' && nextWork ? `Потом: ${esc(nextWork.ex)}` : st.kind === 'work' ? 'Последнее упражнение' : ''}</p>
      </div>
      <div class="controls"><button data-p="prev" aria-label="Назад">${icon.prev}</button>
        <button class="main" data-p="toggle" aria-label="${player.paused ? 'Продолжить' : 'Пауза'}" style="background:${color}">${player.paused ? icon.play : icon.pause}</button>
        <button data-p="next" aria-label="Пропустить">${icon.next}</button></div>`;
  }
  const arc = player.el.querySelector('#p-arc');
  if (arc) arc.setAttribute('stroke-dashoffset', (C * (1 - frac)).toFixed(1));
  const cnt = player.el.querySelector('#p-count');
  if (cnt) { const s = Math.ceil(left); cnt.classList.toggle('long', s >= 60); cnt.textContent = s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : String(s); }
}

/** Подсказка числа повторов: как в этом же упражнении раньше в тренировке или в прошлый раз. */
function repGuess(ex, before) {
  for (let j = before - 1; j >= 0; j--) { const x = player.steps[j]; if (x.kind === 'work' && x.ex === ex && x.count) return x.count; }
  const ws = state.workouts.filter((w) => isHomeWorkout(w) && w.finishedAt).sort((a, b) => (a.date < b.date ? 1 : -1));
  for (const w of ws) { const c = w.exercises.find((e) => e.name === ex)?.sets.filter((s) => s.count).at(-1)?.count; if (c) return c; }
  return 0;
}
/** Блок «Сколько раз сделал?» для отрезка работы с индексом j. */
function repAsk(j) {
  const w = player.steps[j];
  if (!w || w.kind !== 'work' || !countable(w.ex)) return '';
  const v = w.count || repGuess(w.ex, j);
  return `<div class="rep-ask ${w.count ? 'set' : ''}" data-j="${j}"><span class="q">Сколько раз: ${esc(w.ex)}</span>
    <span class="rep-row"><button data-p="cnt" data-d="-1" aria-label="Меньше">−</button><button class="num tabular" data-p="cnt" data-d="0" id="p-cnt" aria-label="Записать это число">${v || '—'}</button><button data-p="cnt" data-d="1" aria-label="Больше">+</button></span>
    <span class="rep-hint">${w.count ? 'Записано' : 'Нажми на число, чтобы записать'}</span></div>`;
}
function onRepTap(b) {
  const box = b.closest('.rep-ask'); const j = +box.dataset.j; const w = player.steps[j];
  const cur = w.count || repGuess(w.ex, j);
  const d = +b.dataset.d;
  w.count = d === 0 ? (cur || 1) : Math.max(0, Math.min(999, cur + d));
  box.classList.toggle('set', w.count > 0);
  box.querySelector('#p-cnt').textContent = w.count || '—';
  box.querySelector('.rep-hint').textContent = w.count ? 'Записано' : 'Нажми на число, чтобы записать';
  if (player.savedId) {
    const i = state.workouts.findIndex((x) => x.id === player.savedId);
    if (i >= 0) { const old = state.workouts[i]; const nw = homeWorkout(player.plan, player.done, player.startedAt, 0, old.id); state.workouts[i] = { ...old, exercises: nw.exercises }; save(); }
  }
}

function onPlayerClick(ev) {
  const b = ev.target.closest('[data-p]');
  if (!b) return;
  const a = b.dataset.p;
  if (a === 'cnt') { onRepTap(b); return; }
  if (a === 'toggle') {
    if (player.paused) { player.paused = false; player.endsAt = Date.now() + player.left * 1000; }
    else { player.left = Math.max(0, (player.endsAt - Date.now()) / 1000); player.paused = true; }
    drawPlayer(true);
  } else if (a === 'next') {
    if (player.i + 1 < player.steps.length) enterStep(player.i + 1); else finishPlayer(true);
  } else if (a === 'prev') {
    let j = player.i - 1;
    while (j > 0 && player.steps[j].kind !== 'work') j--;
    enterStep(Math.max(0, j));
  } else if (a === 'sound') {
    player.sound = !player.sound;
    if (!player.sound) try { speechSynthesis.cancel(); } catch { /* ignore */ }
    drawPlayer(true);
  } else if (a === 'close') {
    finishPlayer(false);
  } else if (a === 'done') {
    closePlayer();
  }
}

function closePlayer() {
  clearInterval(player.tick);
  player.wake?.release?.().catch(() => {});
  player.wake = null;
  try { speechSynthesis.cancel(); } catch { /* ignore */ }
  player.el?.remove();
  player.el = null;
  document.body.style.overflow = '';
  render();
}

function finishPlayer(completed) {
  if (!player.el || player.savedId) return;
  clearInterval(player.tick);
  const done = player.steps.slice(0, completed ? player.steps.length : player.i).filter((x) => x.kind === 'work');
  if (!done.length) { closePlayer(); return; }
  if (state.demo) clearDemo(false);
  const w = homeWorkout(player.plan, done, player.startedAt, Date.now(), L.uid());
  state.workouts.push(w);
  save();
  player.savedId = w.id; player.done = done;
  if (!completed) { closePlayer(); toast('Выполненная часть записана в дневник'); return; }
  say('Готово! Отличная работа');
  player.el.innerHTML = `<div class="stage">
      <div class="done-badge">${icon.check}</div>
      <h2 class="ex-name">Готово!</h2>
      <p class="tipline">${esc(player.plan.title)}: ${w.durationMinutes} мин, ${done.length} ${plural(done.length, 'отрезок', 'отрезка', 'отрезков')} работы. Тренировка записана в дневник.</p>
      ${repAsk(player.steps.length - 1)}
    </div>
    <div class="controls" style="grid-template-columns:1fr"><button class="main" data-p="done" style="background:var(--pink)">Закрыть</button></div>`;
}

// ───────── Конструктор своих тренировок ─────────
const stepper = (val, act, extra, label) => `<span class="stepper" role="group" aria-label="${esc(label)}"><button data-act="${act}" data-d="-1" ${extra} aria-label="Меньше">−</button><b class="tabular">${val}</b><button data-act="${act}" data-d="1" ${extra} aria-label="Больше">+</button></span>`;

const workoutDrafts = () => cloudConfig ? cloud?.workoutDrafts() || {} : state.workoutDrafts || {};
function storeWorkoutDraft(draft, { remove = false, includeTemplate = false } = {}) {
  const drafts = { ...workoutDrafts() };
  if (remove) delete drafts[draft.key];
  else drafts[draft.key] = draft;
  if (cloudConfig) return cloud?.saveWorkoutDrafts(drafts, includeTemplate ? state : undefined);
  state.workoutDrafts = drafts;
  save();
  return flush();
}

function viewBuild(arg) {
  const [kind = 'gym', ...rest] = (arg || 'gym').split('-');
  const id = rest.join('-');
  const back = kind === 'home' ? (id ? `#plan-${id}` : '#home') : '#diary';
  if (!ui.draft || ui.draft.key !== arg) {
    const existing = id ? (state.templates || []).find((t) => t.id === id) : null;
    const stored = workoutDrafts()[arg];
    ui.builderRecovered = !!stored;
    ui.builderItem = null;
    ui.draft = stored || { key: arg, isNew: !existing, t: existing ? structuredClone(existing) : (kind === 'home'
      ? { id: L.uid(), kind: 'home', title: '', rounds: 3, rest: 20, roundRest: 60, items: [] }
      : { id: L.uid(), kind: 'gym', title: '', items: [] }) };
  }
  const t = ui.draft.t;
  const home = t.kind === 'home';
  const rows = t.items.map((it, i) => {
    const name = home ? it[0] : it.exercise;
    const ctl = home
      ? `<div class="b-ctl"><span class="muted small">Работа</span>${stepper(`${it[1]} с`, 'b-sec', `data-i="${i}"`, 'Секунды')}</div>`
      : `<div class="b-ctl"><span class="muted small">Подходы</span>${stepper(it.sets, 'b-sets', `data-i="${i}"`, 'Подходы')}</div>
         <div class="b-ctl"><span class="muted small">Повторы</span><span class="reps-in"><input inputmode="numeric" data-b="lo" data-i="${i}" value="${it.reps[0]}" aria-label="Повторов от"><span>–</span><input inputmode="numeric" data-b="hi" data-i="${i}" value="${it.reps[1]}" aria-label="Повторов до"></span></div>`;
    return `<details class="b-item builder-item" data-builder-item="${i}" ${ui.builderItem === it ? 'open' : ''}>
      <summary><span class="builder-order">${i + 1}</span>${thumb(name)}<span class="builder-exercise"><b>${esc(name)}</b>
        <small>${home ? `${it[1]} с` : `${it.sets} × ${it.reps[0]}–${it.reps[1]}`}</small></span>${icon.chev}</summary>
      <div class="builder-item-fields">${ctl}
        <div class="builder-item-actions">
          ${i > 0 ? `<button class="text-btn" data-act="b-up" data-i="${i}">Поднять выше</button>` : ''}
          ${i < t.items.length - 1 ? `<button class="text-btn" data-act="b-down" data-i="${i}">Опустить ниже</button>` : ''}
          <button class="text-btn builder-remove" data-act="b-del" data-i="${i}">Убрать</button>
        </div></div></details>`;
  }).join('');
  const seg = (act, cur, opts) => `<div class="seg">${opts.map((v) => `<button class="${cur === v ? 'on' : ''}" data-act="${act}" data-v="${v}">${v ? `${v} с` : 'нет'}</button>`).join('')}</div>`;
  const settings = home ? `<section class="card stack builder-parameters">
      <h2>Параметры комплекса</h2><div class="row"><span class="grow">Круги</span>${stepper(t.rounds, 'b-rounds', '', 'Круги')}</div>
      <div><div class="small muted">Отдых между упражнениями</div>${seg('b-rest', t.rest, [0, 10, 15, 20, 30])}</div>
      <div><div class="small muted">Отдых между кругами</div>${seg('b-rrest', t.roundRest, [0, 30, 45, 60, 90])}</div></section>` : '';
  const duration = t.items.length ? (home ? `≈ ${homeMinutes(t)} мин` : estText(estItems(t.items))) : '';
  const heading = home ? 'Конструктор для дома' : 'Конструктор для зала';
  return {
    title: heading, cls: 'drive-builder', trainingDesign: true,
    top: topBack(back, heading, '<button class="icon-btn" data-act="b-menu" aria-label="Действия шаблона">' + icon.more + '</button>'),
    html: `${ui.builderRecovered ? `<div class="card builder-draft-notice" role="status">${icon.clock}<span><b>Черновик восстановлен</b><small>Можно продолжить редактирование</small></span></div>` : ''}
      <section class="card builder-hero"><span class="builder-symbol">${home ? icon.home : icon.dumbbell}</span><div class="field grow">
        <label for="b-title">Название шаблона</label><input id="b-title" data-b="title" value="${esc(t.title)}" placeholder="${home ? 'Вечерняя дома' : 'Силовой верх'}"></div></section>
      <div class="builder-layout ${home ? 'has-parameters' : ''}">
        ${settings}
        <section class="builder-exercises" aria-labelledby="builder-exercises-title">
          <div class="workout-section-heading"><h2 id="builder-exercises-title">Упражнения (${t.items.length})</h2>${duration ? `<span>${duration}</span>` : ''}</div>
          ${rows ? `<div class="builder-list">${rows}</div>` : `<div class="card builder-empty"><span class="builder-symbol">${home ? icon.home : icon.dumbbell}</span><h3>Новый шаблон</h3><p>${home ? 'Добавь упражнения и задай время работы для каждого.' : 'Добавь упражнения, затем настрой подходы и диапазоны повторов.'}</p></div>`}
          <button class="btn secondary block" data-act="b-add">${icon.plus} Добавить упражнение</button>
        </section>
      </div>
      <div class="builder-footer"><button class="btn ${t.items.length ? 'secondary' : ''}" data-act="b-save">Сохранить</button>
        ${t.items.length ? `<button class="btn" data-act="b-start">${icon.play} Начать тренировку</button>` : ''}</div>
      <button class="btn ghost block" data-act="b-discard">Удалить черновик</button>`,
    after() {
      for (const row of document.querySelectorAll('[data-builder-item]')) {
        row.addEventListener('toggle', () => {
          if (!row.isConnected) return;
          const item = t.items[+row.dataset.builderItem];
          if (row.open) ui.builderItem = item;
          else if (ui.builderItem === item) ui.builderItem = null;
        });
      }
    },
  };
}

async function builderAct(act, el) {
  const d = ui.draft;
  if (!d) return;
  const t = d.t, i = +el.dataset.i, dv = +el.dataset.d;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  if (act === 'b-sec') t.items[i][1] = clamp(t.items[i][1] + dv * 5, 5, 600);
  else if (act === 'b-sets') t.items[i].sets = clamp(t.items[i].sets + dv, 1, 10);
  else if (act === 'b-rounds') t.rounds = clamp(t.rounds + dv, 1, 10);
  else if (act === 'b-rest') t.rest = +el.dataset.v;
  else if (act === 'b-rrest') t.roundRest = +el.dataset.v;
  else if (act === 'b-del') t.items.splice(i, 1);
  else if (act === 'b-up') [t.items[i - 1], t.items[i]] = [t.items[i], t.items[i - 1]];
  else if (act === 'b-down') [t.items[i], t.items[i + 1]] = [t.items[i + 1], t.items[i]];
  else if (act === 'b-menu') {
    openSheet({ title: 'Действия шаблона', left: 'Закрыть', body: `<button class="btn secondary block" data-builder-discard>Сбросить изменения</button>
      ${d.isNew ? '' : '<button class="btn danger block" data-act="b-delete">Удалить шаблон</button>'}`, onOpen(sheet) {
      $('[data-builder-discard]', sheet).addEventListener('click', () => builderAct('b-discard', el));
    } });
    return;
  }
  else if (act === 'b-add') {
    exercisePicker((name) => {
      if (t.kind === 'home') t.items.push([name, 40]);
      else {
        const prog = L.PROGRAMS.flatMap((p) => p.days.flatMap((x) => x.items)).find((x) => x.exercise === name);
        t.items.push({ exercise: name, sets: prog?.sets || 3, reps: prog?.reps ? [...prog.reps] : (groupOf(name) === 'core' ? [12, 20] : [8, 12]) });
      }
      ui.builderItem = t.items.at(-1);
      storeWorkoutDraft(d);
      render();
      $('[data-builder-item]:last-child summary')?.focus();
    });
    return;
  } else if (act === 'b-save' || act === 'b-start') {
    if (ui.savingBuilder === d) return;
    if (!t.items.length) { toast('Добавь хотя бы одно упражнение'); return; }
    const clean = L.cleanTemplate({ ...t, title: t.title.trim() || (t.kind === 'home' ? 'Моя тренировка дома' : 'Моя тренировка') });
    if (!clean) { toast('Проверь упражнения в тренировке'); return; }
    if (act === 'b-start' && state.demo) clearDemo(false);
    state.templates ||= [];
    const k = state.templates.findIndex((x) => x.id === clean.id);
    if (k >= 0) state.templates[k] = clean; else state.templates.push(clean);
    ui.savingBuilder = d;
    const saved = await storeWorkoutDraft(d, { remove: true, includeTemplate: true });
    if (ui.savingBuilder === d) ui.savingBuilder = null;
    if (!saved) {
      if (ui.draft === d) openSheet({ title: 'Ошибка сохранения', left: 'Закрыть',
        body: '<p>Не удалось подтвердить сохранение шаблона.</p><button class="btn block" data-builder-retry>Повторить сохранение</button>',
        onOpen(sheet) { $('[data-builder-retry]', sheet).addEventListener('click', () => { closeSheet(); builderAct(act, el); }); } });
      return;
    }
    toast('Тренировка сохранена');
    if (ui.draft === d) {
      ui.draft = null;
      if (act === 'b-start') {
        if (clean.kind === 'home') { go(`plan-${clean.id}`); startPlayer(clean.id); }
        else startTemplate(clean.id);
      } else go(clean.kind === 'home' ? `plan-${clean.id}` : 'diary');
    }
    return;
  } else if (act === 'b-discard') {
    confirmSheet('Удалить черновик?', 'Правки в конструкторе будут удалены.', 'Удалить', () => {
      storeWorkoutDraft(d, { remove: true }); ui.draft = null; render();
    });
    return;
  } else if (act === 'b-delete') {
    confirmSheet('Удалить тренировку?', `«${t.title || 'Без названия'}» пропадёт из списка. Записи в дневнике останутся.`, 'Удалить', async () => {
      state.templates = (state.templates || []).filter((x) => x.id !== t.id);
      if (!(await storeWorkoutDraft(d, { remove: true, includeTemplate: true }))) {
        toast('Удаление не сохранено. Попробуй ещё раз.');
        return;
      }
      if (ui.draft === d) { ui.draft = null; go(t.kind === 'home' ? 'home' : 'diary'); }
    });
    return;
  }
  storeWorkoutDraft(d);
  render();
  if (act === 'b-up' || act === 'b-down') {
    $(`[data-builder-item="${i + (act === 'b-up' ? -1 : 1)}"] summary`)?.focus();
  }
}

function startTemplate(id) {
  const t = (state.templates || []).find((x) => x.id === id);
  if (!t || !t.items.length || resumeWorkout()) return;
  if (state.demo) clearDemo(false);
  const program = { id: `tpl:${t.id}`, title: t.title, days: [{ title: t.title, items: t.items }] };
  const w = L.workoutFromProgram(program, 0, doneWs(), groupOf);
  w.programDay = null;
  if (beginWorkout(w)) go(`w-${w.id}`);
}

// ───────── Советник ─────────
function currentTips() {
  const ws = recordedWs();
  return L.advisorTips(L.sessionsFrom(ws, groupOf), L.bodyPointsFrom(state.measurements), new Date());
}
const tipHtml = (t) => `<div class="tip ${t.kind}"><span class="dot">${icon[TIP_ICON[t.kind]] || icon.info}</span><div><b>${esc(t.title)}</b><p>${esc(t.text)}</p></div></div>`;

function advisorCard() {
  const tips = currentTips();
  const top = tips[0];
  return `<a class="card advisor-card" href="#advisor">
    <div class="cat" style="color:var(--indigo)">${icon.bolt}Советник<span class="when">${tips.length ? `${tips.length} ${plural(tips.length, 'совет', 'совета', 'советов')}` : 'всё в порядке'}${icon.chev}</span></div>
    ${top ? `<b>${esc(top.title)}</b><p>${esc(top.text)}</p>` : '<p>Замечаний нет. Советник следит за прогрессом весов, перерывами, балансом мышц и замерами InBody и подскажет, когда что-то пойдёт не так.</p>'}
    <span class="ask-ai" data-act="go" data-to="ai">${icon.spark} Спросить ИИ-советника</span></a>`;
}

const ADVISOR_CHECKS = [
  ['trend', 'Застой в упражнениях', 'Три тренировки подряд без роста расчётного максимума.'],
  ['calendar', 'Перерывы', 'Неделя и больше без тренировок: подскажет, с каких весов вернуться.'],
  ['moon', 'Усталость', 'Шесть и больше недель без лёгкой недели или застой сразу в нескольких упражнениях.'],
  ['scaleBal', 'Баланс мышц', 'Забытые группы, перекос жимов и тяг, мало подходов в неделю.'],
  ['person', 'Состав тела', 'Тренд мышц и жира по InBody, разница между сторонами тела.'],
  ['clock', 'Замеры', 'Давно не было InBody или замеры сделаны в разных условиях.'],
];

const aiPlannedNow = () => AI.plannedText(state.workouts.filter((w) => w.planned && !w.finishedAt));
function aiSummaryNow() {
  const ws = recordedWs();
  const prof = [...state.measurements].reverse().find((m) => m.age || m.heightCm) || {};
  const bar = L.barText(machines(), ws.flatMap((w) => w.exercises.map((e) => e.name)));
  return AI.aiSummary(L.sessionsFrom(ws, groupOf), L.bodyPointsFrom(state.measurements), currentTips(), { age: prof.age, heightCm: prof.heightCm }) + (bar ? `\n\n${bar}` : '');
}

// ───────── ИИ-помощник: отдельный раздел с чатом ─────────
const AI_SUGGEST = [
  ['Техника', 'Разобрать упражнение', 'Посмотри последние упражнения и расскажи, на что обратить внимание в технике.', 'ai'],
  ['План', 'Подобрать тренировку', 'Предложи тренировку на сегодня с учётом того, что я делал на этой неделе.', 'cal'],
  ['InBody', 'Разобрать показатели', 'Разбери мои последние замеры InBody: что меняется и на что обратить внимание?', 'chart'],
  ['Питание', 'Оценить нормы', 'Сколько мне есть белка и калорий под мою цель, судя по замерам?', 'gym'],
];
const aiState = { chats: null, id: null, busy: false, draft: '', photo: null };
const aiChats = () => (aiState.chats ||= L.cleanChats(state.aiChats));
function saveAIChats() {
  state.aiChats = L.cleanChats(aiChats());
  save();
  if (!cloudConfig) flush().then(ok => { if (ok) AI.clearLegacyChats(); });
}
function resetAIFromState() {
  aiState.chats = null; aiState.id = null; aiState.draft = ''; aiState.photo = null;
}
const aiCurrent = () => aiChats().find((c) => c.id === aiState.id) || null;

function aiDiaryPlan() {
  const program = L.programById(state.settings.activeProgram);
  const today = dayKey(new Date());
  const planned = workoutsSorted().filter((w) => w.planned && !w.finishedAt && dayKeyOf(w.date) >= today).at(-1);
  return `<section class="premium-card premium-panel"><h2>План из дневника</h2>
    ${program ? premiumLine('gym', esc(program.title), 'Выбранная программа', '#diary-program') : ''}
    ${planned ? premiumLine('cal', esc(planned.title), esc(dayLabel(dayKeyOf(planned.date))), `#w-${esc(planned.id)}`)
      : premiumLine('cal', 'Ближайших записей нет', 'Открыть календарь', '#calendar')}
    ${premiumLine('chart', 'Советник', 'Рекомендации по данным дневника', '#advisor')}</section>`;
}

function viewAI() {
  const hasKey = !!AI.available();
  const chat = aiCurrent();
  const thinking = AI.isThinking();
  const inChat = !!chat?.msgs.length;
  const notice = '<p class="premium-notice">Отправка запросов в DeepSeek отключена. История разговоров доступна в приложении.</p>';
  let body = hasKey ? 'Чем помочь сегодня?' : 'ИИ-тренер временно отключён. Сохранённые разговоры доступны в истории.';
  if (!inChat) body = `<div class="bubble">${body}</div>`;
  else {
    body = `${chat.msgs.map((m, i) => {
      if (m.role === 'user') {
        const pic = m.image || m.thumb ? `<img class="ai-pic" src="${esc(m.image || m.thumb)}" alt="Фото">` : m.hadPhoto ? `<div class="ai-pic none">${icon.camera} фото</div>` : '';
        return `<div class="ai-msg user">${pic}<div class="bubble">${esc(m.text).replace(/\n/g, '<br>')}</div></div>`;
      }
      if (m.error) return `<div class="ai-msg assistant error"><span class="ai-ava">${icon.spark}</span><div class="ai-text">${esc(m.text)}<div class="ai-actions"><button class="text-btn" data-act="ai-retry">Повторить</button></div></div></div>`;
      const { text, exercises, workouts } = AI.parseExercises(m.text);
      return `<div class="ai-msg assistant"><span class="ai-ava">${icon.spark}</span><div class="ai-text">${AI.mdLite(text)}${exercises.map((x, k) => aiExCard(x, m, i, k)).join('')}${aiPlanCards(workouts, m, i)}
          <div class="ai-actions"><button class="icon-btn plain" data-act="ai-copy" data-i="${i}" aria-label="Скопировать">${icon.copy}</button>${m.model === 'think' || m.model === 'deepseek-reasoner' ? '<span class="small muted">думающая</span>' : ''}</div></div></div>`;
    }).join('')}
      ${aiState.busy ? `<div class="ai-msg assistant"><span class="ai-ava">${icon.spark}</span><div class="ai-text"><span class="typing"><i></i><i></i><i></i></span>${thinking ? '<span class="small muted"> думает, это может занять минуту</span>' : ''}</div></div>` : ''}`;
  }
  const attach = aiState.photo ? `<div class="ai-attach"><img src="${aiState.photo.thumb}" alt="Фото к вопросу">
    <button class="x" data-act="ai-photo-x" aria-label="Убрать фото">${icon.x}</button></div>` : '';
  const composer = `<div class="premium-compose">
    <textarea id="ai-input" aria-label="Сообщение тренеру" rows="1" placeholder="Спроси тренера…" ${!hasKey || aiState.busy ? 'disabled' : ''}>${esc(aiState.draft)}</textarea>
    <button class="premium-send" data-act="${hasKey ? 'ai-send' : 'ai-key'}" aria-label="${hasKey ? 'Отправить' : 'Статус ИИ-тренера'}" ${aiState.busy ? 'disabled' : ''}>↑</button>
  </div>`;
  const options = `<div class="premium-ai-options">
    <button class="premium-secondary" data-act="ai-key">${hasKey ? 'Статус ИИ-тренера' : 'Статус ИИ-тренера'}</button>
    ${hasKey ? `<button class="premium-secondary" data-act="ai-think" aria-pressed="${thinking}">${icon.bolt} Думающая</button>
    <details><summary>Что видит ИИ</summary><pre class="summary-pre">${esc(aiSummaryNow())}

${esc(aiPlannedNow())}</pre></details>` : ''}</div>`;
  const action = hasKey ? 'ai-suggest' : 'ai-key';
  return {
    ...premiumHeader('ИИ-тренер'), cls: 'premium-screen ai-view',
    html: `<div class="premium-row"><button class="premium-secondary" data-act="ai-history">История</button>
      <button class="premium-secondary" data-act="ai-new" ${aiState.busy ? 'disabled' : ''}>+ Новый чат</button></div>
      ${!inChat ? aiDiaryPlan() : ''}<div class="premium-chat" aria-live="polite">${body}</div><h3 class="premium-section">Быстрые действия</h3>
      <div class="premium-tilegrid">${premiumTile('gym', 'Тренажёр', 'Распознать по фото', null, `data-act="${hasKey ? 'ai-photo' : 'ai-key'}" ${aiState.busy ? 'disabled' : ''}`)}
      ${AI_SUGGEST.slice(0, 3).map(([title, description, , symbol], i) => premiumTile(symbol, title, description, null,
        `data-act="${action}" data-i="${i}" ${aiState.busy ? 'disabled' : ''}`)).join('')}</div>
      ${notice}${attach}${composer}${options}
      <button class="text-btn" data-act="${action}" data-i="3">Вопрос о питании</button>`,
    after: () => { autoGrow(); fitViewport(); },
  };
}

/** Карточка упражнения из ответа ИИ: добавить в список и в тренировку. */
/** День для тренировки из ответа ИИ: его дата, но не в прошлом; без даты — следующие дни по порядку. */
function aiPlanDay(wk, j) {
  const now = new Date();
  const today = dayKeyOf(now);
  if (wk.date && wk.date >= today) return wk.date;
  if (wk.date) return today;
  now.setDate(now.getDate() + j + 1);
  return dayKeyOf(now);
}
const dayLabel = (k) => { const t = new Date(`${k}T12:00:00`).toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'long' }); return t[0].toUpperCase() + t.slice(1); };

/** Карточки тренировок, которые подобрал ИИ: каждую можно сохранить в календарь как запланированную. */
function aiPlanCards(workouts, m, i) {
  if (!workouts.length) return '';
  const saved = ({ slot }) => { const id = m.planned?.[slot]; return id && state.workouts.find((w) => w.id === id); };
  const cards = workouts.map((wk, j) => {
    if (wk.replace) return aiEditCard(wk, m, i, j);
    const w = saved(wk);
    const k = w ? dayKeyOf(w.date) : aiPlanDay(wk, wk.slot);
    return `<div class="ai-plan"><div class="head"><span class="ai-plan-date">${esc(dayLabel(k))}</span><b>${esc(wk.title)}</b></div>
      <ol>${wk.exercises.map((x) => `<li>${esc(x.name)} <span class="muted">${x.sets}×${x.reps[0] === x.reps[1] ? x.reps[0] : `${x.reps[0]}–${x.reps[1]}`}${x.weight ? ` · ${num(x.weight, 1)} кг` : ''}</span></li>`).join('')}</ol>
      ${w ? `<div class="btns"><a class="btn small" href="#w-${w.id}">${icon.check} В календаре · открыть</a><button class="btn small ghost" data-act="remind-id" data-id="${w.id}">${icon.bell} Напомнить</button></div>` : `<button class="btn small" data-act="ai-plan" data-i="${i}" data-j="${j}">${icon.calendar} В календарь на ${esc(dayLabel(k))}</button>`}</div>`;
  }).join('');
  const pending = workouts.filter((wk) => (wk.replace ? !m.applied?.[wk.slot] && aiTarget(wk) : !saved(wk)));
  const targets = pending.filter((wk) => wk.replace).map((wk) => wk.replace);
  return `${cards}${pending.length > 1 && targets.length === new Set(targets).size
    ? `<button class="btn block" data-act="ai-plan-all" data-i="${i}">${icon.plus} Проверить все предложения (${pending.length})</button>` : ''}`;
}

/** Запланированная тренировка, которую ИИ предлагает изменить. */
const aiTarget = (wk) => state.workouts.find((w) => w.id === wk.replace && w.planned && !w.finishedAt) || null;
const exLine = (x) => `${esc(x.name)} <span class="muted">${x.sets}×${x.reps[0] === x.reps[1] ? x.reps[0] : `${x.reps[0]}–${x.reps[1]}`}${x.weight ? ` · ${num(x.weight, 1)} кг` : ''}</span>`;
/** Карточка изменения запланированной тренировки: было → стало, применяется кнопкой. */
function aiEditCard(wk, m, i, j) {
  const w = aiTarget(wk);
  if (m.applied?.[wk.slot]) {
    const now = state.workouts.find((q) => q.id === wk.replace);
    return `<div class="ai-plan"><div class="head"><b>${wk.remove ? 'Убрано из календаря' : 'Изменено в календаре'}</b></div>${now ? `<div class="btns"><a class="btn small" href="#w-${now.id}">${icon.check} Открыть</a></div>` : ''}</div>`;
  }
  if (!w) return `<div class="ai-plan"><div class="head"><b>Эта тренировка уже не в плане</b></div><p class="small muted" style="margin:0">Её выполнили, удалили или изменили раньше.</p></div>`;
  const k = wk.date ? aiPlanDay(wk, wk.slot) : dayKeyOf(w.date);
  const was = `${esc(dayLabel(dayKeyOf(w.date)))} · ${esc(w.title)}`;
  if (wk.remove) return `<div class="ai-plan"><div class="head"><span class="ai-plan-date">${was}</span><b>Убрать из календаря</b></div><button class="btn small" data-act="ai-plan" data-i="${i}" data-j="${j}">${icon.x} Убрать</button></div>`;
  return `<div class="ai-plan"><div class="head"><span class="ai-plan-date">Было: ${was}</span><b>${esc(dayLabel(k))} · ${esc(wk.title || w.title)}</b></div>
    <ol>${wk.exercises.map((x) => `<li>${exLine(x)}</li>`).join('')}</ol>
    <button class="btn small" data-act="ai-plan" data-i="${i}" data-j="${j}">${icon.check} Изменить в календаре</button></div>`;
}
/** Применяет изменение от ИИ к запланированной тренировке. */
function applyPlanEdit(wk, day) {
  const w = aiTarget(wk);
  if (!w) return null;
  if (wk.remove) { state.workouts = state.workouts.filter((q) => q !== w); return 'убрана'; }
  if (wk.date) { const [y, mo, d] = day.split('-').map(Number); const at = toDate(w.date); at.setFullYear(y, mo - 1, d); w.date = at.toISOString(); }
  if (wk.title) w.title = wk.title;
  w.exercises = wk.exercises.map((x) => ({ name: aiEnsureExercise(x), sets: Array.from({ length: x.sets }, () => ({ weight: x.weight, reps: x.reps[0], isWarmup: false, isDone: false })) }));
  return 'изменена';
}

/** Сохраняет тренировку от ИИ на день k как запланированную, не начиная её. */
function savePlanned(k, title, exercises) {
  if (state.demo) clearDemo(false);
  const [y, mo, d] = k.split('-').map(Number);
  const at = new Date(); at.setFullYear(y, mo - 1, d);
  if (k !== dayKeyOf(new Date())) at.setHours(18, 0, 0, 0);
  const w = { id: L.uid(), date: at.toISOString(), title, note: '', durationMinutes: null, programID: null, programDay: null, finishedAt: null, planned: true,
    exercises: exercises.map((x) => ({ name: aiEnsureExercise(x), sets: Array.from({ length: x.sets }, () => ({ weight: x.weight, reps: x.reps[0], isWarmup: false, isDone: false })) })) };
  state.workouts.push(w);
  return w;
}

function reviewAIPlan(m, proposals, indices) {
  const changes = indices.flatMap((j) => {
    const proposal = proposals[j];
    if (!proposal) return [];
    const { slot } = proposal;
    if (proposal.replace) {
      const target = aiTarget(proposal);
      if (!target || m.applied?.[slot]) return [];
      return [{ slot, proposal, target, snapshot: JSON.stringify(target), day: proposal.date ? aiPlanDay(proposal, slot) : dayKeyOf(target.date) }];
    }
    if (m.planned?.[slot] && state.workouts.some((workout) => workout.id === m.planned[slot])) return [];
    return [{ slot, proposal, target: null, day: aiPlanDay(proposal, slot) }];
  });
  if (!changes.length) { toast('Доступных изменений нет'); return; }
  const targets = changes.filter(({ target }) => target).map(({ target }) => target.id);
  if (targets.length !== new Set(targets).size) { toast('Проверь предложения по одной тренировке отдельно'); return; }
  openSheet({
    title: 'Проверить изменения календаря',
    right: 'Подтвердить',
    body: `<div class="card list">${changes.map(({ proposal, target, day }) => `<div class="item"><div class="grow">
      <b>${esc(proposal.title || target?.title)}</b>
      ${target ? `<div class="sub">Было: ${esc(dayLabel(dayKeyOf(target.date)))} · ${esc(target.title)}</div>` : ''}
      <div class="sub">${proposal.remove ? 'Удаление запланированной тренировки' : `Будет: ${esc(dayLabel(day))} · ${proposal.exercises.length} упр.`}</div>
      ${proposal.remove ? '' : `<ul class="small">${proposal.exercises.map((x) => `<li>${exLine(x)}</li>`).join('')}</ul>`}
      </div></div>`).join('')}</div>`,
    onRight: async () => {
      closeSheet();
      if (changes.some(({ slot, proposal, target, snapshot }) => target
        ? m.applied?.[slot] || JSON.stringify(aiTarget(proposal)) !== snapshot
        : m.planned?.[slot] && state.workouts.some((w) => w.id === m.planned[slot]))) {
        render();
        toast('План уже изменился. Проверь предложения ещё раз.');
        return;
      }
      for (const { slot, proposal, day } of changes) {
        if (proposal.replace) {
          applyPlanEdit(proposal, day);
          m.applied = { ...m.applied, [slot]: true };
        } else {
          const w = savePlanned(day, proposal.title, proposal.exercises);
          m.planned = { ...m.planned, [slot]: w.id };
        }
      }
      saveAIChats();
      const saved = await flush();
      render();
      toast(saved ? 'Календарь сохранён' : 'Изменения в текущем сеансе. Сохранение не подтверждено.');
    },
  });
}

function aiExCard(x, m, i, k) {
  const known = state.exercises.some((e) => e.name.toLowerCase() === x.name.toLowerCase());
  const wid = m.added?.[x.name];
  const mine = machineFor(x.name);
  const um = aiCurrent()?.msgs[i - 1];
  const hadPhoto = !!(um && (um.image || um.thumb));
  const w = wid && state.workouts.find((q) => q.id === wid);
  const reps = x.reps[0] === x.reps[1] ? x.reps[0] : `${x.reps[0]}–${x.reps[1]}`;
  return `<div class="ai-ex" style="--g:${GROUP_COLOR[x.group] || 'var(--accent)'}"><div class="head">${thumb(x.name)}<span class="grow"><b>${esc(x.name)}</b><div class="small muted">${esc(L.GROUPS[x.group])} · ${x.sets}×${reps}${x.weight ? ` · ${num(x.weight, 1)} кг` : ''}</div></span></div>
    <div class="btns">${w ? `<a class="btn small" href="#w-${w.id}">${icon.check} Открыть тренировку</a>` : `<button class="btn small" data-act="ai-ex-workout" data-i="${i}" data-k="${k}">${icon.plus} В тренировку</button>`}
      ${known ? '' : `<button class="btn small ghost" data-act="ai-ex-add" data-i="${i}" data-k="${k}">В мои упражнения</button>`}
      ${mine ? '' : hadPhoto ? `<button class="btn small ghost" data-act="ai-ex-gym" data-i="${i}" data-k="${k}">${icon.camera} В Мой зал</button>` : ''}</div>
    ${mine ? `<button class="my-machine" data-act="gym-open" data-id="${mine.id}">${mine.photo ? `<img src="${mine.photo}" alt="">` : icon.camera}<span class="grow"><b>Твой: ${esc(mine.name)}</b>${L.machineSettingsText(mine) ? `<span class="muted"> · ${esc(L.machineSettingsText(mine))}</span>` : ''}</span>${icon.chev}</button>` : ''}</div>`;
}

function aiExFrom(el) {
  const m = aiCurrent()?.msgs[+el.dataset.i];
  const x = m && AI.parseExercises(m.text).exercises[+el.dataset.k];
  return x ? { m, x } : null;
}

/** Добавляет упражнение в общий список, если его там нет. Возвращает название, под которым оно записано. */
function aiEnsureExercise(x) {
  const have = state.exercises.find((e) => e.name.toLowerCase() === x.name.toLowerCase());
  if (have) return have.name;
  state.exercises.push({ name: x.name, group: x.group, isCustom: true, note: '' });
  return x.name;
}

/** Фото уменьшается в браузере: до 1280 px для ИИ и до 240 px миниатюра для истории. */
async function aiPhotoFrom(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, fail) => { const im = new Image(); im.onload = () => ok(im); im.onerror = fail; im.src = url; });
    const draw = (max, q) => {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', q);
    };
    return { image: draw(1280, 0.82), thumb: draw(240, 0.6) };
  } finally { URL.revokeObjectURL(url); }
}

// Чат ИИ живёт в неподвижной рамке ровно по видимой области экрана: на iPhone
// клавиатура и прокрутка окна иначе сдвигают поле ввода и вкладки на середину.
const feedToEnd = () => { const m = $('#view'); if (m) m.scrollTop = m.scrollHeight; };
// На iPhone (особенно в приложении с экрана «Домой») после закрытия клавиатуры
// высота окна иногда «застревает» укороченной: вкладки, таймер и окна оказываются
// на середине экрана. Помним полную высоту окна без клавиатуры и сдвигаем их обратно.
const fullH = {};
const isEditing = () => !!document.activeElement?.matches?.('input:not([type=button]):not([type=checkbox]):not([type=radio]):not([type=file]), textarea, select, [contenteditable="true"]');
function fitViewport() {
  const vv = window.visualViewport;
  const editing = isEditing();
  const key = matchMedia('(orientation: portrait)').matches ? 'p' : 'l';
  const off = vv ? vv.offsetTop : 0;
  const viewportHeight = Math.max(innerHeight, vv ? Math.round(vv.height) : 0);
  // A normal window resize supersedes the old measurement. Only retain it
  // while the keyboard is active or Safari is still shifting the visual viewport.
  if (!editing && off <= 30) fullH[key] = viewportHeight;
  const full = fullH[key] || viewportHeight;
  const h = editing ? (vv ? vv.height : innerHeight) : full;
  const root = document.documentElement.style;
  root.setProperty('--vvh', `${Math.round(h)}px`);
  root.setProperty('--vvt', `${Math.round(editing ? off : 0)}px`);
  const lost = full - innerHeight > 180 ? full - innerHeight : 0;
  const shift = !editing && off > 30 ? Math.min(700, lost + off) : 0;
  root.setProperty('--vfix', `${Math.round(shift)}px`);
  document.body.classList.toggle('kb', editing && full - h > 120);
  if (document.body.classList.contains('chat-mode') && scrollY) scrollTo(0, 0);
}
if (window.visualViewport) { visualViewport.addEventListener('resize', fitViewport); visualViewport.addEventListener('scroll', fitViewport); }
addEventListener('resize', fitViewport);
addEventListener('focusout', () => { setTimeout(fitViewport, 60); setTimeout(() => { if (!isEditing()) { scrollTo(scrollX, scrollY); fitViewport(); } }, 400); });
addEventListener('orientationchange', () => setTimeout(fitViewport, 400));
addEventListener('pageshow', fitViewport);
fitViewport();
addEventListener('focusin', (e) => { if (e.target.id === 'ai-input') setTimeout(() => { fitViewport(); feedToEnd(); }, 300); });

function autoGrow() {
  const t = $('#ai-input');
  if (!t) return;
  t.style.height = 'auto';
  t.style.height = `${Math.min(160, t.scrollHeight)}px`;
}

function aiKeySheet() {
  openSheet({ title: 'ИИ-тренер', left: 'Закрыть', body: '<p class="small muted">Внешние запросы отключены. Сохранённые разговоры доступны в истории.</p>' });
}

function aiHistory() {
  const chats = [...aiChats()].sort((a, b) => b.updated - a.updated);
  openSheet({
    title: 'Разговоры', left: 'Закрыть',
    body: chats.length ? `<div class="card list">${chats.map((c) => `<div class="item"><button class="item-main" data-open="${c.id}"><span class="grow"><span class="title">${esc(c.title)}</span><div class="sub">${fmtDay(new Date(c.updated))} · ${c.msgs.filter((m) => m.role === 'user').length} ${plural(c.msgs.filter((m) => m.role === 'user').length, 'вопрос', 'вопроса', 'вопросов')}</div></span></button><button class="x-btn" data-del="${c.id}" aria-label="Удалить разговор">${icon.x}</button></div>`).join('')}</div>
      <button class="btn danger block" data-clear-all>Удалить все разговоры</button>` : '<section class="card empty"><p>Разговоров пока нет.</p></section>',
    onOpen: (el) => el.addEventListener('click', (e) => {
      const o = e.target.closest('[data-open]'), d = e.target.closest('[data-del]');
      if (o) { aiState.id = o.dataset.open; closeSheet(); go('ai'); render(); }
      else if (d) { aiState.chats = aiChats().filter((c) => c.id !== d.dataset.del); if (aiState.id === d.dataset.del) aiState.id = null; saveAIChats(); closeSheet(); aiHistory(); render(); }
      else if (e.target.closest('[data-clear-all]')) { aiState.chats = []; aiState.id = null; saveAIChats(); closeSheet(); render(); }
    }),
  });
}

async function aiSend(text) {
  const photo = text == null ? aiState.photo : null;
  const q = String(text ?? $('#ai-input')?.value ?? '').trim() || (photo ? 'Что это за тренажёр, как на нём заниматься и с каким весом мне начать?' : '');
  if (!q || aiState.busy || !AI.available()) return;
  let chat = aiCurrent();
  if (!chat) { chat = { id: L.uid(), title: AI.chatTitle(photo && !$('#ai-input')?.value.trim() ? 'Фото тренажёра' : q), created: Date.now(), updated: Date.now(), msgs: [] }; aiChats().push(chat); aiState.id = chat.id; }
  chat.msgs.push(photo ? { role: 'user', text: q.slice(0, 4000), image: photo.image, thumb: photo.thumb } : { role: 'user', text: q.slice(0, 4000) });
  aiState.photo = null;
  chat.updated = Date.now();
  aiState.draft = '';
  await aiRun(chat);
}

async function aiRun(chat) {
  aiState.busy = true;
  saveAIChats();
  if (route().name === 'ai') render();
  const model = AI.getMode();
  try {
    const names = state.exercises.map((e) => e.name);
    const answer = await AI.ask(chat.msgs.filter((m) => !m.error).map(({ role, text, image, thumb }) => ({ role, text, image, thumb })), aiSummaryNow(), cloud?.invokeAI, names, machines(), aiPlannedNow());
    chat.msgs.push({ role: 'assistant', text: answer, model });
  } catch (e) {
    chat.msgs.push({ role: 'assistant', text: e.message, error: true });
  }
  chat.updated = Date.now();
  aiState.busy = false;
  saveAIChats();
  if (route().name === 'ai') render();
}

function aiAct(act, el) {
  if (act === 'ai-send') aiSend();
  else if (act === 'ai-suggest') aiSend(AI_SUGGEST[+el.dataset.i][2]);
  else if (act === 'ai-new') { aiState.id = null; aiState.draft = ''; aiState.photo = null; render(); }
  else if (act === 'ai-history') aiHistory();
  else if (act === 'ai-think') { AI.setMode(AI.isThinking() ? 'fast' : 'think'); aiState.draft = $('#ai-input')?.value || ''; render(); }
  else if (act === 'ai-photo') {
    aiState.draft = $('#ai-input')?.value || aiState.draft;
    pickFile('image/*', async (f) => {
      try { aiState.photo = await aiPhotoFrom(f); } catch { toast('Не получилось открыть фото'); return; }
      if (route().name !== 'ai') go('ai');
      render(); setTimeout(() => $('#ai-input')?.focus(), 0);
    });
  }
  else if (act === 'ai-photo-x') { aiState.photo = null; aiState.draft = $('#ai-input')?.value || ''; render(); }
  else if (act === 'ai-ex-add') {
    const r = aiExFrom(el);
    if (r) { aiEnsureExercise(r.x); save(); render(); toast('Добавлено в упражнения'); }
  }
  else if (act === 'ai-ex-workout') {
    const r = aiExFrom(el);
    if (!r) return;
    const wasDemo = state.demo;
    if (wasDemo) clearDemo(false);
    const name = aiEnsureExercise(r.x);
    const w = addToWorkout(name, Array.from({ length: r.x.sets }, () => ({ weight: r.x.weight, reps: r.x.reps[0], isWarmup: false, isDone: false })));
    if (!w) return;
    r.m.added = { ...r.m.added, [r.x.name]: w.id };
    saveAIChats(); render();
    if (!wasDemo) toast('Добавлено в тренировку');
  }
  else if (act === 'ai-plan' || act === 'ai-plan-all') {
    const m = aiCurrent()?.msgs[+el.dataset.i];
    if (!m) return;
    const { workouts } = AI.parseExercises(m.text);
    const js = act === 'ai-plan' ? [+el.dataset.j] : workouts.map((_, j) => j);
    reviewAIPlan(m, workouts, js);
  }
  else if (act === 'ai-ex-gym') {
    const r = aiExFrom(el);
    const prevMsg = aiCurrent()?.msgs[+el.dataset.i - 1];
    if (!r) return;
    const name = aiEnsureExercise(r.x);
    machineSheet({ name: r.x.name, exercise: name, group: r.x.group, settings: '', photo: prevMsg?.thumb || null }, { isNew: true });
  }
  else if (act === 'ai-copy') { const m = aiCurrent()?.msgs[+el.dataset.i]; if (m) navigator.clipboard?.writeText(AI.parseExercises(m.text).text).then(() => toast('Скопировано'), () => toast('Не получилось скопировать')); }
  else if (act === 'ai-retry') { const c = aiCurrent(); if (c && c.msgs.at(-1)?.error) { c.msgs.pop(); aiRun(c); } }
}

function viewAdvisor() {
  const tips = currentTips();
  return {
    title: 'Советник', top: topBack('#analytics', 'Советник'),
    html: `<section class="advisor-head"><span class="ic">${icon.bolt}</span><div><h2>Советник</h2><p>${tips.length ? `Есть ${tips.length} ${plural(tips.length, 'совет', 'совета', 'советов')} по твоим тренировкам и замерам.` : 'Сейчас замечаний нет. Продолжай в том же духе.'}</p></div></section>
      <a class="card ask-card" href="#ai"><span class="ai-logo sm">${icon.spark}</span><span class="grow"><b>Спросить ИИ-советника</b><div class="small muted">Вопросы своими словами, ответ с учётом твоих данных</div></span>${icon.chev}</a>
      ${tips.length ? `<div class="section-caption">Советы по правилам</div><section class="card">${tips.map(tipHtml).join('')}</section>` : ''}
      <div class="section-caption">Что проверяет</div>
      <section class="card list">${ADVISOR_CHECKS.map(([ic, t, d]) => `<div class="item"><span class="thumb" style="--g:var(--indigo)">${icon[ic]}</span><span class="grow"><span class="title">${t}</span><div class="sub">${d}</div></span></div>`).join('')}</section>
      <p class="footnote" style="margin-top:-8px">Советы по правилам считаются прямо в браузере и никуда не отправляются.</p>`,
  };
}

// ───────── Аналитика ─────────
const analyticsFilter = { query: '', kind: '', group: '', machine: '', back: '#analytics', detail: '', metric: '' };
const analyticsWorkouts = () => state.workouts.filter((w) => L.isCompletedWorkout(w, groupOf) && toDate(w.date).getFullYear() >= 1900);

function historyRowValue(row, kind) {
  if (kind === 'cardio') return [row.stats.minutes ? `${num(row.stats.minutes, 2)} мин` : '', row.stats.distance ? `${num(row.stats.distance, 2)} км` : ''].filter(Boolean).join(' · ');
  if (kind === 'home') return `${num(row.stats.seconds, 0)} с работы`;
  return row.stats.max > 0 ? `1ПМ ≈ ${num(row.stats.max, 1)} кг` : `${row.stats.reps} повт. · вес тела`;
}

function historyList(histories, records) {
  const options = (items, current) => items.map(([key, title]) =>
    `<option value="${esc(key)}"${key === current ? ' selected' : ''}>${esc(title)}</option>`).join('');
  const equipment = machines().filter((machine) => histories.some(({ name }) =>
    machine.exercise === name || machine.exercises?.some((x) => x.name === name)));
  if (!equipment.some((machine) => machine.id === analyticsFilter.machine)) analyticsFilter.machine = '';
  const select = (key, title, items) => `<div class="field"><label for="history-${key}">${title}</label>
    <select id="history-${key}" data-history-filter="${key}">${options([['', 'Все'], ...items], analyticsFilter[key])}</select></div>`;
  return `<section class="card stack" id="history-list">
    <h2>${records ? 'Результаты упражнений' : 'История упражнений'}</h2>
    <div class="field"><label for="history-query">Найти в истории упражнений</label>
      <input type="search" id="history-query" data-history-filter="query" value="${esc(analyticsFilter.query)}"></div>
    ${select('kind', 'Тип активности', Object.entries(activityLabels))}
    ${select('group', 'Группа мышц', Object.entries(L.GROUPS))}
    ${equipment.length ? select('machine', 'Оборудование', equipment.map((m) => [m.id, m.name])) : ''}
    <p class="muted small" id="history-empty" role="status" hidden>Нет упражнений по выбранным фильтрам.</p>
    <div class="list thumbs">${histories.map(({ name, group, kind, rows }) => {
      const metric = kind === 'strength' ? (rows.some((r) => r.stats.max > 0) ? 'max' : 'reps')
        : kind === 'cardio' ? (rows.some((r) => r.stats.distance > 0) ? 'distance' : 'minutes') : 'seconds';
      const best = records ? rows.reduce((a, b) => a.stats[metric] >= b.stats[metric] ? a : b) : rows.at(-1);
      const firstMax = rows[0].stats.max, lastMax = best.stats.max;
      const delta = !records && kind === 'strength' && rows.length > 1 && firstMax > 0 && lastMax > 0 ? lastMax - firstMax : null;
      return `<a class="item" href="#ex-${encodeURIComponent(name)}" data-history-name="${esc(name)}" data-history-kind="${kind}" data-history-group="${esc(group)}">
        ${thumb(name)}<span class="grow"><span class="title">${esc(name)}</span><span class="sub">${activityLabels[kind]} · ${historyRowValue(best, kind)}</span></span>
        ${delta != null ? `<span class="delta ${delta >= 0 ? 'good' : 'bad'}">${signed(delta, 1)} кг</span>` : ''}${icon.chev}</a>`;
    }).join('')}</div></section>`;
}

function bindHistoryFilters(records) {
  const list = $('#history-list');
  const rows = [...list.querySelectorAll('[data-history-name]')];
  const refresh = () => {
    const equipment = machines().find((m) => m.id === analyticsFilter.machine);
    const linked = equipment && new Set([equipment.exercise, ...(equipment.exercises || []).map((exercise) => exercise.name)]);
    for (const row of rows) {
      const { historyName: name, historyKind: kind, historyGroup: group } = row.dataset;
      row.hidden = !L.matchesCatalogQuery(name, analyticsFilter.query) || !!(analyticsFilter.kind && kind !== analyticsFilter.kind) ||
        !!(analyticsFilter.group && group !== analyticsFilter.group) || !!(linked && !linked.has(name));
    }
    $('#history-empty', list).hidden = rows.some((row) => !row.hidden);
  };
  const update = (event) => {
    const key = event.target.dataset.historyFilter;
    if (!key) return;
    analyticsFilter[key] = event.target.value;
    refresh();
  };
  list.addEventListener('input', update);
  list.addEventListener('change', update);
  list.addEventListener('click', (event) => {
    const row = event.target.closest('[data-history-kind]');
    if (!row) return;
    analyticsFilter.back = records ? '#analytics-records' : '#analytics';
    analyticsFilter.detail = row.dataset.historyKind;
    analyticsFilter.metric = '';
  });
  refresh();
}

function viewAnalytics(section) {
  const records = section === 'records';
  const navigation = progressNav(records ? 'analytics-records' : 'analytics');
  const heading = records ? 'Рекорды' : 'Динамика';
  const ws = analyticsWorkouts();
  const now = new Date();
  const P = ui.period;
  const inRange = (w, a, b) => { const d = L.daysBetween(w.date, now); return d >= a && d < b; };
  const cur = ws.filter((w) => inRange(w, 0, P)), prev = ws.filter((w) => inRange(w, P, 2 * P));
  const sum = (arr, f) => arr.reduce((a, w) => a + f(w), 0);
  const kpi = (label, v, pv, fmt) => {
    const d = pv ? ((v - pv) / pv) * 100 : null;
    return `<div class="kpi"><div class="v">${fmt(v)}</div><div class="l">${label}</div>${d != null ? `<div class="d ${d >= 0 ? 'delta good' : 'delta bad'}">${d >= 0 ? '+' : '−'}${num(Math.abs(d), 0)}%</div>` : '<div class="d muted">—</div>'}</div>`;
  };
  const tipsHtml = advisorCard();
  if (!ws.length) {
    return { ...premiumHeader('Прогресс'), title: heading, html: `${navigation}${demoBanner()}${tipsHtml}<section class="card empty"><div class="art">${icon.chart}</div><h2>Нечего считать</h2><p>Запиши пару тренировок в дневник, и здесь появятся тоннаж, нагрузка по группам мышц и прогресс по упражнениям.</p><a class="btn" href="#diary">В дневник</a></section>` };
  }
  const histories = exerciseHistory(ws, groupOf);
  const ordered = [...histories].sort((a, b) => records
    ? a.name.localeCompare(b.name, 'ru')
    : toDate(b.rows.at(-1).workout.date) - toDate(a.rows.at(-1).workout.date));
  const history = historyList(ordered, records);
  if (records) {
    return { ...premiumHeader('Прогресс'), title: heading, html: `${navigation}${demoBanner()}${history}`, after: () => bindHistoryFilters(true) };
  }
  const cardio = (items) => activitySummary(items.flatMap((w) => w.exercises.flatMap((entry) =>
    activityKind(w, groupOf(entry.name)) === 'cardio' ? activitySets(entry, 'cardio') : [])), 'cardio');
  const c = cardio(cur), previousCardio = cardio(prev);
  // Недели.
  const ws0 = L.weekStart(now);
  const weeks = [];
  for (let i = Math.ceil(P / 7); i >= 0; i--) {
    const s = new Date(ws0); s.setDate(s.getDate() - 7 * i);
    const e = new Date(s); e.setDate(e.getDate() + 7);
    const items = cur.filter((w) => { const d = toDate(w.date); return d >= s && d < e; });
    weeks.push({ label: `${s.getDate()}.${String(s.getMonth() + 1).padStart(2, '0')}`, value: sum(items, volumeOf), count: items.length, highlight: i === 0 });
  }
  // Группы мышц.
  const sets = Object.create(null);
  for (const w of cur) for (const e of w.exercises) {
    const g = groupOf(e.name);
    if (activityKind(w, g) === 'strength') sets[g] = (sets[g] || 0) + activitySets(e, 'strength').length;
  }
  const maxSets = Math.max(1, ...Object.values(sets));
  const weeksN = P / 7;
  const groupsHtml = Object.entries(sets).filter(([g]) => g !== 'cardio').sort((a, b) => b[1] - a[1]).map(([g, n]) => `<div class="hbar"><span>${L.GROUPS[g]}</span><span class="track"><span class="fill" style="width:${(n / maxSets) * 100}%"></span></span><span class="n">${n}</span></div>`).join('');
  // Тепловая карта 16 недель.
  const days = new Set(ws.map((w) => dayKey(toDate(w.date))));
  const start = new Date(ws0); start.setDate(start.getDate() - 7 * 15);
  let heat = '';
  for (let i = 0; i < 16 * 7; i++) {
    const d = new Date(start); d.setDate(d.getDate() + i);
    if (d > now) { heat += '<i style="visibility:hidden"></i>'; continue; }
    const k = dayKey(d);
    const cnt = ws.filter((w) => dayKey(toDate(w.date)) === k).reduce((a, w) => a + L.workoutSetCount(w, groupOf), 0);
    const lvl = !days.has(k) ? '' : cnt >= 20 ? 'l3' : cnt >= 10 ? 'l2' : 'l1';
    heat += `<i class="${lvl} ${k === dayKey(now) ? 'today' : ''}" title="${fmtDay(d)}"></i>`;
  }
  let streak = 0;
  for (let i = 0; i < 52; i++) {
    const s = new Date(ws0); s.setDate(s.getDate() - 7 * i);
    const e = new Date(s); e.setDate(e.getDate() + 7);
    if (ws.some((w) => { const d = toDate(w.date); return d >= s && d < e; })) streak++; else if (i > 0) break;
  }
  // Тело и тренировки.
  let bodyVs = '';
  const bodyPts = state.measurements.filter((m) => !m.source && toDate(m.day).getFullYear() >= 1900).sort((a, b) => a.day.localeCompare(b.day));
  const bodySeries = [['muscleMass', 'Мышцы, кг', 'var(--accent)'], ['fatMass', 'Жир, кг', 'var(--above)']].flatMap(([metric, label, color]) => {
    const usable = bodyPts.filter((m) => Number.isFinite(m.values[metric]));
    if (usable.length < 2) return [];
    return [{ points: usable.map((m) => ({ date: m.day, value: m.values[metric] - usable[0].values[metric] })), label, color }];
  });
  if (bodySeries.length) {
    const first = bodySeries.map(({ points }) => points[0].date).sort()[0];
    bodyVs = `<section class="card"><h2>Тело и тренировки<span class="aside">с ${fmtDay(first)}</span></h2>
      ${dualChart({ series: bodySeries, points: [] },
        { points: weeksAll(ws).filter((x) => toDate(x.date) >= toDate(first)), format: (v) => (v >= 1000 ? `${num(v / 1000, 1)} т` : num(v, 0)) }, { label: 'Изменения состава тела в килограммах и недельный тоннаж' })}
      <div class="legend">${bodySeries.map(({ label, color }) => `<span style="--c:${color}">${label} от первого значения</span>`).join('')}
        <span style="--c:var(--accent-soft)">тоннаж за неделю</span></div></section>`;
  }
  return {
    ...premiumHeader('Прогресс'), title: heading,
    html: `${navigation}${demoBanner()}${tipsHtml}
      <div class="seg" role="group" aria-label="Период динамики">${[[28, '4 недели'], [84, '3 месяца'], [364, 'Год']].map(([p, t]) => `<button class="${P === p ? 'on' : ''}" aria-pressed="${P === p}" data-act="period" data-p="${p}">${t}</button>`).join('')}</div>
      <section class="card"><div class="kpis">${kpi('тренировок', cur.length, prev.length, (v) => num(v, 0))}${kpi('тоннаж', sum(cur, volumeOf), sum(prev, volumeOf), tonnage)}${kpi('силовых подходов', Object.values(sets).reduce((a, b) => a + b, 0), sum(prev, (w) =>
        w.exercises.filter((e) => activityKind(w, groupOf(e.name)) === 'strength').reduce((n, e) => n + activitySets(e, 'strength').length, 0)), (v) => num(v, 0))}</div>
      <p class="small muted" style="margin:10px 0 0">Сравнение с предыдущим таким же периодом.</p></section>
      <section class="card"><h2>Кардио за период</h2>${c.minutes || c.distance
        ? `<div class="kpis">${kpi('минуты', c.minutes, previousCardio.minutes, (v) => num(v, 2))}${kpi('километры', c.distance, previousCardio.distance, (v) => num(v, 2))}</div>`
        : '<p class="small muted">За выбранный период нет записей кардио.</p>'}</section>
      <section class="card"><h2>Тоннаж по неделям</h2>${barChart(weeks, { format: (v) => (v >= 1000 ? `${num(v / 1000, 1)}т` : num(v, 0)), label: 'Тоннаж по неделям' })}</section>
      <section class="card"><h2>Подходы по группам<span class="aside">≈ ${num(Object.values(sets).reduce((a, n) => a + n, 0) / weeksN, 0)} в неделю</span></h2>${groupsHtml || '<p class="muted small">Нет рабочих подходов за период.</p>'}<p class="small muted" style="margin:8px 0 0">Учитываются рабочие силовые подходы за выбранный период.</p></section>
      <section class="card"><h2>Календарь<span class="aside">${streak} ${plural(streak, 'неделя', 'недели', 'недель')} подряд</span></h2><div class="heat" aria-label="Тренировки за 16 недель">${heat}</div></section>
      ${history}${bodyVs}`,
    after: () => bindHistoryFilters(false),
  };
}

function weeksAll(ws) {
  const map = new Map();
  for (const w of ws) {
    const s = L.weekStart(w.date);
    const k = s.getTime();
    map.set(k, (map.get(k) || 0) + volumeOf(w));
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([k, v]) => ({ date: new Date(k + 3 * L.DAY_MS), value: v }));
}

function viewExercise(nameEnc) {
  const name = nameEnc;
  const top = topBack(analyticsFilter.back, name);
  const series = exerciseHistory(analyticsWorkouts(), groupOf, name);
  if (!series.length) return { title: name, top, html: '<section class="card empty"><p>По этому упражнению пока нет подходов.</p></section>' };
  const { rows, kind } = series.find((x) => x.kind === analyticsFilter.detail) || series[0];
  const metrics = kind === 'strength' ? (rows.some((r) => r.stats.max > 0)
    ? [['max', 'Расчётный максимум, кг', '1ПМ'], ['weight', 'Вес, кг', 'Вес'], ['reps', 'Повторы'], ['volume', 'Тоннаж, кг', 'Тоннаж']] : [['reps', 'Повторы']])
    : kind === 'cardio' ? [['distance', 'Дистанция, км'], ['minutes', 'Время, мин']] : [['seconds', 'Время работы, с']];
  const available = metrics.filter(([key]) => rows.some((r) => r.stats[key] > 0));
  const [metric, label] = available.find(([key]) => key === analyticsFilter.metric) || available[0] || metrics[0];
  const points = rows.filter((r) => r.stats[metric] > 0).map((r) => ({ date: r.workout.date, value: r.stats[metric] }));
  const selector = (items, selected, action, title) => items.length > 1
    ? `<div class="seg" role="group" aria-label="${title}">${items.map(([key, text, short]) =>
      `<button class="${key === selected ? 'on' : ''}" aria-pressed="${key === selected}" data-act="${action}" data-value="${key}">${short || text}</button>`).join('')}</div>` : '';
  const history = [...rows].reverse().map(({ workout, sets, stats }) =>
    `<a class="item" href="#w-${esc(workout.id)}"><span class="grow"><span class="title">${fmtDay(workout.date)}</span>
      <span class="sub tabular">${sets.map((s) => setText(s, name, workout)).join(', ')}</span></span>
      <span class="small muted tabular">${historyRowValue({ stats }, kind)}</span>${icon.chev}</a>`);
  return {
    title: name, top,
    html: `<div class="hero-figure" style="--g:${GROUP_COLOR[groupOf(name)]}">${figureSVG(name, groupOf(name))}</div>
      ${selector(series.map(({ kind: k }) => [k, activityLabels[k]]), kind, 'history-kind', 'Тип активности')}
      ${selector(available, metric, 'history-metric', 'Показатель')}
      <section class="card"><h2>${label}${metric === 'max' ? '<span class="aside">формула Эпли</span>' : ''}</h2>
        ${lineChart(points, { label }) || '<p class="small muted">Для этого показателя пока нет записей.</p>'}
        ${points.length ? `<p class="small muted">Лучший результат: ${num(Math.max(...points.map((p) => p.value)), 2)}.</p>` : ''}</section>
      <section class="card"><h2>История</h2><div class="list">${history.slice(0, 20).join('')}</div>
        ${history.length > 20 ? `<details><summary>Более ранние записи</summary><div class="list">${history.slice(20).join('')}</div></details>` : ''}</section>
      <button class="btn secondary block" data-act="exercise-info" data-name="${esc(name)}">Техника и заметка</button>`,
  };
}

// ───────── Питание ─────────
const FOOD_NAV = [['food', 'Сегодня'], ['food-history', 'История']];
const FOOD_FIELDS = [
  ['k', 'Калории, ккал', 'kcal', 10000], ['p', 'Белок, г', 'protein', 500],
  ['fat', 'Жиры, г', 'fat', 1000], ['carbs', 'Углеводы, г', 'carbs', 1000],
];

function foodSummary(entries, targets) {
  const { kcal, protein } = nutritionTotals(entries);
  const macro = (label, value, unit, target) => {
    const percentage = target > 0 ? Math.min(100, Math.round(value / target * 100)) : 0;
    return `<div class="food-macro"><dt>${label}</dt>
      <dd>${num(value)} <small>${target ? `/ ${num(target, 0)} ` : ''}${unit}</small>
      ${target ? `<span class="premium-meter-track" aria-hidden="true"><span style="width:${percentage}%;--meter-color:var(--accent)"></span></span>` : ''}</dd></div>`;
  };
  const optional = (label, key) => {
    const known = entries.filter((f) => Number.isFinite(f[key]));
    return known.length ? macro(label, known.reduce((n, f) => n + f[key], 0), 'г')
      : `<div class="food-macro"><dt>${label}</dt><dd><small>${entries.length ? 'Нет данных' : '—'}</small></dd></div>`;
  };
  const incomplete = ['fat', 'carbs'].some((key) => entries.some((f) => Number.isFinite(f[key])) && entries.some((f) => !Number.isFinite(f[key])));
  return `<dl class="food-macros">${macro('Калории', kcal, 'ккал', targets?.kcal)}
    ${macro('Белок', protein, 'г', targets?.protein)}${optional('Жиры', 'fat')}${optional('Углеводы', 'carbs')}</dl>
    ${incomplete ? '<p class="food-note">Жиры и углеводы подсчитаны по записям, где они указаны.</p>' : ''}`;
}

function foodEntries(entries) {
  if (!entries.length) return '<p class="food-note">Здесь появятся добавленные продукты.</p>';
  const meals = [['', 'Без категории'], ...Object.entries(L.MEALS)];
  return meals.map(([id, label]) => {
    const items = entries.filter((f) => (Object.hasOwn(L.MEALS, f.meal) ? f.meal : '') === id);
    if (!items.length) return '';
    return `<div class="food-meal"><h3>${label}</h3><div class="list">
      ${items.map((f) => `<div class="item"><span class="grow">
        <span class="title">${esc(f.title)}</span>
        <span class="sub tabular">${num(f.kcal, 0)} ккал · Б ${num(f.protein)} г${Number.isFinite(f.fat) ? ` · Ж ${num(f.fat)} г` : ''}${Number.isFinite(f.carbs) ? ` · У ${num(f.carbs)} г` : ''}</span></span>
        <button class="x-btn" data-act="edit-food" data-id="${esc(f.id)}" aria-label="Изменить продукт: ${esc(f.title)}">${icon.edit}</button>
        <button class="x-btn" data-act="del-food" data-id="${esc(f.id)}" aria-label="Удалить продукт: ${esc(f.title)}">${icon.x}</button></div>`).join('')}
      </div></div>`;
  }).join('');
}

function foodFields(entry, prefix, mealId, errorId) {
  return `<div class="field"><label for="${mealId}">Приём пищи</label>
    <select id="${mealId}" name="meal"><option value="">Без категории</option>${Object.entries(L.MEALS).map(([id, label]) =>
      `<option value="${id}"${id === entry.meal ? ' selected' : ''}>${label}</option>`).join('')}</select></div>
    <div class="field"><label for="${prefix}-title">Название</label>
      <input id="${prefix}-title" name="title" maxlength="80" value="${esc(entry.title)}" placeholder="Например, гречка с курицей"></div>
    <div class="grid2">${FOOD_FIELDS.map(([id, label, key]) => `<div class="field"><label for="${prefix}-${id}">${label}</label>
      <input id="${prefix}-${id}" name="${key}" inputmode="decimal" value="${esc(entry[key])}"
        placeholder="${key === 'fat' || key === 'carbs' ? 'Не указано' : '0'}" aria-describedby="${errorId}"></div>`).join('')}</div>
    <p class="form-error" id="${errorId}" role="status" hidden></p>`;
}

function viewFood(section) {
  const history = section === 'history';
  const today = dayKey(new Date());
  const dates = [...new Set(state.food.map((f) => dayKey(f.date)).filter((d) => d < today))].sort().reverse();
  const selected = history ? (dates.includes(ui.foodDay) ? ui.foodDay : dates[0]) : today;
  const entries = state.food.filter((f) => dayKey(f.date) === selected).sort((a, b) => b.date.localeCompare(a.date));
  const nav = sectionNav('Дневник питания', FOOD_NAV, history ? 'food-history' : 'food');
  const journal = `<section class="card food-journal"><h2>${history ? 'Приёмы пищи' : 'Записи за сегодня'}</h2>${foodEntries(entries)}</section>`;
  const header = { title: history ? 'История питания' : 'Питание', top: topBack('#today', 'Питание') };
  if (history) return { ...header, html: `${nav}${dates.length ? `
    <section class="card stack"><div class="field"><label for="food-day">День</label>
      <select id="food-day">${dates.map((d) => `<option value="${d}"${d === selected ? ' selected' : ''}>${fmtDay(d)}</option>`).join('')}</select></div>
      ${foodSummary(entries)}</section>${journal}`
    : '<section class="card empty"><h2>Истории питания пока нет</h2><p>Здесь будут видны записи за прошлые дни.</p><a class="btn secondary" href="#food">К записям за сегодня</a></section>'}` };

  const { goal, targets } = nutritionToday(entries);
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(); date.setDate(date.getDate() + index - 6);
    const key = dayKey(date);
    const value = state.food.filter((f) => dayKey(f.date) === key).reduce((n, f) => n + f.protein, 0);
    return { label: ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][date.getDay()], value, highlight: index === 6 };
  });
  return {
    ...header,
    html: `${nav}${demoBanner()}
      <section class="card"><div class="food-heading"><h2>Итоги дня</h2><a class="text-btn" href="#profile-goal">Цель</a></div>
        ${foodSummary(entries, targets)}<p class="food-note">Текущая цель «${goalTitle(goal)}» · ${esc(targets.basis)}</p></section>
      <form class="card stack" id="food-form" novalidate><h2>Добавить продукт</h2>
        ${foodFields({ meal: ui.foodMeal }, 'f', 'food-meal', 'food-error')}
        <button class="btn" type="submit" data-act="add-food">${icon.plus} Добавить</button>
        <details class="food-presets"><summary>Быстрое добавление</summary><div class="presets">${L.FOOD_PRESETS.map((f, i) =>
          `<button type="button" class="preset" data-act="preset" data-i="${i}"><b>${esc(f.title)}</b><span>${f.protein} г белка · ${f.kcal} ккал</span></button>`).join('')}</div></details>
      </form>
      ${journal}
      <section class="card"><h2>Белок за неделю</h2>${barChart(week, { label: 'Белок по дням', format: (v) => num(v, 0) })}</section>`,
  };
}

function addFood(details, preset) {
  if (state.demo) clearDemo(false);
  state.food.push({ id: L.uid(), date: new Date().toISOString(), ...details, ...L.foodDetails({ meal: ui.foodMeal }) });
  save(); render();
  if (preset !== undefined) {
    $('.food-presets').open = true;
    $(`[data-act="preset"][data-i="${preset}"]`).focus({ preventScroll: true });
  } else $('#f-title')?.focus({ preventScroll: true });
  toast(`Добавлено: ${details.title}`);
}

function readFoodForm(form, original) {
  const error = $('.form-error', form);
  const entry = { title: form.elements.title.value.trim() || 'Еда', kcal: 0, protein: 0, ...L.foodDetails({ meal: form.elements.meal.value }) };
  let invalid = null;
  for (const [, label, key, limit] of FOOD_FIELDS) {
    const input = form.elements[key];
    const max = Math.max(limit, original?.[key] ?? 0);
    input.removeAttribute('aria-invalid');
    if (!input.value.trim()) continue;
    const value = /^\d+(?:[.,]\d+)?$/.test(input.value.trim()) ? parseNum(input.value) : null;
    if (value == null || value < 0 || value > max) invalid ||= { input, message: `${label} — укажи число от 0 до ${num(max, 0)}.` };
    else entry[key] = value;
  }
  if (!invalid && !original && !FOOD_FIELDS.some(([, , key]) => entry[key] > 0)) {
    invalid = { input: form.elements.kcal, message: 'Укажи калории или хотя бы один макронутриент больше нуля.' };
  }
  if (!invalid) return entry;
  error.textContent = invalid.message;
  error.hidden = false;
  invalid.input.setAttribute('aria-invalid', 'true');
  invalid.input.focus();
  return null;
}

function editFoodSheet(id) {
  const food = state.food.find((entry) => entry.id === id);
  if (!food) return;
  openSheet({
    title: 'Изменить продукт',
    body: `<form class="card stack" id="food-edit-form" novalidate><p class="food-note">${fmtDay(food.date)}</p>
      ${foodFields(food, 'f-edit', 'food-edit-meal', 'food-edit-error')}<button class="btn" type="submit">Сохранить</button></form>`,
    onOpen: (el) => {
      const form = $('#food-edit-form', el);
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        if (cloudConfig && !cloud?.user()) return;
        const index = state.food.findIndex((entry) => entry.id === id);
        if (index < 0) { closeSheet(); toast('Запись не найдена'); return; }
        const { date } = state.food[index];
        const entry = readFoodForm(form, food);
        if (!entry) return;
        state.food[index] = { id, date, ...entry };
        save(); closeSheet(); render();
        [...document.querySelectorAll('[data-act="edit-food"]')].find((button) => button.dataset.id === id)?.focus({ preventScroll: true });
        toast('Запись обновлена');
      });
    },
  });
}

document.addEventListener('submit', (ev) => {
  const form = ev.target;
  if (form.id !== 'food-form') return;
  ev.preventDefault();
  if (cloudConfig && !cloud?.user()) return;
  const entry = readFoodForm(form);
  if (entry) addFood(entry);
});

document.addEventListener('change', ({ target }) => {
  if (target.id === 'rest-signal' && L.validRestSignal(target.value)) {
    state.settings.restSignal = target.value;
    save();
    return;
  }
  if (target.id === 'food-meal') ui.foodMeal = target.value;
  if (target.id === 'food-day') { ui.foodDay = target.value; render(); $('#food-day')?.focus({ preventScroll: true }); }
  if (target.id === 'w-date') {
    const w = currentWorkout();
    if (w) saveWorkoutDate(w, target);
  }
});

// ───────── Настройки ─────────
const APP_VERSION = (new URL(import.meta.url).searchParams.get('v') || 'dev').replace('forma-', '');

/** Ручное обновление: сохраняем данные, сбрасываем кэш сайта и перезапускаемся с новой версией из сети. */
async function appUpdate() {
  if (!navigator.onLine) { toast('Нет интернета, обновить не получится'); return; }
  toast('Обновляю…');
  if (!(await flush())) { toast('Сначала сохрани резервную копию: данные не записаны'); return; }
  try { await (await navigator.serviceWorker?.getRegistration())?.update(); } catch { /* без сервис-воркера */ }
  try { for (const k of await caches.keys()) if (k.startsWith('forma-')) await caches.delete(k); } catch { /* кэша нет */ }
  setTimeout(() => location.reload(), 400);
}

function viewSettings() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const counts = `${state.measurements.length} ${plural(state.measurements.length, 'замер', 'замера', 'замеров')}, ${state.workouts.length} ${plural(state.workouts.length, 'тренировка', 'тренировки', 'тренировок')}, ${state.food.length} ${plural(state.food.length, 'запись', 'записи', 'записей')} еды`;
  const sound = !!(window.AudioContext || window.webkitAudioContext);
  const vibration = typeof navigator.vibrate === 'function';
  const signals = [['silent', 'Без сигнала', true], ['sound', 'Только звук', sound],
    ['vibrate', 'Только вибрация', vibration], ['both', 'Звук и вибрация', sound && vibration]].filter(([, , available]) => available);
  const signal = signals.some(([mode]) => mode === restSignal()) ? restSignal()
    : restSignal() === 'both' && sound ? 'sound' : restSignal() === 'both' && vibration ? 'vibrate' : 'silent';
  return {
    title: 'Настройки', top: topBack('#profile', 'Настройки'),
    html: `${standalone ? '' : `<section class="card"><h2>Поставить на экран «Домой»</h2><ol class="steps"><li>Открой эту страницу в Safari.</li><li>Нажми «Поделиться» внизу экрана.</li><li>Выбери «На экран „Домой“» и нажми «Добавить».</li></ol><p class="small muted" style="margin:10px 0 0">Ярлык открывает «Форму» как приложение. После первой загрузки основные экраны доступны офлайн.</p></section>`}
      <section class="card stack"><h2>Обучение</h2>
        <p class="small muted" style="margin:0">Короткий тур по разделам «Формы»: что где находится и с чего начать.</p>
        <button class="btn secondary" data-act="tour">Пройти обучение</button></section>
      ${cloud?.user() ? accountSettings() : ''}
      <section class="card stack"><h2>Резервная копия</h2>
        <p class="small muted" style="margin:0">В дневнике ${counts}. Обычная JSON-копия подходит для iOS-версии «Формы». Для личных данных используй копию с парольной фразой.</p>
        ${state.settings.lastBackup ? `<p class="small muted" style="margin:0">Последняя копия: ${fmtDay(state.settings.lastBackup)}.</p>` : ''}
        <button class="btn" data-act="export-encrypted">Сохранить защищённую копию</button>
        <button class="btn secondary" data-act="export">Сохранить обычный JSON</button>
        <button class="btn secondary" data-act="import-backup">${cloudConfig ? 'Добавить данные из копии' : 'Восстановить из копии'}</button>
        ${snapAt ? `<button class="btn ghost" data-act="undo-restore">Вернуть данные, какими они были до восстановления ${fmtDay(snapAt, false)}</button>` : ''}</section>
      <section class="card stack" id="ai-settings"><h2>ИИ-советник</h2>
        <p class="small muted" style="margin:0">Запросы в DeepSeek отключены. История разговоров остаётся доступной.</p>
        ${AI.hasLegacyKey() ? '<button class="btn danger" data-act="ai-forget">Удалить прежний ключ с устройства</button>' : ''}</section>
      <section class="card stack"><h2>Таймер отдыха</h2><div class="seg">${[60, 90, 120, 180].map((s) => `<button class="${state.settings.restSeconds === s ? 'on' : ''}" data-act="rest" data-s="${s}">${s < 120 ? `${s} с` : `${s / 60} мин`}</button>`).join('')}</div>
        <div class="field"><label for="rest-signal">Сигнал окончания отдыха</label><select id="rest-signal">
        ${signals.map(([mode, label]) => `<option value="${mode}"${mode === signal ? ' selected' : ''}>${label}</option>`).join('')}</select></div>
        ${!sound || !vibration ? `<p class="small muted">Этот браузер не поддерживает ${!sound && !vibration ? 'звук и вибрацию' : !sound ? 'звук' : 'вибрацию'} для таймера.</p>` : ''}
        <p class="small muted" style="margin:0">Запускается, когда отмечаешь подход выполненным.</p></section>
${!cloudConfig ? `      <section class="card stack"><h2>Данные</h2>${state.demo ? '<button class="btn secondary" data-act="clear-demo">Удалить примерные данные</button>' : '<button class="btn ghost" data-act="load-demo">Показать примерные данные</button>'}
        <button class="btn danger" data-act="erase">Стереть всё</button></section>
` : ''}      <section class="card stack"><h2>Обновление</h2>
        <p class="small muted" style="margin:0">Новая версия подтягивается сама при каждом запуске, если есть интернет. Ярлык переустанавливать не нужно: при удалении ярлыка iPhone стирает и данные приложения.</p>
        <button class="btn secondary" data-act="app-update">Обновить сейчас</button></section>
      <p class="small muted" style="text-align:center">Форма для браузера · версия ${esc(APP_VERSION)}</p>`,
  };
}

async function shareFile(json, name, title) {
  const file = new File([json], name, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title }); return; }
  } catch (e) { if (e?.name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Файл сохранён в «Загрузки»');
}

function applyMachines(json) {
  const r = L.mergeMachines(machines(), json);
  state.machines = r.machines;
  for (const m of r.machines) { aiEnsureExercise({ name: m.exercise, group: m.group }); for (const x of m.exercises || []) aiEnsureExercise(x); }
  return r;
}

function importMachines(file) {
  file.text().then((text) => {
    let r;
    try { r = applyMachines(text); } catch (e) { toast(e.message); return; }
    save(); render();
    toast(`Добавлено ${r.added}, обновлено ${r.updated}`);
  });
}

// База тренажёров зала лежит рядом с сайтом и подтягивается сама при первом запуске и при её обновлении.
let gymSyncing = false;
async function syncGymBase(force = false) {
  if (gymSyncing) return;
  gymSyncing = true;
  if (force && route().name === 'gym') render();
  try {
    const res = await fetch('./gym-base.json', { cache: 'no-cache' });
    if (!res.ok) return;
    const json = await res.json();
    const v = String(json.version || '');
    if (!v || (state.settings.gymBase === v && machines().length && !force)) return;
    if (cloudConfig && !cloud?.user()) return;
    if (cloudConfig) cloudGym = json;
    const r = applyMachines(json);
    state.settings.gymBase = v;
    if (!cloudConfig) save();
    if (['catalog', 'w'].includes(route().name)) render();
    if (force && (r.added || r.removed)) toast([r.added ? `Тренажёры: +${r.added}` : '', r.removed ? `убрано дублей: ${r.removed}` : ''].filter(Boolean).join(', '));
  } catch { if (force) toast('Не получилось загрузить, проверь интернет'); /* иначе попробуем в следующий раз */ } finally {
    gymSyncing = false;
    if (route().name === 'gym') render();
  }
}

async function exportBackup(password = '', source = state) {
  try {
    const raw = JSON.stringify(L.makeBackup(source), null, 2);
    if (new TextEncoder().encode(raw).length > backupLimit) throw new Error('Копия больше 20 МБ.');
    const json = password ? await encryptBackup(raw, password) : raw;
    const name = `forma-${dayKey(new Date())}${password ? '-protected' : ''}.json`;
    await shareFile(json, name, 'Резервная копия «Формы»');
    if (source === state) {
      state.settings.lastBackup = new Date().toISOString();
      save(); render();
    }
  } catch (error) { toast(error.message || 'Не удалось сохранить копию.'); }
}

function passphraseSheet(title, action, callback, minimum = 1) {
  openSheet({
    title, right: action,
    body: `<div class="field"><label for="backup-phrase">Парольная фраза</label><input type="password" id="backup-phrase" autocomplete="off" maxlength="512"></div>
      ${minimum > 1 ? `<p class="small muted">Выбери отдельную фразу длиной от ${minimum} символов. Она понадобится для восстановления копии.</p>` : ''}`,
    onRight: (sheet) => {
      const password = sheet.querySelector('#backup-phrase').value;
      if (password.length < minimum) { toast('Проверь длину парольной фразы'); return; }
      closeSheet();
      callback(password);
    },
  });
}

async function importBackup(file) {
  try {
    if (file.size > 28000000) throw new Error('Файл слишком большой.');
    const text = await file.text();
    if (JSON.parse(text)?.format === 'forma-encrypted-backup') {
      passphraseSheet('Защищённая копия', 'Открыть', async (password) => {
        try { await importBackupText(await decryptBackup(text, password)); }
        catch (error) { toast(error.message); }
      });
    } else await importBackupText(text);
  } catch (error) { toast(error instanceof SyntaxError ? 'Файл не читается: это не JSON.' : error.message); }
}

async function importBackupText(text) {
  if (cloudConfig) return previewCloudImport(await readStableBackup(text));
  let next;
  try { next = L.readBackup(text, state.settings, state.aiChats); } catch (error) { toast(error.message); return; }
  confirmSheet('Восстановить копию?', `В копии ${next.measurements.length} замеров, ${next.workouts.length} тренировок и ${next.food.length} записей еды. После восстановления: ${next.aiChats.length} разговоров ИИ. Текущие данные в браузере заменятся.`, 'Заменить данные', () => {
    if (aiState.busy) { toast('Дождись ответа ИИ и повтори восстановление'); return; }
    replaceStateWithSnapshot(state, next).then((ok) => {
      if (!ok) { toast('Не удалось безопасно восстановить копию. Текущие данные не заменены.'); return; }
      snapAt = new Date().toISOString();
      state = next; resetAIFromState(); go('body'); render(true);
      toast('Данные восстановлены. Вернуть как было можно в Настройках');
    });
  });
}

function previewCloudImport(source) {
  try {
    if (source.demo) { toast('Для переноса выбери копию своих данных.'); return; }
    const owner = cloud.user();
    if (!owner) return;
    const records = project(source, { catalogMachineIds: new Set(cloudConfig.catalogMachineIds) });
    const plan = cloud.preview(records);
    openSheet({
      title: 'Добавить записи из копии',
      body: `<p class="small">Аккаунт назначения · <strong>${esc(owner.email)}</strong></p>
        <p class="small">В источнике ${source.workouts.length} тренировок, ${source.measurements.length} замеров, ${source.food.length} записей питания и ${source.aiChats.length} разговоров.</p>
        <p class="small">Добавится ${plan.added.length} записей. Уже совпадают ${plan.identical}. Различаются при совпадающем идентификаторе ${plan.differences.length}, эти записи нужно сверить вручную.</p>
        <button class="btn block" data-import-source>Добавить записи</button>`,
      onOpen: (sheet) => {
        sheet.querySelector('[data-import-source]').addEventListener('click', async (event) => {
          const button = event.currentTarget;
          button.disabled = true;
          if (cloud.user()?.id !== owner.id) return;
          const result = await cloud.import(source, records);
          closeSheet();
          cloud.refreshView();
          if (!result) { toast('Не удалось записать перенос в защищённый кеш.'); return; }
          toast(`В очереди синхронизации ${result.added.length}. Совпали ${result.identical}. Требуют сверки ${result.differences.length}.`);
        });
      },
    });
  } catch (error) { toast(error.message); }
}

function clearDemo(rerender = true) {
  const keep = { theme: state.settings.theme, tourDone: state.settings.tourDone, restSeconds: state.settings.restSeconds,
    restSignal: restSignal(), favorites: L.cleanFavorites(state.settings.favorites), activeProgram: rerender ? null : state.settings.activeProgram };
  state = { ...L.emptyState(), aiChats: state.aiChats, machines: state.machines, workoutDrafts: state.workoutDrafts };
  state.settings = { ...state.settings, ...keep };
  save();
  if (rerender) render(); else toast('Примерные данные удалены, дальше всё твоё');
}

// ───────── События ─────────
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]');
  if (!el || (cloudConfig && !cloud?.user())) return;
  const act = el.dataset.act;
  const w = currentWorkout();
  const E = w && el.dataset.e != null ? w.exercises[+el.dataset.e] : null;
  const S = E && el.dataset.s != null ? E.sets[+el.dataset.s] : null;
  switch (act) {
    case 'go': ev.preventDefault(); go(el.dataset.to); break;
    case 'import-pdf': pickFile('application/pdf,.pdf', importPdf); break;
    case 'import-backup': pickFile('application/json,.json', importBackup); break;
    case 'cloud-sync': cloud.requestSync(); break;
    case 'cloud-conflicts': viewConflicts(); break;
    case 'cloud-logout':
      confirmSheet('Выйти из аккаунта?', 'Несинхронизированные записи останутся в защищённом кеше этого аккаунта.', 'Выйти', async () => {
        if (await cloud.stop()) location.reload();
        else toast('Не удалось сохранить записи. Сохрани резервную копию перед выходом.');
      }, false);
      break;
    case 'export':
      confirmSheet('Сохранить обычный JSON?', 'В этом файле будут личные данные в открытом виде. Храни его в безопасном месте.', 'Сохранить JSON', () => exportBackup(), false);
      break;
    case 'export-encrypted':
      passphraseSheet('Защищённая копия', 'Сохранить', exportBackup, 12);
      break;
    case 'app-update': appUpdate(); break;
    case 'tour': startTour(); break;
    case 'backup-options':
      openSheet({ title: 'Резервная копия', left: 'Закрыть', body: `
        <button class="btn block" data-act="export">Сохранить копию</button>
        <button class="btn secondary block" data-act="import-backup">Восстановить из копии</button>` });
      break;
    case 'theme':
      if (L.validTheme(el.dataset.theme)) {
        state.settings.theme = el.dataset.theme;
        save(); flush(); render();
        document.querySelector('[data-act="theme"][aria-pressed="true"]' + (el.matches('.premium-icon') ? ', .premium-icon[data-act="theme"]' : ''))?.focus({ preventScroll: true });
      }
      break;
    case 'palette':
      if (['premium', 'energy', 'balance'].includes(el.dataset.palette)) {
        state.settings.palette = el.dataset.palette; save(); flush(); render();
        document.querySelector(`[data-act="palette"][data-palette="${state.settings.palette}"]`)?.focus({ preventScroll: true });
      }
      break;
    case 'undo-restore':
      if (cloudConfig) break;
      confirmSheet('Вернуть прежние данные?', 'Данные станут такими, какими были до восстановления из файла. То, что ты записал после восстановления, пропадёт.', 'Вернуть', () => {
        loadSnapshot().then(async (snap) => {
          if (!snap?.state) { toast('Прежних данных не нашлось'); snapAt = null; render(); return; }
          if (aiState.busy) { toast('Дождись ответа ИИ и повтори восстановление'); return; }
          const previous = { ...snap.state, aiChats: snap.state.aiChats ?? state.aiChats };
          if (!(await replaceStateWithSnapshot(state, previous))) { toast('Не удалось безопасно вернуть данные. Текущие данные не заменены.'); return; }
          state = previous; resetAIFromState(); snapAt = new Date().toISOString(); render(true); toast('Вернул прежние данные');
        });
      });
      break;
    case 'load-demo':
      if (cloudConfig) { toast('Пример доступен в локальной версии приложения'); break; }
      if (!L.canLoadDemo(state, machines())) {
        toast('Примерные данные показываются только в пустом приложении'); break;
      }
      {
        const demo = demoState();
        const machineExerciseNames = new Set(machines().flatMap((m) => [m.exercise, ...(m.exercises || []).map((e) => e.name)])
          .filter(Boolean).map((name) => String(name).toLocaleLowerCase('ru')));
        const gymExercises = state.exercises.filter((exercise) => exercise.isCustom && !exercise.note &&
          machineExerciseNames.has(String(exercise.name).toLocaleLowerCase('ru')));
        const demoNames = new Set(demo.exercises.map((exercise) => exercise.name.toLocaleLowerCase('ru')));
        demo.exercises.push(...gymExercises.filter((exercise) => !demoNames.has(exercise.name.toLocaleLowerCase('ru'))));
        state = { ...demo, settings: { ...demo.settings, theme: state.settings.theme, tourDone: state.settings.tourDone, restSeconds: state.settings.restSeconds,
          restSignal: restSignal(), favorites: L.cleanFavorites(state.settings.favorites) }, aiChats: state.aiChats, machines: state.machines, workoutDrafts: state.workoutDrafts };
      } save(); render(true); break;
    case 'clear-demo': clearDemo(); toast('Примерные данные удалены'); break;
    case 'erase': if (cloudConfig) break; confirmSheet('Стереть все данные?', 'Замеры, тренировки и питание удалятся из этого браузера. История ИИ останется. Отменить нельзя, поэтому сначала сохрани копию.', 'Стереть всё', async () => { const chats = state.aiChats; await clearState(); state = { ...L.emptyState(), aiChats: chats }; save(); go('body'); render(true); }); break;
    case 'body-metric': ui.bodyMetric = el.dataset.m; render(); break;
    case 'seg-mode': ui.segMode = el.dataset.m; render(); $('[data-act="seg-mode"][aria-pressed="true"]')?.focus({ preventScroll: true }); break;
    case 'measurement': measurementSheet(el.dataset.day, Number(el.dataset.index)); break;
    case 'weigh-in': weighInSheet(); break;
    case 'body-range': bodyRangeSheet(state.measurements); break;
    case 'body-history': {
      const details = $('.premium-more');
      details.open = true; ui.bodyDetails = true;
      $('#body-history-heading')?.focus();
      break;
    }
    case 'body-more': {
      const previous = ui.bodyLimit || 12;
      ui.bodyLimit = previous + 12; render();
      document.querySelectorAll('#body-history [data-act="measurement"]')[previous]?.focus();
      break;
    }
    case 'new-workout': closeSheet(); newWorkout(); break;
    case 'plan-day': planDay(el.dataset.day, el.dataset.kind, el.dataset.id); break;
    case 'gym-find': gymFind(); break;
    case 'gym-sync': syncGymBase(true); break;
    case 'catalog-group':
    case 'gym-group': {
      ui[act === 'gym-group' ? 'gymG' : 'catalogGroup'] = el.dataset.g;
      render();
      const selected = `[data-act="${act}"][aria-pressed="true"]`;
      $(selected)?.focus();
      break;
    }
    case 'cal-month': { const d = calBase(); d.setMonth(d.getMonth() + +el.dataset.d); ui.calMonth = d; render(); break; }
    case 'cal-day': calDay(el.dataset.day); break;
    case 'gym-import': pickFile('application/json,.json', importMachines); break;
    case 'gym-export': shareFile(JSON.stringify(L.machinesFile(machines())), `moy-zal-${dayKey(new Date())}.json`, 'Мой зал'); break;
    case 'gym-manual': machineSheet({ name: '', exercise: '', group: 'other', settings: '', photo: null }, { isNew: true }); break;
    case 'gym-open': { ev.preventDefault(); const m = machines().find((x) => x.id === el.dataset.id); if (m) machineSheet(m); break; }
    case 'repeat-last': {
      const last = latestCompletedWorkout();
      if (!last || resumeWorkout()) break;
      if (state.demo) clearDemo(false);
      const nw = repeatWorkout(last);
      if (beginWorkout(nw)) go(`w-${nw.id}`);
      break;
    }
    case 'start-program': newWorkout(L.programById(state.settings.activeProgram), +el.dataset.day); break;
    case 'set-program': state.settings.activeProgram = el.dataset.id || null; save(); go('diary'); break;
    case 'plan-program-day': planProgramDay(el.dataset.id, Number(el.dataset.index)); break;
    case 'favorite': {
      const key = favoriteKey(el.dataset.kind, el.dataset.id);
      const favorites = L.cleanFavorites(state.settings.favorites);
      const marked = favorites.includes(key);
      const next = L.cleanFavorites(marked ? favorites.filter((item) => item !== key) : [...favorites, key]);
      if (!marked && !next.includes(key)) { toast('Не удалось добавить в избранное'); break; }
      state.settings.favorites = next;
      save();
      el.setAttribute('aria-pressed', String(!marked));
      if (route().name === 'programs') filterPrograms();
      else if (route().name === 'gym') filterLibrary('#gym-none', ui.gymQ, ui.gymType, ui.gymBrand);
      else if (route().name === 'catalog') filterLibrary('#catalog-empty', ui.catalogQuery, ui.catalogType);
      else if (route().name === 'profile' && route().arg === 'favorites') {
        render();
        if (!el.closest('.sheet')) $('#view')?.focus({ preventScroll: true });
      }
      flush().then((saved) => {
        toast(saved ? (marked ? 'Убрано из избранного' : 'Добавлено в избранное') : 'Сохранение избранного не подтверждено.');
      });
      break;
    }
    case 'add-exercise':
      exercisePicker((name) => {
        const exercise = { name, sets: setsFromPrevious(name, w.date, w.id, w.programID) };
        w.exercises.push(exercise);
        ui.selectedWorkoutExercise = exercise;
        save(); render();
        $('.ex-card .name')?.scrollIntoView({ block: 'center' });
      });
      break;
    case 'ex-menu': exerciseMenu(+el.dataset.e); break;
    case 'workout-options':
      openSheet({ title: 'Действия тренировки', left: 'Закрыть', body: `${lockCard(w)}<button class="btn danger block" data-act="del-workout">Удалить тренировку</button>` });
      break;
    case 'workout-exercise':
      if (!E) break;
      ui.selectedWorkoutExercise = E;
      render();
      $('#workout-editor .name')?.focus();
      break;
    case 'next-set': {
      if (!E) break;
      if (w.exercises.length > 1 && E !== ui.selectedWorkoutExercise) {
        ui.selectedWorkoutExercise = E;
        render();
      }
      const next = $(`[data-act="toggle-done"][data-e="${el.dataset.e}"][data-s="${el.dataset.s}"]`);
      next?.focus({ preventScroll: true });
      next?.scrollIntoView({ block: 'center' });
      break;
    }
    case 'exercise-info': exerciseInfo(el.dataset.name, el.dataset.machine); break;
    case 'new-exercise': exercisePicker((name) => exerciseInfo(name), 'Своё упражнение'); break;
    case 'apply-sug': {
      const prev = previousWorkoutEntry(w, E.name);
      const sug = prev && L.suggest(prev.e.sets, E.name, groupOf(E.name), rangeFor(w, E.name));
      if (sug) { E.sets = sug.sets.map((s) => ({ ...s, isDone: false })); save(); render(); }
      break;
    }
    case 'toggle-warm': S.isWarmup = !S.isWarmup; save(); render(); break;
    case 'toggle-done':
      if (markedSet(w, E, S)) {
        S.isDone = false;
        if (ui.timer?.set === S) { ui.timer = null; drawTimer(); }
        save();
      } else if (!markWorkoutRow(w, +el.dataset.e, +el.dataset.s)) break;
      render();
      document.querySelector(`[data-act="toggle-done"][data-e="${el.dataset.e}"][data-s="${el.dataset.s}"]`)?.focus({ preventScroll: true });
      lockUpdate();
      break;
    case 'lock-on': closeSheet(); lockStart(w); break;
    case 'lock-off': closeSheet(); lockStop(); render(); toast('Экран блокировки выключен'); break;
    case 'cardio-photo': cardioPhoto(w, +el.dataset.e); break;
    case 'del-set': {
      if (!S) break;
      const index = +el.dataset.s;
      E.sets.splice(index, 1);
      ui.removedSet = { exercise: E, index, set: S };
      if (ui.timer?.set === S) { ui.timer = null; drawTimer(); }
      save(); render(); lockUpdate();
      $(`[data-act="restore-set"][data-e="${el.dataset.e}"]`)?.focus();
      break;
    }
    case 'restore-set': {
      const removed = ui.removedSet;
      if (!removed || removed.exercise !== E) break;
      const index = Math.min(removed.index, E.sets.length);
      E.sets.splice(index, 0, removed.set);
      ui.removedSet = null;
      save(); render(); lockUpdate();
      $(`[data-act="toggle-done"][data-e="${el.dataset.e}"][data-s="${index}"]`)?.focus();
      break;
    }
    case 'add-set': { const last = E.sets.at(-1); E.sets.push(last ? { ...last, isWarmup: false, isDone: false } : { weight: 0, reps: 0, isWarmup: false, isDone: false }); save(); render(); break; }
    case 'finish': finishWorkout(w); break;
    case 'w-start': {
      const workout = w || state.workouts.find((item) => item.id === el.dataset.id && item.planned);
      if (!workout || !beginWorkout(workout)) break;
      if (w) render(); else go(`w-${workout.id}`);
      toast('Тренировка началась');
      break;
    }
    case 'w-remind': remindWorkout(w); break;
    case 'remind-id': { const rw = state.workouts.find((x) => x.id === el.dataset.id); if (rw) remindWorkout(rw); break; }
    case 'del-workout':
      confirmSheet('Удалить тренировку?', `«${w.title}» от ${fmtDay(w.date)} удалится вместе со всеми подходами.`, 'Удалить', () => {
        state.workouts = state.workouts.filter((x) => x.id !== w.id);
        if (ui.timer?.workoutId === w.id) { ui.timer = null; drawTimer(); }
        if (lock.id === w.id) lockStop();
        save(); go('diary');
      });
      break;
    case 'timer-open': openRestTimer(); break;
    case 'timer-restart': {
      const timer = ui.timer;
      if (!timer) break;
      startTimer(timer.total, timer.workoutId, timer.set);
      lockUpdate();
      break;
    }
    case 'timer-add': {
      if (!ui.timer) break;
      const adjustment = +el.dataset.v * 1000;
      if (ui.timer.pausedLeft != null) ui.timer.pausedLeft = Math.max(0, ui.timer.pausedLeft + adjustment);
      else ui.timer.endsAt = Date.now() + Math.max(0, restTimeLeft(ui.timer) + adjustment);
      ui.timer.total = Math.max(1, ui.timer.total + adjustment / 1000);
      if (restTimeLeft(ui.timer) > 0) ui.timer.notified = false;
      drawTimer(); lockUpdate();
      break;
    }
    case 'timer-pause':
      if (!ui.timer) break;
      if (ui.timer.pausedLeft != null) {
        ui.timer.endsAt = Date.now() + ui.timer.pausedLeft;
        delete ui.timer.pausedLeft;
      } else ui.timer.pausedLeft = Math.max(0, restTimeLeft(ui.timer));
      drawTimer(); lockUpdate();
      break;
    case 'timer-stop':
      ui.timer = null; drawTimer(); lockUpdate();
      ($('[data-act="next-set"]') || $('#view'))?.focus({ preventScroll: true });
      break;
    case 'diary-stat-period': ui.diaryStatsMonth = el.dataset.month === '1'; ui.diaryStatsOffset = 0; render(); $('[data-act="diary-stat-period"][aria-pressed="true"]')?.focus(); break;
    case 'diary-stat-step': {
      ui.diaryStatsOffset = Math.min(0, (ui.diaryStatsOffset || 0) + +el.dataset.d);
      render();
      ($(`[data-act="diary-stat-step"][data-d="${el.dataset.d}"]:enabled`) || $('.diary-stat-period .on'))?.focus();
      break;
    }
    case 'period': ui.period = +el.dataset.p; render(); break;
    case 'history-kind': analyticsFilter.detail = el.dataset.value; analyticsFilter.metric = ''; render(); break;
    case 'history-metric': analyticsFilter.metric = el.dataset.value; render(); break;
    case 'goal': state.settings.nutritionGoal = el.dataset.g; save(); render(); break;
    case 'preset': addFood(L.FOOD_PRESETS[+el.dataset.i], el.dataset.i); break;
    case 'edit-food': editFoodSheet(el.dataset.id); break;
    case 'del-food': {
      const food = state.food.find((f) => f.id === el.dataset.id);
      if (food) confirmSheet('Удалить продукт?', `«${food.title}» · ${fmtDay(food.date)}`, 'Удалить', () => {
        state.food = state.food.filter((f) => f.id !== food.id);
        save(); render();
        ($('#f-title') || $('#food-day'))?.focus({ preventScroll: true });
        toast('Продукт удалён');
      });
      break;
    }
    case 'rest': state.settings.restSeconds = +el.dataset.s; save(); render(); break;
    case 'play': startPlayer(el.dataset.id); break;
    case 'tpl-start': startTemplate(el.dataset.id); break;
    case 'ai-send': case 'ai-suggest': case 'ai-new': case 'ai-history': case 'ai-think': case 'ai-copy': case 'ai-retry':
    case 'ai-photo': case 'ai-photo-x': case 'ai-ex-add': case 'ai-ex-workout': case 'ai-ex-gym': case 'ai-plan': case 'ai-plan-all':
      ev.preventDefault(); aiAct(act, el); break;
    case 'ai-key': aiKeySheet(); break;
    case 'ai-forget':
      confirmSheet('Удалить прежний ключ?', 'Локальная копия ключа DeepSeek будет удалена из этого браузера.', 'Удалить ключ', () => {
        AI.removeLegacyKey(); render(); toast('Локальный ключ удалён');
      });
      break;
    case 'b-sec': case 'b-sets': case 'b-rounds': case 'b-rest': case 'b-rrest': case 'b-del': case 'b-up': case 'b-down': case 'b-add': case 'b-menu': case 'b-save': case 'b-start': case 'b-discard': case 'b-delete':
      builderAct(act, el); break;
    default: break;
  }
});

document.addEventListener('input', (ev) => {
  const el = ev.target;
  if (cloudConfig && !cloud?.user()) return;
  if (el.id === 'ai-input') { aiState.draft = el.value; autoGrow(); return; }
  if (el.id === 'catalog-search' || el.id === 'catalog-type') {
    ui[el.id === 'catalog-search' ? 'catalogQuery' : 'catalogType'] = el.value;
    filterLibrary('#catalog-empty', ui.catalogQuery, ui.catalogType);
    return;
  }
  if (el.id === 'gym-q' || el.id === 'gym-type' || el.id === 'gym-brand') {
    ui[{ 'gym-q': 'gymQ', 'gym-type': 'gymType', 'gym-brand': 'gymBrand' }[el.id]] = el.value;
    filterLibrary('#gym-none', ui.gymQ, ui.gymType, ui.gymBrand);
    return;
  }
  if (el.dataset.b && ui.draft) {
    const t = ui.draft.t;
    if (el.dataset.b === 'title') t.title = el.value.slice(0, 60);
    else {
      const v = parseNum(el.value);
      const it = t.items[+el.dataset.i];
      if (it && v != null && v >= 1 && v <= 100) it.reps[el.dataset.b === 'lo' ? 0 : 1] = Math.round(v);
    }
    storeWorkoutDraft(ui.draft);
    return;
  }
  const w = currentWorkout();
  if (!w) return;
  if (el.dataset.in) {
    const exercise = w.exercises[+el.dataset.e];
    const S = exercise?.sets[+el.dataset.s];
    if (!S) return;
    const field = el.dataset.in;
    const clean = el.value.trim().replace(/\s/g, '');
    const v = parseNum(clean);
    if (!/^\d*(?:[.,]\d*)?$/.test(clean) || v == null || v > (field === 'level' ? 100 : 1000) ||
        (field === 'reps' && setGroup(w, exercise) !== 'cardio' && !Number.isInteger(v))) {
      el.setAttribute('aria-invalid', 'true');
      return;
    }
    el.removeAttribute('aria-invalid');
    if (field === 'level') { if (v > 0) S.level = Math.round(v * 10) / 10; else delete S.level; }
    else S[field] = v;
    save();
    const stats = $('#w-stats');
    if (stats) stats.innerHTML = workoutStats(w).map((s) => `<span>${s}</span>`).join('');
    lockUpdate();
  } else if (el.dataset.win) {
    const k = el.dataset.win;
    if (k === 'title') {
      w.title = el.value.slice(0, 80) || 'Тренировка';
      $('#workout-title').textContent = w.title;
    }
    else if (k === 'note') w.note = el.value.slice(0, 2000);
    else if (k === 'date') return;
    else if (k === 'durationMinutes') { const v = parseNum(el.value); w.durationMinutes = v != null && v > 0 && v <= 1440 ? Math.round(v) : null; }
    save();
  }
});

// Enter в поле веса переводит на повторы, в повторах закрывает клавиатуру.
document.addEventListener('keydown', (ev) => {
  if (ev.target.matches?.('.body-chart-point') && (ev.key === 'Enter' || ev.key === ' ')) {
    ev.preventDefault();
    if (!cloudConfig || cloud?.user()) measurementSheet(ev.target.dataset.day, Number(ev.target.dataset.index));
    return;
  }
  if (ev.target.id === 'ai-input' && ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing && matchMedia('(hover: hover)').matches) { ev.preventDefault(); aiSend(); return; }
  if (ev.key !== 'Enter' || !ev.target.dataset?.in) return;
  ev.preventDefault();
  const inputs = [...document.querySelectorAll('[data-in]')];
  const i = inputs.indexOf(ev.target);
  const nextIn = inputs[i + 1];
  if (nextIn && (ev.target.dataset.in === 'weight' || (ev.target.dataset.in === 'reps' && nextIn.dataset.in === 'level'))) nextIn.focus(); else ev.target.blur();
});

// ───────── Обучение ─────────
function startTour() {
  closeSheet();
  openTour({
    icon, go,
    empty: !state.measurements.length && !state.workouts.length,
    standalone: matchMedia('(display-mode: standalone)').matches || !!navigator.standalone,
    onClose: () => { if (!state.settings.tourDone) { state.settings.tourDone = new Date().toISOString(); save(); } },
  });
}

const syncLabels = {
  pending: 'Есть записи в очереди', syncing: 'Синхронизация…', synced: 'Синхронизировано',
  offline: 'Офлайн · записи сохраняются на устройстве', error: 'Не удалось синхронизировать · будет повтор',
  conflict: 'Есть записи с разными версиями',
};

function updateSyncStatus(next = syncState) {
  syncState = next;
  const status = $('#cloud-status');
  if (status) status.textContent = syncLabels[next];
  const button = $('#cloud-conflicts');
  if (button) button.hidden = !cloud?.conflicts().length;
}

function accountSettings() {
  return `<section class="card stack"><h2>Аккаунт Forma</h2>
    <p class="small" style="margin:0;overflow-wrap:anywhere">${esc(cloud.user().email)}</p>
    <p id="cloud-status" class="muted small" role="status" style="margin:0"></p>
    <button class="btn secondary" data-act="cloud-sync">Синхронизировать сейчас</button>
    <button class="btn secondary" id="cloud-conflicts" data-act="cloud-conflicts" hidden>Разобрать конфликты</button>
    <p class="small muted" style="margin:0">Чтобы перенести дневник без аккаунта, сохрани копию в прежней версии и выбери её в разделе «Резервная копия».</p>
    <button class="btn ghost" data-act="cloud-logout">Выйти</button></section>`;
}

const recordKind = { workout: 'Тренировка', food: 'Питание', chat: 'Разговор', template: 'Программа',
  machine: 'Тренажёр', measurement: 'Замер', exercise: 'Упражнение', setting: 'Настройка' };
function viewConflicts() {
  const [conflict] = cloud.conflicts();
  if (!conflict) return;
  const describe = (record) => record?.payload == null ? 'Удалено' : JSON.stringify(record.payload, null, 2);
  openSheet({
    title: `Разные версии · ${recordKind[conflict.local.kind]}`,
    body: `<details class="card"><summary>На этом устройстве</summary><pre class="summary-pre">${esc(describe(conflict.local))}</pre></details>
      <details class="card"><summary>На сервере</summary><pre class="summary-pre">${esc(describe(conflict.remote))}</pre></details>
      <button class="btn block" data-conflict="local">Оставить эту версию</button>
      <button class="btn secondary block" data-conflict="remote">Взять версию сервера</button>`,
    onOpen: (sheet) => sheet.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-conflict]');
      if (!button) return;
      sheet.querySelectorAll('[data-conflict]').forEach((item) => { item.disabled = true; });
      const ok = await cloud.resolve(conflict.id, button.dataset.conflict === 'local');
      closeSheet();
      cloud.refreshView();
      if (!ok) toast('Не удалось сохранить решение');
      else viewConflicts();
    }),
  });
}

function renderAuth(message = '') {
  const app = $('#app');
  $('.tabbar').hidden = true;
  $('#tabs').replaceChildren();
  document.documentElement.dataset.theme = 'system';
  document.body.classList.remove('premium-page', 'chat-mode', 'drive-training-design');
  delete document.body.dataset.screen;
  delete document.body.dataset.tab;
  const login = authView === 'login';
  const recover = authView === 'recover';
  const invite = authView === 'invite';
  const title = login ? 'Вход в Forma' : recover ? 'Восстановление доступа' : invite ? 'Активация приглашения' : 'Новый пароль';
  app.innerHTML = `<header class="top"><h1>Форма</h1></header><main class="view"><form class="card stack" id="cloud-login">
    <h2>${title}</h2>
    ${login ? '<p class="small muted">Для входа нужен интернет и аккаунт, допущенный к закрытому тестированию.</p>' : ''}
    ${login || recover ? '<div class="field"><label for="account-email">Электронная почта</label><input id="account-email" name="email" type="email" autocomplete="username" maxlength="254" required></div>' : ''}
    ${recover ? '' : `<div class="field"><label for="account-password">${login ? 'Пароль' : 'Новый пароль'}</label><input id="account-password" name="password" type="password" autocomplete="${login ? 'current-password' : 'new-password'}" maxlength="1024" required></div>`}
    ${login && vaultNeedsPassword ? '<div class="field"><label for="vault-password">Прежний пароль для локальных записей</label><input id="vault-password" name="previousPassword" type="password" autocomplete="off" maxlength="1024" required></div>' : ''}
    <p class="small" role="status" id="auth-message" style="margin:0">${esc(message)}</p>
    <button class="btn block" type="submit">${login ? 'Войти' : recover ? 'Запросить письмо' : invite ? 'Задать пароль' : 'Сменить пароль'}</button>
    <button class="btn ghost" type="button" id="auth-switch">${login ? 'Не помню пароль' : 'Ко входу'}</button>
  </form></main>`;
  const form = app.querySelector('#cloud-login');
  form.querySelector('#auth-switch').onclick = async () => {
    const email = form.elements.email?.value;
    if (!login && !recover) {
      for (const element of form.elements) element.disabled = true;
      await cloud.cancelPasswordSetup();
    }
    authView = login ? 'recover' : 'login';
    vaultNeedsPassword = false;
    renderAuth();
    if (email) $('#account-email').value = email;
  };
  form.onsubmit = async (event) => {
    event.preventDefault();
    const controls = [...form.elements];
    if (controls.some((el) => el.disabled)) return;
    const data = new FormData(form);
    controls.forEach((el) => { el.disabled = true; });
    try {
      if (recover) {
        await cloud.sendRecovery(data.get('email').trim());
        form.querySelector('#auth-message').textContent = 'Если почта настроена для этого адреса, придёт письмо. Скопируй ссылку из письма в эту вкладку, чтобы задать новый пароль.';
      } else if (!login) {
        const revoked = await cloud.finishPasswordSetup(data.get('password'));
        authView = 'login';
        renderAuth(invite ? 'Пароль задан. Войди в Forma.' : revoked ? 'Пароль обновлён. Войди с новым паролем.'
          : 'Пароль обновлён. Завершить сеансы на других устройствах не удалось.');
      } else {
        state = await cloud.signIn(data.get('email').trim(), data.get('password'), data.get('previousPassword') || '');
        form.reset();
        render(true);
        syncGymBase();
        cloud.requestSync();
      }
    } catch (error) {
      if (error.code === 'vault' && !vaultNeedsPassword) {
        const email = data.get('email');
        vaultNeedsPassword = true;
        renderAuth(error.message);
        $('#account-email').value = email;
      } else form.querySelector('#auth-message').textContent = error.code ? error.message : 'Операция не завершилась. Проверь подключение и повтори.';
    } finally { controls.forEach((el) => { el.disabled = false; }); }
  };
}

async function startCloud() {
  const { openCloud } = await import('./cloud.js');
  cloud = openCloud(cloudConfig, {
    update: updateSyncStatus,
    locked() {
      closeSheet();
      resetAIFromState();
      state = L.emptyState();
      ui.draft = null;
      $('.tabbar').hidden = true;
      $('#tabs').replaceChildren();
      ui.timer = null; drawTimer();
      $('#app').innerHTML = '<header class="top"><h1>Форма</h1></header><main class="view"><p role="status">Сессия завершена</p></main>';
    },
    storageError: (message) => toast(message || 'Не удалось записать защищённый кеш. Сохрани резервную копию.'),
    canRender: () => !sheetClose && !tourOpen() && !player.el && !aiState.busy &&
      !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName),
    records(next) {
      state = next;
      if (cloudGym) { applyMachines(cloudGym); state.settings.gymBase = String(cloudGym.version || ''); }
      resetAIFromState();
      render();
    },
    expired() {
      closeSheet();
      ui.draft = null;
      $('#app').inert = true;
      $('.tabbar').hidden = true;
      ui.timer = null; drawTimer();
      cloud.stop({ signOut: false, forceLock: true }).then((saved) => {
        if (saved) location.reload();
        else {
          state = L.emptyState();
          resetAIFromState();
          $('#app').inert = false;
          renderAuth('Сессия истекла. Некоторые изменения могли не сохраниться.');
        }
      });
    },
  });
  const query = new URL(location.href);
  const callback = parseAuthLink(query.href);
  let message = '';
  try {
    if (callback.kind === 'recovery') {
      query.search = '';
      history.replaceState(null, '', query);
      if (callback.code) { await cloud.beginRecovery(callback.code, callback.flowId); authView = 'password'; }
      else message = 'Не удалось открыть ссылку. Запроси новую и открой её в той же вкладке.';
    } else if (callback.kind === 'invite') {
      query.hash = '';
      history.replaceState(null, '', query);
      if (callback.tokenHash) { await cloud.beginInvite(callback.tokenHash); authView = 'invite'; }
      else message = 'Приглашение недействительно. Обратись к администратору.';
    }
  } catch (error) {
    message = error.code ? error.message : 'Не удалось открыть ссылку. Проверь подключение и повтори.';
  }
  renderAuth(message);
  addEventListener('online', () => cloud.requestSync());
  addEventListener('offline', () => { if (cloud.user()) updateSyncStatus('offline'); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') cloud.requestSync();
  });
  document.addEventListener('focusout', () => setTimeout(() => cloud.refreshView(), 0));
  addEventListener('hashchange', () => {
    const invite = new URLSearchParams(location.hash.slice(1));
    if (!cloud.user() && invite.get('type') === 'invite') location.reload();
    else cloud.refreshView();
  });
}

// ───────── Запуск ─────────
async function start() {
  if (cloudConfig) await startCloud();
  else {
    const saved = await loadState();
    if (saved && Array.isArray(saved.workouts)) {
      state = { ...L.emptyState(), ...saved, settings: { ...L.emptyState().settings, ...(saved.settings || {}) } };
    }
    if (!Array.isArray(saved?.aiChats)) {
      state.aiChats = L.cleanChats(AI.loadChats()); save();
      if (await flush()) AI.clearLegacyChats();
    }
    for (const [name, group] of L.DEFAULT_EXERCISES) if (!state.exercises.some((e) => e.name === name)) state.exercises.push({ name, group, isCustom: false, note: '' });
    render(true);
    loadSnapshot().then((snap) => { if (snap?.at && Date.now() - new Date(snap.at) < 30 * 864e5) snapAt = snap.at; });
    syncGymBase();
  }
  window.__formaBooted = true;
  persist();
  if ('serviceWorker' in navigator && isSecureContext) {
    // Новая версия сайта ставится в фоне; как только она взяла управление, перезагружаемся один раз.
    let hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    // Не перезагружаемся посреди дела: ИИ читает табло, открыт таймер, чат или окно, идёт тренировка.
    // Тогда обновление ждёт, пока приложение свернут или откроют другой экран.
    const busyNow = () => !!(tourOpen() || player.el || aiState.busy || cardioBusy || gymBusy || sheetClose || route().name === 'w');
    const tryReload = async () => {
      if (!pendingReload || reloaded || busyNow()) return;
      reloaded = true;
      if (await flush()) location.reload();
      else reloaded = false;
    };
    let pendingReload = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) { hadController = true; return; }
      if (pendingReload) return;
      pendingReload = true;
      flush();
      tryReload();
    });
    addEventListener('hashchange', () => setTimeout(tryReload, 300));
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => {});
  }
}
start().catch((e) => window.__formaFail?.(e?.message || String(e)));
export { state, flush };

