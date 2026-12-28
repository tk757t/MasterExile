// Équipement porté, enregistré par le joueur : fonctions pures, sans DOM ni stockage.
// gear : { helmet: objet, ring1: objet, … } ; seuls les emplacements enregistrés existent.

export const isObject = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

const ARMOUR = ['helmet', 'body', 'gloves', 'boots', 'belt', 'amulet'];
const ONE_HAND = ['mace1', 'sword1', 'axe1', 'dagger', 'claw', 'flail', 'spear', 'wand', 'sceptre'];
const TWO_HANDS = ['mace2', 'sword2', 'axe2', 'quarterstaff', 'bow', 'crossbow', 'staff', 'talisman'];
const OFF_HAND = ['shield', 'buckler', 'focus', 'quiver'];

// Toute arme à une main peut être enregistrée dans les deux mains. C'est volontairement plus large que
// le jeu : le joueur enregistre ce qu'il porte vraiment, l'overlay n'a pas à le lui refuser.
const SLOTS_BY_CLASS = new Map([
  ...ARMOUR.map((c) => [c, [c]]),
  ['ring', ['ring1', 'ring2']],
  ...ONE_HAND.map((c) => [c, ['main', 'off']]),
  ...TWO_HANDS.map((c) => [c, ['main']]),
  ...OFF_HAND.map((c) => [c, ['off']]),
]);
const SLOTS = [...ARMOUR, 'ring1', 'ring2', 'main', 'off'];

export const isWeapon = (item) => ONE_HAND.includes(item?.itemClass) || isTwoHanded(item);
export const isTwoHanded = (item) => TWO_HANDS.includes(item?.itemClass);

/** Emplacements possibles ; [] pour ce qui ne se compare pas (charmes, flacons, joyaux, gemmes…). */
export const slotsFor = (item) => [...(SLOTS_BY_CLASS.get(item?.itemClass) ?? [])];

/** Ces deux objets peuvent-ils être tenus ensemble ? L'arc va avec le carquois, et rien d'autre. */
export function handsFit(main, off) {
  if (!main || !off) return true;
  if (off.itemClass === 'quiver') return main.itemClass === 'bow';
  return !isTwoHanded(main);
}

// Un objet incomplet est écarté en entier : en garder une partie fausserait la comparaison.
const isUsable = (item) => isObject(item) && typeof item.identified === 'boolean'
  && Array.isArray(item.lines) && item.lines.every((l) => isObject(l) && typeof l.raw === 'string' && Array.isArray(l.stats))
  && Array.isArray(item.properties) && item.properties.every((p) => isObject(p) && typeof p.id === 'string' && Array.isArray(p.values));

const fitsSlot = (slot, item) => isUsable(item) && slotsFor(item).includes(slot);

/** Rend utilisable un équipement relu du disque, même abîmé ou d'une autre version. */
export function restoreGear(raw) {
  const gear = {};
  if (!isObject(raw)) return gear;
  for (const slot of SLOTS) if (Object.hasOwn(raw, slot) && fitsSlot(slot, raw[slot])) gear[slot] = raw[slot];
  if (!handsFit(gear.main, gear.off)) delete gear.off;
  return gear;
}

/** Enregistre un objet porté. Si les deux mains ne vont plus ensemble, l'ancien objet de l'autre main est retiré. */
export function wear(gear, slot, item) {
  const next = restoreGear(gear);
  if (!fitsSlot(slot, item)) return next;
  next[slot] = item;
  if (!handsFit(next.main, next.off)) delete next[slot === 'main' ? 'off' : 'main'];
  return next;
}
