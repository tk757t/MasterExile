import { newState, restore, go, toggle, enterZone, permanentProgress, key } from './guide.js';
import { translator } from './i18n.js';

const tauri = window.__TAURI__;
const invoke = (cmd, args) => (tauri ? tauri.core.invoke(cmd, args) : Promise.reject('app'));
const panel = document.getElementById('panel');

const DEFAULTS = {
  lang: navigator.language.startsWith('fr') ? 'fr' : 'en',
  theme: 'slate', opacity: 88, size: 14, showOptional: true, tracking: false, logPath: '',
};

// Réglages et progression restent dans le stockage local de l'application.
const load = (name) => { try { return JSON.parse(localStorage.getItem(name)); } catch { return null; } };
const save = (name, value) => localStorage.setItem(name, JSON.stringify(value));

function loadSettings() {
  const raw = load('settings') ?? {};
  const s = { ...DEFAULTS };
  for (const k of Object.keys(DEFAULTS)) if (typeof raw[k] === typeof DEFAULTS[k]) s[k] = raw[k];
  if (!['fr', 'en'].includes(s.lang)) s.lang = DEFAULTS.lang;
  return s;
}

const settings = loadSettings();
let stages = [];
let state = newState();
let view = 'guide';
let locked = false;
let trackingError = '';
let t = translator(settings.lang);

/** Crée un élément. Les textes passent toujours par textContent, jamais par du HTML. */
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k in node && typeof v === 'boolean') node[k] = v;
    else if (v !== undefined && v !== false) node.setAttribute(k, v);
  }
  node.append(...children.filter((c) => c != null && c !== false));
  return node;
}
const button = (id, label, onclick, props = {}) => el('button', { id, type: 'button', onclick, ...props }, label);

function setState(next) {
  if (next === state) return;
  state = next;
  save('progress', state);
  render();
}
function set(name, value) {
  settings[name] = value;
  save('settings', settings);
  applyLook();
}
function applyLook() {
  const root = document.documentElement;
  root.lang = settings.lang;
  root.dataset.theme = settings.theme;
  root.style.setProperty('--alpha', settings.opacity / 100);
  root.style.setProperty('--size', `${settings.size}px`);
}

function bar() {
  const tab = (name) => button(`tab-${name}`, t(name), () => { view = name; render(); }, { 'aria-pressed': String(view === name) });
  return el('div', { class: 'bar', 'data-tauri-drag-region': '' },
    tab('guide'), tab('route'), tab('settings'),
    el('div', { class: 'grow', 'data-tauri-drag-region': '' }),
    button('lock', t('lock'), () => invoke('set_locked', { locked: true }).catch(() => {})),
    button('hide', t('hide'), () => invoke('hide').catch(() => {})));
}

function guideView() {
  const stage = stages[state.stage];
  const info = stage.town ? t('town') : t('zoneLevel', { n: stage.level });
  const steps = stage.steps.filter((s) => settings.showOptional || !s.optional);
  return [
    el('div', { class: 'head' },
      el('h1', {}, stage.name[settings.lang]),
      el('p', { class: 'sub' }, `${t('act')} · ${info}${stage.optional ? ` · ${t('optional')}` : ''}`)),
    el('ul', { class: 'steps' }, ...steps.map((s) => {
      const tag = s.permanent ? t('permanent') : s.optional ? t('optional') : '';
      const extra = [tag, s.reward?.[settings.lang]].filter(Boolean).join(settings.lang === 'fr' ? ' : ' : ': ');
      return el('li', {}, el('label', { class: 'step' },
        el('input', {
          id: `step-${s.id}`, type: 'checkbox', checked: Boolean(state.done[key(stage, s)]),
          onchange: () => setState(toggle(state, stages, state.stage, s.id)),
        }),
        el('span', {}, el('span', { class: 'text' }, s.text[settings.lang]),
          extra && el('small', { class: s.permanent ? 'bonus' : undefined }, extra))));
    })),
    locked && el('p', { class: 'note' }, t('lockedHint')),
    el('div', { class: 'nav' },
      button('prev', t('previous'), () => setState(go(state, stages, state.stage - 1)), { disabled: state.stage === 0 }),
      el('span', { class: 'sub' }, t('stageOf', { a: state.stage + 1, b: stages.length })),
      button('next', t('next'), () => setState(go(state, stages, state.stage + 1)), { disabled: state.stage === stages.length - 1 })),
  ];
}

function routeView() {
  const p = permanentProgress(state, stages);
  return [
    el('div', { class: 'head' }, el('p', { class: 'sub' }, t('rewards', { a: p.done, b: p.total }))),
    el('div', { class: 'scroll' }, el('ol', { class: 'route' }, ...stages.map((s, i) => {
      const done = s.steps.filter((x) => state.done[key(s, x)]).length;
      return el('li', {}, button(`stage-${s.id}`, el('span', {}, s.name[settings.lang]), () => {
        view = 'guide';
        state = go(state, stages, i);
        save('progress', state);
        render();
      }, { 'data-count': `${done}/${s.steps.length}`, class: done === s.steps.length ? 'complete' : undefined, 'aria-current': i === state.stage ? 'step' : undefined }));
    }))),
  ];
}

function settingsView() {
  const select = (name, options) => el('label', { class: 'row' }, t(name === 'lang' ? 'language' : name),
    el('select', { id: `set-${name}`, onchange: (e) => { set(name, e.target.value); t = translator(settings.lang); render(); } },
      ...options.map(([value, label]) => el('option', { value, selected: settings[name] === value }, label))));
  const range = (name, min, max, step) => el('label', { class: 'row' }, t(name),
    el('input', { id: `set-${name}`, type: 'range', min, max, step, value: settings[name], oninput: (e) => set(name, Number(e.target.value)) }));
  const status = trackingError ? t(`err_${trackingError}`) : t(settings.tracking ? 'trackingOn' : 'trackingOff');
  const keys = [['Ctrl+Shift+G', 'sc_toggle'], ['Ctrl+Shift+L', 'sc_lock'], ['Ctrl+Shift+← →', 'sc_nav']];
  return [el('div', { class: 'scroll' }, el('div', { class: 'form' },
    select('lang', [['fr', 'Français'], ['en', 'English']]),
    select('theme', ['slate', 'forest', 'contrast'].map((x) => [x, t(x)])),
    range('opacity', 30, 100, 1), range('size', 11, 20, 1),
    el('label', { class: 'check' },
      el('input', { id: 'set-optional', type: 'checkbox', checked: settings.showOptional, onchange: (e) => set('showOptional', e.target.checked) }),
      t('showOptional')),
    el('div', { class: 'group' },
      el('label', { class: 'check' },
        el('input', { id: 'set-tracking', type: 'checkbox', checked: settings.tracking, onchange: (e) => setTracking(e.target.checked) }),
        t('tracking')),
      el('p', {}, t('trackingInfo')),
      el('label', { class: 'field' }, t('logPath'),
        el('input', { id: 'set-path', type: 'text', spellcheck: 'false', value: settings.logPath,
          onchange: (e) => { set('logPath', e.target.value.trim()); if (settings.tracking || trackingError) setTracking(true); } })),
      el('p', { class: trackingError ? 'error' : undefined, role: 'status' }, status)),
    el('div', { class: 'group' }, el('strong', {}, t('shortcuts')),
      el('dl', { class: 'keys' }, ...keys.flatMap(([k, d]) => [el('dt', {}, k), el('dd', {}, t(d))]))),
    button('reset', t('reset'), (e) => {
      if (e.target.dataset.sure) { view = 'guide'; setState(newState()); return; }
      e.target.dataset.sure = '1';
      e.target.textContent = t('resetConfirm');
    }, { class: 'reset' }),
    el('p', { class: 'sub' }, t('notice'))))];
}

function render() {
  const focused = document.activeElement?.id;
  const scroll = panel.querySelector('.scroll')?.scrollTop ?? 0;
  const before = panel.dataset.view;
  panel.dataset.view = view;
  panel.classList.toggle('locked', locked);
  const body = locked || view === 'guide' ? guideView() : view === 'route' ? routeView() : settingsView();
  panel.replaceChildren(bar(), ...body.filter(Boolean));
  if (focused) document.getElementById(focused)?.focus({ preventScroll: true });
  if (before === view && panel.querySelector('.scroll')) panel.querySelector('.scroll').scrollTop = scroll;
  else panel.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
}

async function setTracking(on) {
  trackingError = '';
  try {
    await (on ? invoke('start_tracking', { path: settings.logPath }) : invoke('stop_tracking'));
  } catch (error) {
    trackingError = ['not_found', 'wrong_file', 'app'].includes(error) ? error : 'other';
    if (on) invoke('stop_tracking').catch(() => {});
  }
  set('tracking', on && !trackingError);
  render();
}

async function start() {
  applyLook();
  if (tauri) {
    new ResizeObserver(() => {
      const r = panel.getBoundingClientRect();
      invoke('fit', { width: Math.ceil(r.width), height: Math.ceil(r.height) }).catch(() => {});
    }).observe(panel);
  }
  try {
    stages = (await (await fetch('data/act1.json')).json()).stages;
  } catch {
    panel.append(el('p', { class: 'note' }, t('loadError')));
    return;
  }
  state = restore(load('progress'), stages);
  render();
  if (!tauri) return;
  const { listen } = tauri.event;
  await listen('zone', (e) => setState(enterZone(state, stages, e.payload)));
  await listen('step', (e) => setState(go(state, stages, state.stage + e.payload)));
  await listen('locked', (e) => { locked = e.payload; render(); });
  if (settings.tracking) setTracking(true);
}

start();
