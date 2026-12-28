import { newState } from '../guide.js';
import { el, button } from '../dom.js';
import { store, invoke, t, shortcut } from '../store.js';
import { fromEvent } from '../keys.js';
import { exportAll, importAll } from '../backup.js';
import { pause } from '../timer.js';
import { openFile, saveFile, fail, fileNotice } from './build.js';

const ACTIONS = ['item', 'check', 'toggle', 'lock', 'previous', 'next'];

let capturing = null; // action dont on attend la nouvelle combinaison
export let stopCapture = () => {};

function capture(app, action) {
  stopCapture();
  capturing = action;
  // Les raccourcis actuels sont coupés, sinon ils agiraient au lieu d'être lus.
  app.applyKeys({});
  const stop = () => {
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('blur', stop);
    capturing = null;
    stopCapture = () => {};
    app.applyKeys();
  };
  stopCapture = stop;
  const onKey = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const keys = e.key === 'Escape' ? 'stop' : fromEvent(e);
    if (!keys) return;
    if (keys !== 'stop' && keys !== 'invalid') app.set('keys', { ...store.settings.keys, [action]: keys });
    store.keyNotice = keys === 'invalid' ? action : null;
    stop();
  };
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('blur', stop);
}

export function shortcutList(app) {
  return el('ul', { class: 'keys' }, ACTIONS.map((action) => {
    const error = store.keyNotice === action ? 'invalid' : store.keyErrors[action];
    return el('li', {}, el('span', {}, t(`sc_${action}`)),
      button(`key-${action}`, capturing === action ? t('pressKeys') : shortcut(action), () => capture(app, action), { title: t('changeKeys') }),
      error && el('p', { class: 'error', role: 'status' }, t(`key_${error}`)));
  }));
}

export const languageSelect = (app) => el('label', { class: 'row' }, t('language'),
  el('select', { id: 'set-lang', onchange: (e) => { app.set('lang', e.target.value); app.render(); } },
    [['fr', 'Français'], ['en', 'English']].map(([value, label]) => el('option', { value, selected: store.settings.lang === value }, label))));

export function trackingFields(app) {
  const { settings, trackingError } = store;
  return [
    el('label', { class: 'check' },
      el('input', { id: 'set-tracking', type: 'checkbox', checked: settings.tracking, onchange: (e) => app.setTracking(e.target.checked) }),
      t('tracking')),
    el('p', {}, t('trackingInfo')),
    el('label', { class: 'field' }, t('logPath'),
      el('input', {
        id: 'set-path', type: 'text', spellcheck: 'false', value: settings.logPath,
        onchange: (e) => { app.set('logPath', e.target.value.trim()); if (settings.tracking || trackingError) app.setTracking(true); },
      })),
    el('p', { class: trackingError ? 'error' : undefined, role: 'status' },
      trackingError ? t(`err_${trackingError}`) : t(settings.tracking ? 'trackingOn' : 'trackingOff')),
  ];
}

/** Relit les écrans à l'ouverture des réglages : l'un d'eux a pu être branché depuis. */
let screensAt = 0;
function refreshScreens(app) {
  if (Date.now() - screensAt < 5000) return;
  screensAt = Date.now();
  invoke('list_screens').then((list) => {
    const changed = JSON.stringify(list ?? []) !== JSON.stringify(store.screens);
    store.screens = list ?? [];
    if (changed) app.render();
  }).catch(() => {});
}

async function openBackup(app) {
  const text = await openFile(app, 'backup');
  if (text === null) return;
  const result = importAll(text);
  if (!result.ok) { fail(app, result.reason); return; }
  store.pendingBackup = result.data;
  app.render();
}

export function settingsView(app) {
  refreshScreens(app);
  const { settings } = store;
  const range = (name, min, max) => el('label', { class: 'row' }, t(name),
    el('input', { id: `set-${name}`, type: 'range', min, max, step: 1, value: settings[name], oninput: (e) => app.set(name, Number(e.target.value)) }));
  return [el('div', { class: 'scroll' }, el('div', { class: 'form' },
    languageSelect(app),
    el('label', { class: 'row' }, t('theme'),
      el('select', { id: 'set-theme', onchange: (e) => app.set('theme', e.target.value) },
        ['slate', 'forest', 'contrast'].map((x) => el('option', { value: x, selected: settings.theme === x }, t(x))))),
    range('opacity', 30, 100), range('size', 11, 20),
    el('label', { class: 'check' },
      el('input', { id: 'set-optional', type: 'checkbox', checked: settings.showOptional, onchange: (e) => app.set('showOptional', e.target.checked) }),
      t('showOptional')),
    el('div', { class: 'group' },
      el('label', { class: 'check' },
        el('input', { id: 'set-autohide', type: 'checkbox', checked: settings.autoHide, onchange: (e) => app.setAutoHide(e.target.checked) }),
        t('autoHide')),
      el('p', {}, t('autoHideInfo')),
      store.screens.length > 1 && el('label', { class: 'row' }, t('screen'),
        el('select', { id: 'set-screen', onchange: (e) => { if (e.target.value) invoke('move_to_screen', { name: e.target.value }).catch(() => {}); } },
          el('option', { value: '' }, t('chooseScreen')),
          store.screens.map((s, i) => el('option', { value: s.name }, `${t(s.primary ? 'mainScreen' : 'otherScreen', { n: i + 1 })} (${s.width}×${s.height})`))))),
    el('div', { class: 'group' }, trackingFields(app)),
    el('div', { class: 'group' },
      el('label', { class: 'check' },
        el('input', { id: 'set-timer', type: 'checkbox', checked: settings.timer, onchange: (e) => { app.setTimer(pause(store.timer, Date.now())); app.set('timer', e.target.checked); } }),
        t('timer')),
      el('p', {}, t('timerInfo'))),
    el('div', { class: 'group' }, el('strong', {}, t('shortcuts')), el('p', {}, t('shortcutsHint')), shortcutList(app)),
    el('div', { class: 'group' }, el('strong', {}, t('backup')), el('p', {}, t('backupInfo')),
      el('div', { class: 'choices' }, button('backup-save', t('backupSave'), () => saveFile(app, 'backup', t('backupName'), exportAll({ ...store, timer: pause(store.timer, Date.now()) }))),
        button('backup-open', t('backupOpen'), () => openBackup(app))),
      store.pendingBackup && el('div', { class: 'hint', role: 'status' }, el('p', {}, t('backupConfirm')), el('p', { class: 'choices' },
        button('backup-apply', t('backupApply'), () => app.restoreBackup(store.pendingBackup)),
        button('backup-cancel', t('cancel'), () => { store.pendingBackup = null; app.render(); }))),
      fileNotice()),
    button('reset', t('reset'), (e) => {
      if (e.target.dataset.sure) { store.missed = []; app.update('seen', []); store.view = 'guide'; app.setProgress(newState()); app.render(); return; }
      e.target.dataset.sure = '1';
      e.target.textContent = t('resetConfirm');
    }, { class: 'plain-button' }),
    t('noticeLocal') && el('p', { class: 'sub' }, t('noticeLocal')),
    el('p', { class: 'sub' }, t('notice'))))];
}
