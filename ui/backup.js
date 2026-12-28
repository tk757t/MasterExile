// Fichiers de profil et de sauvegarde : fonctions pures, sans DOM ni stockage. Un fichier est une donnée, jamais du code.
// Profil :     { app: 'masterexile', kind: 'profile', version: 1, name, weights }
// Sauvegarde : { app: 'masterexile', kind: 'backup', version: 1, data: { settings, progress, … } }
import { isObject } from './item/gear.js';
import { cleanWeights } from './profile.js';
import { restoreKeys } from './keys.js';

const APP = 'masterexile';
const VERSION = 1;
const SIZE_MAX = 1024 * 1024;   // octets
const NAME_MAX = 40;

// Jamais écrites ni lues, à aucune profondeur. L'emplacement de Client.txt contient souvent un nom d'utilisateur.
const DROPPED = new Set(['__proto__', 'constructor', 'prototype', 'logPath']);
const withoutDropped = (k, value) => (DROPPED.has(k) ? undefined : value);

const SECTIONS = {
  settings: isObject, progress: isObject, gear: isObject, profiles: isObject,
  player: isObject, seen: Array.isArray, timer: isObject, build: isObject,
};
// Un réglage ajouté à l'application doit être ajouté ici, sinon il n'est pas sauvegardé.
const SETTINGS = {
  lang: 'string', theme: 'string', opacity: 'number', size: 'number',
  showOptional: 'boolean', welcomed: 'boolean', autoHide: 'boolean', timer: 'boolean',
};

const write = (kind, content) => JSON.stringify({ app: APP, kind, version: VERSION, ...content }, withoutDropped, 2);

/** Contenu de l'enveloppe, ou la raison du refus. */
function read(text, kind) {
  const no = (reason) => ({ ok: false, reason });
  if (typeof text !== 'string') return no('not_json');
  if (text.length > SIZE_MAX || new TextEncoder().encode(text).length > SIZE_MAX) return no('too_big');
  let raw;
  // Certains éditeurs ajoutent une marque invisible au début du fichier : JSON la refuserait.
  try { raw = JSON.parse(text.replace(/^\uFEFF/, ''), withoutDropped); } catch { return no('not_json'); }
  if (!isObject(raw) || raw.app !== APP || raw.kind !== kind || !Number.isInteger(raw.version) || raw.version < 1) return no(`not_${kind}`);
  return raw.version > VERSION ? no('newer') : { ok: true, raw };
}

/** Une seule ligne, sans caractère de contrôle ni de changement de sens d'écriture, sans emoji coupé en deux. */
const cleanName = (name) => (typeof name === 'string' ? name : '')
  .replace(/[\s\p{Cc}\u200E\u200F\u202A-\u202E\u2066-\u2069]+/gu, ' ').trim()
  .slice(0, NAME_MAX).replace(/[\uD800-\uDBFF]$/, '').trim();

export function exportProfile(profile) {
  const weights = isObject(profile?.weights) ? profile.weights : {};
  return write('profile', { name: cleanName(profile?.name), weights: cleanWeights(weights, Object.keys(weights)) });
}

/** `name` peut être vide : l'appelant affiche alors son nom par défaut. */
export function importProfile(text, known) {
  const file = read(text, 'profile');
  if (!file.ok) return file;
  if (!isObject(file.raw.weights)) return { ok: false, reason: 'not_profile' };
  return { ok: true, name: cleanName(file.raw.name), weights: cleanWeights(file.raw.weights, known) };
}

/** Réglages connus seulement. Le suivi est coupé : le joueur le réactive lui-même sur l'autre ordinateur. */
function cleanSettings(raw) {
  const settings = { tracking: false };
  for (const [k, type] of Object.entries(SETTINGS)) if (typeof raw[k] === type) settings[k] = raw[k];
  if (isObject(raw.keys)) settings.keys = restoreKeys(raw.keys);
  return settings;
}

function pickSections(raw) {
  const data = {};
  for (const [k, isValid] of Object.entries(SECTIONS)) {
    if (isValid(raw?.[k])) data[k] = k === 'settings' ? cleanSettings(raw[k]) : raw[k];
  }
  return data;
}

export const exportAll = (state) => write('backup', { data: pickSections(state) });

/**
 * Ne rend que les clés connues, présentes et du bon type général. Leur contenu n'est PAS vérifié :
 * l'appelant passe chaque valeur par sa fonction de restauration (restore, restoreGear, restoreProfiles,
 * restorePlayer, restoreTimer, restoreBuild…) avant de s'en servir. Il garde aussi son propre logPath.
 */
export function importAll(text) {
  const file = read(text, 'backup');
  if (!file.ok) return file;
  if (!isObject(file.raw.data)) return { ok: false, reason: 'not_backup' };
  const data = pickSections(file.raw.data);
  // Une enveloppe vide ne restaure rien : la refuser plutôt que d'annoncer un succès.
  return Object.keys(data).length ? { ok: true, data } : { ok: false, reason: 'not_backup' };
}
