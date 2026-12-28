// État partagé par les écrans. Tout reste dans le stockage local de l'application.
import { restore, newState } from './guide.js';
import { restoreGear } from './item/gear.js';
import { restoreProfiles, restorePlayer, currentProfile } from './profile.js';
import { restoreKeys, keyLabel } from './keys.js';
import { translator } from './i18n.js';

export const tauri = window.__TAURI__;
export const invoke = (cmd, args) => (tauri ? tauri.core.invoke(cmd, args) : Promise.reject('app'));

const DEFAULTS = {
  lang: navigator.language.startsWith('fr') ? 'fr' : 'en',
  theme: 'slate', opacity: 88, size: 14, showOptional: true, tracking: false, logPath: '', welcomed: false,
};

const read = (name) => { try { return JSON.parse(localStorage.getItem(name)); } catch { return null; } };
export const save = (name) => localStorage.setItem(name, JSON.stringify(store[name]));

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
  data: { stages: [], stats: [], explain: {}, profiles: [] },
  progress: newState(),
  gear: {}, profiles: { current: '', custom: [] }, player: restorePlayer(null),
  view: 'guide', locked: false, trackingError: '', keyErrors: {},
  zone: null, blocked: null,   // dernière zone vue, et étape suivante qui attend des coches
  item: null,                  // { text, item } affiché, ou { error }
  itemTab: null, notice: null,
};

export const t = (id, vars) => translator(store.settings.lang)(id, vars);
export const tr = (text) => text[store.settings.lang];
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

export async function loadData() {
  const get = async (name) => (await fetch(`data/${name}.json`)).json();
  const [act, stats, explain, profiles] = await Promise.all(['act1', 'stats', 'explain', 'profiles'].map(get));
  store.data = { stages: act.stages, stats: stats.stats, explain: explain.stats, profiles: profiles.profiles };
  store.progress = restore(read('progress'), store.data.stages);
  store.gear = restoreGear(read('gear'));
  store.profiles = restoreProfiles(read('profiles'), store.data.profiles, weightIds());
  store.player = restorePlayer(read('player'));
}
