// Quelle résistance corriger en premier, et où la chercher : fonctions pures, sans DOM ni stockage.
// Les valeurs sont celles que le joueur lit sur sa fiche : le malus de l'acte en cours y est déjà compté.
// Limite connue : le jeu applique le malus selon la zone, il peut donc tomber un peu avant le changement d'acte.

import { isObject } from './item/gear.js';

const ELEMENTAL = ['res_fire', 'res_cold', 'res_lightning'];
const OFF_HAND = ['shield', 'buckler', 'focus']; // les seuls objets de main secondaire où chercher une résistance

const own = (object, key) => (isObject(object) && Object.hasOwn(object, key) ? object[key] : undefined);
const list = (x) => (Array.isArray(x) ? x : []);
const number = (x, fallback) => (Number.isFinite(x) ? x : fallback);
const isAct = (act) => Number.isInteger(act) && act >= 1;

/** Malus élémentaire total dans cet acte ; après le dernier, le malus final. Acte inconnu : 0, aucun malus n'est inventé. */
export function penaltyIn(data, act) {
  const penalty = own(data, 'penalty');
  if (!isAct(act) || !isObject(penalty)) return 0;
  const last = Math.max(...Object.keys(penalty).map(Number).filter(isAct));
  return number(own(penalty, act > last ? 'after' : String(act)), 0);
}

const carries = (item, id) => list(own(item, 'lines')).some((line) => list(own(line, 'stats'))
  .some((s) => (own(s, 'id') === id || (own(s, 'id') === 'res_all' && ELEMENTAL.includes(id))) && own(s, 'value') > 0));

/** Emplacements où gagner cette résistance, dans l'ordre des données : les plus faciles d'abord. */
function slotsWithout(id, data, gear) {
  return list(own(data, 'slots')).filter((slot) => {
    const item = own(gear, slot);
    if (slot === 'off' && !OFF_HAND.includes(own(item, 'itemClass'))) return false;
    return !carries(item, id);
  });
}

/** Bilan des quatre résistances, au format de docs/CONTRAT-PHASE-2.md. Ne lève jamais d'exception. */
export function reviewResistances(input) {
  const { data, player, gear, act } = input ?? {};
  const cap = number(own(data, 'cap'), 75);
  const low = number(own(data, 'low'), 30);
  const penalty = penaltyIn(data, act);
  const nextPenalty = isAct(act) ? penaltyIn(data, act + 1) - penalty : 0;

  const review = (id) => {
    const value = number(own(own(player, 'resistances'), id.slice(4)), null);
    const slots = slotsWithout(id, data, gear);
    if (value === null) return { id, value, afterNext: null, state: 'unknown', missing: null, slots };
    const state = value < 0 ? 'negative' : value < low ? 'low' : value < cap ? 'ok' : 'capped';
    const afterNext = value + (ELEMENTAL.includes(id) ? nextPenalty : 0);
    return { id, value, afterNext, state, missing: Math.max(0, cap - value), slots };
  };

  const isKnown = (r) => r.value !== null;
  const elemental = ELEMENTAL.map(review);
  const chaos = review('res_chaos');
  // Le tri est stable : à égalité, l'ordre reste feu, froid, foudre.
  const known = elemental.filter(isKnown).sort((a, b) => a.value - b.value);
  // Le chaos passe après, sauf s'il est négatif et qu'aucune valeur élémentaire connue n'est trop basse.
  const chaosFirst = chaos.state === 'negative' && known.every((r) => r.state === 'ok' || r.state === 'capped');
  if (isKnown(chaos)) known.splice(chaosFirst ? 0 : known.length, 0, chaos);

  return {
    known: known.length > 0,
    act: isAct(act) ? act : null,
    penalty,
    nextPenalty,
    list: [...known, ...[...elemental, chaos].filter((r) => !isKnown(r))],
    first: known.find((r) => r.state !== 'capped')?.id ?? null,
  };
}
