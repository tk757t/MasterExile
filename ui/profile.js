// Priorités et personnage du joueur : fonctions pures. Un profil est une donnée, jamais du code.
// { current: id, custom: [ { id, name, weights } ] }

const isObject = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const NAME_MAX = 40;
const CUSTOM_MAX = 20;

/** Ne garde que des priorités connues, entières, de 0 à 5. */
export function cleanWeights(raw, known) {
  const weights = {};
  if (isObject(raw)) {
    for (const id of known) if (Number.isInteger(raw[id]) && raw[id] > 0 && raw[id] <= 5) weights[id] = raw[id];
  }
  return weights;
}

export function restoreProfiles(raw, builtin, known) {
  const custom = (Array.isArray(raw?.custom) ? raw.custom : []).slice(0, CUSTOM_MAX)
    .filter((p) => isObject(p) && /^c\d{1,9}$/.test(p.id) && typeof p.name === 'string')
    .filter((p, i, list) => list.findIndex((q) => q.id === p.id) === i)
    .map((p) => ({ id: p.id, name: p.name.trim().slice(0, NAME_MAX), weights: cleanWeights(p.weights, known) }));
  const ids = [...builtin, ...custom].map((p) => p.id);
  return { current: ids.includes(raw?.current) ? raw.current : builtin[0].id, custom };
}

export const allProfiles = (profiles, builtin) => [...builtin, ...profiles.custom];
export const currentProfile = (profiles, builtin) => allProfiles(profiles, builtin).find((p) => p.id === profiles.current);

/** Premier numéro libre : il reste court, même après l'import d'un numéro très grand. */
function freeId(custom) {
  const used = new Set(custom.map((p) => p.id));
  let n = 1;
  while (used.has(`c${n}`)) n += 1;
  return `c${n}`;
}

/** Ajoute un profil et le choisit. Au-delà de la limite, rien ne change. */
export function addProfile(profiles, name, weights) {
  if (profiles.custom.length >= CUSTOM_MAX) return profiles;
  const id = freeId(profiles.custom);
  return { current: id, custom: [...profiles.custom, { id, name: name.trim().slice(0, NAME_MAX), weights }] };
}

/** Change une priorité. Un profil fourni n'est jamais modifié : le joueur reçoit sa propre copie. */
export function setWeight(profiles, builtin, id, weight, copyName) {
  const profile = currentProfile(profiles, builtin);
  const weights = { ...profile.weights, [id]: weight };
  if (!weight) delete weights[id];
  if (builtin.includes(profile)) return addProfile(profiles, copyName, weights);
  return { ...profiles, custom: profiles.custom.map((p) => (p === profile ? { ...p, weights } : p)) };
}

export function rename(profiles, name) {
  const clean = name.trim().slice(0, NAME_MAX);
  if (!clean) return profiles;
  return { ...profiles, custom: profiles.custom.map((p) => (p.id === profiles.current ? { ...p, name: clean } : p)) };
}

export const removeProfile = (profiles, builtin) => ({
  current: builtin[0].id, custom: profiles.custom.filter((p) => p.id !== profiles.current),
});

const RANGES = { level: [1, 100], str: [0, 9999], dex: [0, 9999], int: [0, 9999] };
const RESISTANCES = ['fire', 'cold', 'lightning', 'chaos'];

const inRange = (x, [min, max]) => (Number.isInteger(x) && x >= min && x <= max ? x : null);

/** Fiche du joueur : tout est facultatif, une valeur absente ou abîmée vaut null. */
export function restorePlayer(raw) {
  const player = Object.fromEntries(Object.entries(RANGES).map(([k, r]) => [k, inRange(raw?.[k], r)]));
  player.resistances = Object.fromEntries(RESISTANCES.map((k) => [k, inRange(raw?.resistances?.[k], [-200, 300])]));
  return player;
}
