// État partagé par les écrans. Tout reste dans le stockage local de l'application.
import { restore, newState } from './guide.js';
import { restoreGear } from './item/gear.js';
import { restoreProfiles, restorePlayer, currentProfile } from './profile.js';
import { restoreKeys, keyLabel } from './keys.js';
import { translator, french } from './i18n.js';
import { restoreBuild } from './build.js';
import { newTimer, restoreTimer } from './timer.js';

export const tauri = window.__TAURI__;
export const invoke = (cmd, args) => (tauri ? tauri.core.invoke(cmd, args) : Promise.reject('app'));

const DEFAULTS = {
  lang: navigator.language.startsWith('fr') ? 'fr' : 'en',
  theme: 'slate', opacity: 88, size: 14, showOptional: true, tracking: false, logPath: '', welcomed: false, autoHide: true, timer: false,
};

const read = (name) => { try { return JSON.parse(localStorage.getItem(name)); } catch { return null; } };
export const save = (name) => localStorage.setItem(name, JSON.stringify(store[name]));

const SAVED = ['settings', 'progress', 'gear', 'profiles', 'player', 'seen', 'timer', 'build'];

/** Applique une sauvegarde. Ce qu'elle ne contient pas reste ; chaque valeur repasse par les réparations habituelles. */
export async function replaceAll(data) {
  const { logPath } = store.settings;
  for (const name of SAVED) if (name !== 'settings' && name in data) localStorage.setItem(name, JSON.stringify(data[name]));
  // L'emplacement du journal est propre à cet ordinateur ; le suivi se réactive à la main.
  localStorage.setItem('settings', JSON.stringify({ ...(data.settings ?? store.settings), logPath, tracking: false, welcomed: true }));
  store.settings = loadSettings();
  await loadData();
}

function loadSettings() {
  const raw = read('settings') ?? {};
  const s = { ...DEFAULTS };
  for (const k of Object.keys(DEFAULTS)) if (typeof raw[k] === typeof DEFAULTS[k]) s[k] = raw[k];
  if (!['fr', 'en'].includes(s.lang)) s.lang = DEFAULTS.lang;
  if (!['slate', 'forest', 'contrast'].includes(s.theme)) s.theme = DEFAULTS.theme;
  const within = (x, min, max, other) => (x >= min && x <= max ? x : other);
  s.opacity = within(s.opacity, 30, 100, DEFAULTS.opacity);
  s.size = within(s.size, 11, 20, DEFAULTS.size);
  s.keys = restoreKeys(raw.keys);
  return s;
}

export const store = {
  settings: loadSettings(),
  data: { stages: [], stats: [], explain: {}, profiles: [], cards: [], resistances: {}, gems: {}, currencies: [] },
  progress: newState(),
  gear: {}, profiles: { current: '', custom: [] }, player: restorePlayer(null),
  view: 'guide', locked: false, trackingError: '', keyErrors: {}, screens: [],
  zone: null, blocked: null,   // dernière zone vue, et étape suivante qui attend des coches
  item: null,                  // { text, item } affiché, ou { error }
  itemTab: null, notice: null,
  seen: [],                    // rappels déjà montrés, une seule fois chacun
  missed: [],                  // bonus oubliés à rappeler sur l'étape affichée
  card: null, cardQuery: '', openCards: new Set(), // fiche ouverte, recherche en cours, catégories dépliées
  focusNext: null,             // élément à qui donner le clavier au prochain affichage
  build: null, timer: newTimer(), fileNotice: null,
  pendingBackup: null,         // sauvegarde lue, en attente de confirmation
};

export const t = (id, vars) => translator(store.settings.lang)(id, vars);
export const tr = (text) => (store.settings.lang === 'fr' ? french(text.fr) : text.en);
export const shortcut = (action) => keyLabel(store.settings.keys[action], store.settings.lang);
export const profile = () => currentProfile(store.profiles, store.data.profiles);
export const profileName = (p) => p.name || (p.label ? tr(p.label) : t('myProfile'));

/** Priorités réglables : les statistiques du jeu et les dégâts par seconde de l'arme. */
export const weightIds = () => ['dps_phys', 'dps_elemental', ...store.data.stats.map((s) => s.id)];

const COMPUTED = { dps_phys: '', dps_elemental: '', ward: '' };
export function statInfo(id) {
  if (id in COMPUTED) return { label: t(`stat_${id}`), unit: COMPUTED[id] };
  const stat = store.data.stats.find((s) => s.id === id);
  return { label: tr(stat.label), unit: stat.unit };
}
export const number = (x) => new Intl.NumberFormat(store.settings.lang, { maximumFractionDigits: 1 }).format(x);
export function amount(id, x, signed = false) {
  const { unit } = statInfo(id);
  const sign = signed ? (x > 0 ? '+' : x < 0 ? '−' : '') : x < 0 ? '−' : '';
  return `${sign}${number(Math.abs(x))}${unit && (store.settings.lang === 'fr' ? `\u00a0${unit}` : unit)}`;
}

/** Actes terminés et vérifiés, dans l'ordre. Un acte incomplet n'est pas affiché. */
export const ACTS = [1, 2, 3, 4, 5, 6];

export async function loadData() {
  const get = async (name) => (await fetch(`data/${name}.json`)).json();
  const acts = await Promise.all(ACTS.map((n) => get(`act${n}`)));
  const [stats, explain, profiles, cards, resistances, gems, currencies] = await Promise.all(
    ['stats', 'explain', 'profiles', 'cards', 'resistances', 'gems', 'currencies'].map(get));
  store.data = {
    stages: acts.flatMap((a) => a.stages.map((s) => ({ ...s, act: a.act }))),
    stats: stats.stats, explain: explain.stats, profiles: profiles.profiles, cards: cards.cards, resistances, gems, currencies: currencies.currencies,
  };
  store.progress = restore(read('progress'), store.data.stages);
  store.gear = restoreGear(read('gear'));
  store.profiles = restoreProfiles(read('profiles'), store.data.profiles, weightIds());
  store.player = restorePlayer(read('player'));
  store.build = restoreBuild(read('build'));
  store.timer = restoreTimer(read('timer'));
  const seen = read('seen');
  store.seen = Array.isArray(seen) ? seen.filter((x) => typeof x === 'string').slice(0, 500) : [];
}
