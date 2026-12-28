import { go, enterZone, tickNext, blockedBy } from './guide.js';
import { parseItem } from './item/parser.js';
import { store, save, tauri, invoke, t, loadData, replaceAll } from './store.js';
import { pause, toAct } from './timer.js';
import { buildView } from './views/build.js';
import { filterView } from './views/filter.js';
import { el, button, icon, ICONS } from './dom.js';
import { guideView, routeView } from './views/guide.js';
import { itemView } from './views/item.js';
import { characterView } from './views/character.js';
import { resistancesView } from './views/resistances.js';
import { cardsView } from './views/cards.js';
import { missedBonuses } from './bonuses.js';
import { settingsView, stopCapture } from './views/settings.js';
import { welcomeView } from './views/welcome.js';

const panel = document.getElementById('panel');
const VIEWS = { guide: guideView, route: routeView, item: itemView, character: characterView, resistances: resistancesView, build: buildView, filter: filterView, cards: cardsView, settings: settingsView, welcome: welcomeView };
const TABS = ['guide', 'item', 'character', 'cards', 'settings'];

/** Un texte non reconnu n'est pas gardé en mémoire une fois l'écran quitté, quelle que soit la sortie. */
function forgetUnread() { if (store.item?.error) store.item = null; }

/** Ce que les écrans peuvent demander. */
const app = {
  render,
  show(view) {
    stopCapture();
    store.fileNotice = null;
    store.pendingBackup = null;
    if (view !== 'item') forgetUnread();
    store.view = view;
    render();
  },
  setProgress(next, moved = false) {
    if (next === store.progress) return;
    const before = store.progress.stage;
    store.progress = next;
    if (next.stage !== before) remindBonuses(next.stage > before);
    // Consulter une étape d'un autre acte ne change pas le chronomètre ; avancer ou changer de zone, si.
    if (store.settings.timer && (moved || next.stage === before + 1)) app.setTimer(toAct(store.timer, store.data.stages[next.stage].act, Date.now()));
    updateBlocked();
    save('progress');
    render();
  },
  update(name, value) { store[name] = value; save(name); render(); },
  set(name, value) { store.settings[name] = value; save('settings'); applyLook(); },
  /** Un rappel montré ou écarté ne revient pas. */
  markSeen(...ids) { store.seen = [...new Set([...store.seen, ...ids])]; save('seen'); render(); },
  dismissMissed() { const keys = store.missed.map((x) => x.key); store.missed = []; if (keys.length) app.markSeen(...keys); },
  openCard(id) { store.card = id; app.show('cards'); },
  setTracking, applyKeys, setAutoHide,
  setTimer(next) {
    if (next === store.timer) return;
    store.timer = next;
    saveTimer();
    watchTimer();
  },
  async restoreBackup(data) {
    await replaceAll(data);
    Object.assign(store, { missed: [], blocked: null, item: null, pendingBackup: null });
    updateBlocked();
    watchTimer();
    applyLook();
    store.fileNotice = { ok: true, id: 'backupRestored' };
    invoke('stop_tracking').catch(() => {});
    setAutoHide(store.settings.autoHide);
    await applyKeys();
  },
};

let timerWatch = null;
function watchTimer() {
  clearInterval(timerWatch);
  // Rien ne tourne si le chronomètre est arrêté ou désactivé.
  if (store.settings.timer && store.timer.running) timerWatch = setInterval(saveTimer, 5000);
}
window.addEventListener('pagehide', () => { if (store.timer.running) saveTimer(); });

/** Le temps enregistré est toujours en pause : au redémarrage, rien ne tourne tout seul. */
function saveTimer() { localStorage.setItem('timer', JSON.stringify(pause(store.timer, Date.now()))); }

let menuLang = null; // langue déjà donnée au menu de l'icône
function applyLook() {
  const { lang, theme, opacity, size } = store.settings;
  const root = document.documentElement;
  if (lang !== menuLang) invoke('set_language', { lang: menuLang = lang }).catch(() => {});
  root.lang = lang;
  root.dataset.theme = theme;
  root.style.setProperty('--alpha', opacity / 100);
  root.style.setProperty('--size', `${size}px`);
}

/** Bonus permanents laissés derrière : un seul rappel chacun, au moment d'avancer. */
function remindBonuses(forward) {
  // En avançant, le rappel affiché a eu sa chance. Un retour arrière ne le consomme pas.
  if (forward) app.dismissMissed();
  store.missed = forward ? missedBonuses(store.progress, store.data.stages, store.seen) : [];
}

/** Le rappel reste affiché tant que le joueur n'a pas coché ou n'est pas revenu dans la zone de l'étape. */
function updateBlocked() {
  const { progress, zone, data: { stages } } = store;
  const stage = stages[progress.stage];
  const blocked = blockedBy(progress, stages, zone);
  if (blocked) store.blocked = { stage: stage.id, ...blocked };
  else if (store.blocked?.stage !== stage.id || stage.zones.includes(zone)) store.blocked = null;
}

function onZone(zone) {
  store.zone = zone;
  const next = enterZone(store.progress, store.data.stages, zone);
  if (next !== store.progress) return app.setProgress(next, true);
  updateBlocked();
  render();
}

function onCheck() {
  if (store.view === 'welcome') return;
  forgetUnread();
  store.view = 'guide';
  const next = tickNext(store.progress, store.data.stages, store.zone);
  if (next === store.progress) render();
  else app.setProgress(next);
}

/** Un appui : l'objet copié s'affiche. Un second appui sur le même objet revient au guide. */
function onItem({ text, error, hidden }) {
  if (store.view === 'welcome') {
    store.notice = t('welcomeItemWorks');
    render();
    return;
  }
  if (store.view === 'item' && !error && !hidden && store.item?.item && store.item.text === text) {
    app.show('guide');
    return;
  }
  const parsed = error ? { ok: false, reason: error } : parseItem(text);
  // Le texte est gardé en mémoire le temps de l'affichage, pour « Enregistrer cet exemple ».
  store.item = parsed.ok ? { text, item: parsed.item } : { text, error: parsed.reason === 'not_item' && text ? 'unreadable' : parsed.reason };
  store.itemTab = null;
  store.notice = null;
  app.show('item');
}

function bar() {
  const tab = (name) => button(`tab-${name}`, t(name), () => app.show(name), { 'aria-pressed': String(store.view === name) });
  const tool = (name, onclick) => button(name, icon(ICONS[name]), onclick, { title: t(name), 'aria-label': t(name) });
  return el('div', { class: 'bar', 'data-tauri-drag-region': '' },
    store.view === 'welcome' ? el('strong', { 'data-tauri-drag-region': '' }, 'MasterExile') : TABS.map(tab),
    el('div', { class: 'grow', 'data-tauri-drag-region': '' }),
    store.view !== 'welcome' && tool('lock', () => invoke('set_locked', { locked: true }).catch(() => {})),
    tool('hide', () => invoke('hide').catch(() => {})));
}

/** Demande un affichage. Il attend la fin du clic en cours, pour ne pas retirer le bouton visé. */
function render() {
  drawing ??= setTimeout(() => {
    drawing = null;
    if (!pressing) draw();
    else late = true;
  });
}
let drawing = null;
let pressing = false;
let late = false;
const release = () => setTimeout(() => { pressing = false; if (late) { late = false; render(); } });
window.addEventListener('pointerdown', (e) => { pressing = Boolean(e.target.closest?.('button, input, select, label, summary')); }, true);
for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, release, true);
// Une saisie en cours n'est jamais effacée : l'affichage reprend quand le joueur quitte le champ.
let stale = false;
window.addEventListener('focusout', () => { if (stale) render(); });
const isTyping = (node) => node?.matches?.('input[type="text"], input[type="number"]');

function draw() {
  const { view, locked } = store;
  const focused = store.focusNext ?? document.activeElement?.id;
  const wanted = store.focusNext;
  store.focusNext = null;
  const scroll = panel.querySelector('.scroll')?.scrollTop ?? 0;
  const before = panel.dataset.view;
  const place = view === 'cards' && store.card ? `cards/${store.card}` : null;
  const open = new Set([...panel.querySelectorAll('details[open]')].map((d) => d.id));
  // Verrouillé, seuls le guide et l'objet se lisent sans souris.
  const shownView = locked && !['guide', 'item', 'welcome'].includes(view) ? 'guide' : view;
  const shown = place && shownView === 'cards' ? place : shownView;
  stale = before === shown && isTyping(document.activeElement);
  if (stale) return;
  panel.dataset.view = shown;
  panel.classList.toggle('locked', locked);
  panel.replaceChildren(bar(), ...VIEWS[shownView](app).flat(Infinity).filter(Boolean));
  if (before === shown) for (const d of panel.querySelectorAll('details')) if (open.has(d.id)) d.open = true;
  // Le bouton utilisé peut avoir disparu : le clavier reprend alors au titre du nouvel écran.
  const target = focused ? document.getElementById(focused) ?? panel.querySelector('h1') : null;
  if (target?.tagName === 'H1') target.tabIndex = -1;
  target?.focus({ preventScroll: !wanted });
  const area = panel.querySelector('.scroll');
  if (before === shown && area) area.scrollTop = scroll;
  else panel.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
}

async function setTracking(on) {
  store.trackingError = '';
  try {
    await (on ? invoke('start_tracking', { path: store.settings.logPath }) : invoke('stop_tracking'));
  } catch (error) {
    store.trackingError = ['not_found', 'wrong_file', 'network', 'app'].includes(error) ? error : 'other';
    if (on) invoke('stop_tracking').catch(() => {});
  }
  app.set('tracking', on && !store.trackingError);
  render();
}

function setAutoHide(on) {
  app.set('autoHide', on);
  invoke('set_auto_hide', { on }).catch(() => {});
}

/** Active les raccourcis choisis. Sans argument : ceux des réglages. */
async function applyKeys(keys = store.settings.keys) {
  const failed = Object.fromEntries(Object.keys(keys).map((k) => [k, 'failed']));
  store.keyErrors = await invoke('set_shortcuts', { keys }).catch(() => (tauri ? failed : {}));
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
    await loadData();
  } catch {
    panel.append(el('p', { class: 'note' }, t('loadError')));
    return;
  }
  if (!store.settings.welcomed) store.view = 'welcome';
  render();
  if (!tauri) return;
  const { listen } = tauri.event;
  await listen('zone', (e) => onZone(e.payload));
  await listen('step', (e) => { if (store.view === 'welcome') return; forgetUnread(); store.view = 'guide'; app.setProgress(go(store.progress, store.data.stages, store.progress.stage + e.payload)); });
  await listen('check', onCheck);
  await listen('item', (e) => onItem(e.payload));
  await listen('locked', (e) => { store.locked = e.payload; render(); });
  await applyKeys();
  setAutoHide(store.settings.autoHide);
  if (store.settings.tracking) setTracking(true);
}

start();
