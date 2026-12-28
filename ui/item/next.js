// Prochaine étape conseillée pour un objet : une seule, avec sa raison et son risque. Fonction pure, sans DOM.
// Ni prix, ni probabilité. Dans le doute, on garde l'objet : un conseil prudent ne coûte rien, une vente ne s'annule pas.

import { slotsFor, isObject } from './gear.js';

// Tous les codes possibles : chacun doit avoir son texte dans l'interface.
export const ACTIONS = ['identify', 'keep', 'improve', 'salvage', 'sell', 'leave'];
export const REASONS = [
  'unidentified', 'unique_read_sheet', 'corrupted_locked', 'unclear_item',
  'normal_to_magic', 'magic_has_room', 'magic_maybe_room', 'magic_to_rare', 'worn_rare_has_room', 'worn_rare_full',
  'better_wear_it', 'equal_no_rush', 'level_too_low', 'attributes_too_low',
  'worn_changed', 'worse_has_sockets', 'worse_has_quality', 'worse_sell', 'worse_normal',
  'doubt_priorities', 'doubt_not_worn', 'doubt_worn_unidentified', 'doubt_worn_unique', 'doubt_other_type', 'doubt_unread',
  'doubt_other_slot', 'doubt_other',
];
export const RISKS = ['none', 'scroll_used', 'random_effect', 'maybe_full', 'costly_random', 'keep_old_item', 'irreversible', 'left_behind'];

const MAX_RARE_EFFECTS = 6;

// Motifs de doute de `judge`, le plus facile à lever par le joueur en premier.
const DOUBTS = [
  ['no_priorities', 'doubt_priorities'], ['not_worn', 'doubt_not_worn'], ['unidentified', 'doubt_worn_unidentified'],
  ['worn_unique', 'doubt_worn_unique'],
  ['weapon_type', 'doubt_other_type'], ['hands', 'doubt_other_type'], ['off_type', 'doubt_other_type'], ['reload', 'doubt_other_type'],
  ['unknown_line', 'doubt_unread'], ['worn_unknown_line', 'doubt_unread'], ['unknown_rarity', 'doubt_unread'],
];

// Effets supposés toujours seuls sur leur ligne : à côté d'eux, une autre ligne est donc un autre effet.
// Liste volontairement courte ; tout le reste (armure et vie, dégâts et précision…) peut venir d'un seul effet.
const ALONE = new Set(['res_fire', 'res_cold', 'res_lightning', 'res_chaos', 'res_all', 'str', 'dex', 'int', 'all_attributes',
  'move_speed', 'attack_speed', 'cast_speed']);

const list = (x) => (Array.isArray(x) ? x : []);
const advise = (action, reason, risk = 'none', currency = null) => ({ action, currency, reason, risk });
const keep = (reason, risk) => advise('keep', reason, risk);
const improve = (currency, reason, risk = 'random_effect') => advise('improve', reason, risk, currency);

const isReadable = (item) => ['normal', 'magic', 'rare'].includes(item.rarity) && typeof item.corrupted === 'boolean'
  && item.identified === true && Array.isArray(item.lines) && item.lines.every(isObject);

const standsAlone = (line) => list(line.stats).length === 1 && ALONE.has(line.stats[0]?.id);

function doubtOf(result) {
  const codes = list(result?.unknown).map((u) => u?.code);
  return DOUBTS.find(([code]) => codes.includes(code))?.[1] ?? 'doubt_other';
}

/** Pourquoi le joueur ne peut pas encore porter l'objet, ou null. */
function tooEarly(item, result, level) {
  const codes = list(result.warnings).map((w) => w?.code);
  const need = item.requires?.level;
  if (codes.includes('level') || (Number.isFinite(level) && Number.isFinite(need) && level < need)) return 'level_too_low';
  return codes.some((code) => ['str', 'dex', 'int'].includes(code)) ? 'attributes_too_low' : null;
}

function discard(item, result) {
  // Moins bon qu'un anneau ne dit rien de l'autre emplacement.
  if (list(result.others).some((other) => other?.verdict !== 'worse')) return keep('doubt_other_slot');
  if (list(item.properties).some((p) => p?.id === 'sockets' && list(p.values)[0] > 0)) return advise('salvage', 'worse_has_sockets', 'irreversible');
  if (Number.isFinite(item.quality) && item.quality > 0) return advise('salvage', 'worse_has_quality', 'irreversible');
  if (item.rarity === 'normal') return advise('leave', 'worse_normal', 'left_behind');
  return advise('sell', 'worse_sell', 'irreversible');
}

/** Objet au moins équivalent, ou déjà porté. Une ligne n'est pas toujours un effet : un effet hybride en fait deux. */
function build(item, result) {
  const effects = item.lines.filter((l) => l.kind === 'explicit');
  // La copie détaillée du jeu annonce chaque modificateur : le compte est alors exact.
  const exact = Number.isInteger(item.modifiers) && item.modifiers > 0;
  const count = exact ? item.modifiers : effects.length;
  if ((item.rarity === 'normal') !== (effects.length === 0)) return keep('unclear_item');
  if (item.rarity === 'normal') return improve('transmutation', 'normal_to_magic');
  if (item.rarity === 'magic') {
    if (count === 1) return improve('augmentation', 'magic_has_room');
    // Un orbe d'augmentation ne s'applique pas à un objet plein : l'essayer ne perd rien.
    if (!exact && count === 2 && !effects.some(standsAlone)) return improve('augmentation', 'magic_maybe_room', 'maybe_full');
    return improve('regal', 'magic_to_rare');
  }
  if (result.already !== true) return result.verdict === 'better' ? keep('better_wear_it', 'keep_old_item') : keep('equal_no_rush');
  return count < MAX_RARE_EFFECTS ? improve('exalted', 'worn_rare_has_room', 'costly_random') : keep('worn_rare_full');
}

/** Étape conseillée, au format de docs/CONTRAT-PHASE-2.md, ou null si l'objet ne s'équipe pas. Ne lève jamais d'exception. */
export function nextStep(input) {
  const { item, result, level } = input ?? {};
  if (!isObject(item) || !slotsFor(item).length || ['gem', 'currency'].includes(item.rarity)) return null;
  if (item.identified === false) return advise('identify', 'unidentified', 'scroll_used', 'wisdom');
  if (item.rarity === 'unique') return keep('unique_read_sheet');
  if (!isReadable(item)) return keep('unclear_item');

  const already = result?.already === true;
  if (result?.changed && !already) return keep('worn_changed');
  if (result?.verdict === 'worse' && !already) return discard(item, result);
  if (!['better', 'equal'].includes(result?.verdict)) return keep(doubtOf(result));
  if (item.corrupted || item.locked) return keep('corrupted_locked');
  const early = already ? null : tooEarly(item, result, level);
  return early ? keep(early) : build(item, result);
}
