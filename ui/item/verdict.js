// Compare un objet à celui que porte le joueur, selon ses priorités : fonctions pures, sans DOM.
// Pour chaque statistique : impact = écart / unité × priorité. Le signe de la somme donne le verdict.
// Dans le doute, le verdict est « unknown » et les raisons du doute sont toutes données.

import { slotsFor, isWeapon, isTwoHanded, handsFit, isObject } from './gear.js';

/**
 * Quantité de chaque statistique qui vaut « un point ». Ce sont des CHOIX DU PROJET, des ordres de
 * grandeur pour le début de partie : 30 vie = 12 % de résistance = 10 d'attribut. Ce ne sont pas
 * des faits du jeu. L'ordre est aussi celui de `details`.
 */
export const UNITS = {
  // Part des dégâts par seconde de la meilleure des deux armes : 10 % = un point.
  dps_phys: 0.1, dps_elemental: 0.1,
  life: 30, life_inc: 5, life_regen: 5, life_on_kill: 5, life_leech: 3,
  mana: 30, mana_inc: 8, mana_regen_inc: 20, mana_on_kill: 5, mana_leech: 3, spirit: 15,
  res_fire: 12, res_cold: 12, res_lightning: 12, res_chaos: 12, max_res: 1,
  armour: 60, armour_inc: 20, evasion: 60, evasion_inc: 20,
  energy_shield: 25, energy_shield_inc: 20, energy_shield_recharge: 20,
  block: 5, stun_threshold: 40, thorns: 15,
  str: 10, dex: 10, int: 10, less_requirements: 20,
  move_speed: 10, attack_speed: 8, cast_speed: 10,
  add_phys: 4, add_fire: 6, add_cold: 6, add_lightning: 6, add_chaos: 5,
  phys_inc: 15, fire_inc: 15, cold_inc: 15, lightning_inc: 15, chaos_inc: 15, elemental_attack_inc: 15, spell_inc: 20,
  crit_chance_inc: 20, crit_chance_add: 1.5, crit_damage: 15, accuracy: 80,
  level_spell: 1, level_melee: 1, level_projectile: 1, level_minion: 1,
  minion_damage: 15, minion_life: 15, rarity: 15, light_radius: 20,
};

// Équivalent : l'écart doit être petit en points ET par rapport à tout ce qu'apportent les deux objets.
const EQUAL_POINTS = 3;
const EQUAL_SHARE = 0.1;
const NEGLIGIBLE_SHARE = 0.03; // sur deux gros objets, 3 % d'écart ne se sent pas, même en points
const RESISTANCE_CAP = 75;
// CHOIX DU PROJET, pas un fait du jeu : un point de résistance gagné ou perdu sous 0 compte double.
const NEGATIVE_FACTOR = 2;

const SPLIT = {
  res_all: ['res_fire', 'res_cold', 'res_lightning'],
  all_attributes: ['str', 'dex', 'int'],
};
const ELEMENTAL = ['fire_damage', 'cold_damage', 'lightning_damage', 'elemental_damage'];
const DAMAGE = ['phys_damage', 'chaos_damage', ...ELEMENTAL];
// Propriétés comptées telles quelles, sous le nom d'une statistique.
const AS_STAT = {
  armour: 'armour', evasion: 'evasion', energy_shield: 'energy_shield', block: 'block', spirit: 'spirit',
  ward: 'ward', crit_chance: 'crit_chance_add',
};
// Une ligne locale n'est ignorée que si la propriété qui la contient déjà est bien présente.
const ALREADY_IN = {
  armour: ['armour'], armour_inc: ['armour'], evasion: ['evasion'], evasion_inc: ['evasion'],
  energy_shield: ['energy_shield'], energy_shield_inc: ['energy_shield'], block: ['block'], spirit: ['spirit'],
  add_phys: ['phys_damage'], phys_inc: ['phys_damage'],
  add_fire: ['fire_damage', 'elemental_damage'], add_cold: ['cold_damage', 'elemental_damage'],
  add_lightning: ['lightning_damage', 'elemental_damage'], add_chaos: ['chaos_damage'],
  attack_speed: ['attacks_per_second'], crit_chance_add: ['crit_chance'], crit_chance_inc: ['crit_chance'],
};

const own = (object, key) => (isObject(object) && Object.hasOwn(object, key) ? object[key] : undefined);
const text = (x) => (typeof x === 'string' ? x : '');
const isAmount = (x) => Number.isFinite(x) && Math.abs(x) < 1e7; // au-delà, ce n'est pas une valeur du jeu
// Arrondi symétrique ; « + 0 » évite le zéro négatif.
const round = (x) => (Math.sign(x) * Math.round(Math.abs(x) * 100)) / 100 + 0;

const isCounted = (id) => Object.hasOwn(UNITS, id) || Object.hasOwn(SPLIT, id);
const isUnderstood = (line) => own(line, 'known') === true && Array.isArray(line.stats) && line.stats.length > 0
  && line.stats.every((s) => isCounted(own(s, 'id')) && isAmount(own(s, 'value')));

function isReadable(property) {
  const { id, values } = property ?? {};
  const pairs = DAMAGE.includes(id);
  if (id === 'other') return false; // libellé ou valeur non compris : l'effet peut compter
  if (!pairs && id !== 'attacks_per_second' && !Object.hasOwn(AS_STAT, id)) return typeof id === 'string';
  return Array.isArray(values) && values.length > 0 && values.every(isAmount) && (!pairs || values.length % 2 === 0);
}

/** Additionne tout ce qu'apporte un objet ; `unclear` : lignes qu'on ne sait pas compter. */
function measure(item) {
  const totals = new Map();
  const unclear = [];
  const add = (id, value) => totals.set(id, (totals.get(id) ?? 0) + value);

  const properties = Array.isArray(item.properties) ? item.properties : [null];
  const readable = properties.filter(isReadable);
  for (const p of properties) if (!isReadable(p)) unclear.push(text(p?.raw));
  const present = new Set(readable.map((p) => p.id));
  const averageHit = (ids) => readable.filter((p) => ids.includes(p.id))
    .reduce((sum, p) => sum + p.values.reduce((a, b) => a + b, 0) / 2, 0);

  for (const p of readable) if (Object.hasOwn(AS_STAT, p.id)) add(AS_STAT[p.id], p.values[0]);
  // Le chaos n'est ni physique ni élémentaire : il compte comme des dégâts ajoutés, pour ne pas disparaître.
  if (present.has('chaos_damage')) add('add_chaos', averageHit(['chaos_damage']));
  const speed = readable.find((p) => p.id === 'attacks_per_second')?.values[0];
  if (speed !== undefined) {
    if (present.has('phys_damage')) add('dps_phys', averageHit(['phys_damage']) * speed);
    if (ELEMENTAL.some((id) => present.has(id))) add('dps_elemental', averageHit(ELEMENTAL) * speed);
  } else {
    // Des dégâts sans vitesse d'attaque ne se comparent pas : c'est un doute, pas un zéro.
    for (const p of readable) if (DAMAGE.includes(p.id)) unclear.push(text(p.raw));
  }

  for (const line of Array.isArray(item.lines) ? item.lines : [null]) {
    if (!isUnderstood(line)) {
      unclear.push(text(line?.raw));
      continue;
    }
    for (const { id, value } of line.stats) {
      if (line.local === true && ALREADY_IN[id]?.some((p) => present.has(p))) continue;
      for (const target of SPLIT[id] ?? [id]) add(target, value);
    }
  }
  const reload = readable.find((p) => p.id === 'reload_time')?.values[0];
  return { totals, unclear, reload };
}

/** Points gagnés ou perdus sous une limite, en partant de la résistance du joueur. */
const deltaBelow = (limit, have, delta) => Math.min(limit, have + delta) - Math.min(limit, have);

/**
 * Écart utile d'une résistance : ce qui dépasse 75 % ne vaut rien. Sans valeur donnée, écart brut.
 * `counted` ajoute le poids des points sous 0, à la perte comme au gain : inverser un échange inverse son impact.
 */
function resistanceDelta(id, delta, player) {
  const have = id.startsWith('res_') ? own(own(player, 'resistances'), id.slice(4)) : undefined;
  if (!Number.isFinite(have)) return { useful: delta, counted: delta };
  const useful = deltaBelow(RESISTANCE_CAP, have, delta);
  return { useful, counted: useful + (NEGATIVE_FACTOR - 1) * deltaBelow(0, have, delta) };
}

/** Une résistance maximale ne sert que si la résistance touche déjà sa limite. L'élément n'étant pas connu, il faut les trois. */
const atCap = (player) => ['fire', 'cold', 'lightning'].every((k) => own(own(player, 'resistances'), k) >= RESISTANCE_CAP);

function weightOf(profile, id) {
  const weight = own(own(profile, 'weights'), id);
  return Number.isFinite(weight) ? Math.min(Math.max(weight, 0), 5) : 0;
}

function compare(before, after, profile, player) {
  const get = (totals, id) => totals.get(id) ?? 0;
  const dps = (totals) => get(totals, 'dps_phys') + get(totals, 'dps_elemental');
  // Les dégâts se jugent en proportion : +10 change tout à 15, presque rien à 300.
  const bestDps = Math.max(dps(before), dps(after)) || 1;
  const details = [];
  let score = 0;
  let importance = 0;
  for (const id of [...Object.keys(UNITS), 'ward']) {
    if (!before.has(id) && !after.has(id)) continue;
    const [b, a] = [get(before, id), get(after, id)];
    const weight = weightOf(profile, id);
    // `ward` n'a pas d'unité : affiché, jamais compté.
    const unit = (UNITS[id] ?? Infinity) * (id.startsWith('dps_') ? bestDps : 1);
    const idle = id === 'max_res' && !atCap(player);
    const { useful, counted } = resistanceDelta(id, a - b, player);
    const impact = idle ? 0 : (counted / unit) * weight;
    score += impact;
    importance += ((Math.abs(a) + Math.abs(b)) / unit) * weight;
    details.push({
      id, before: round(b), after: round(a), delta: round(a - b), weight, impact: round(impact),
      ...(idle ? { idle: true } : round(useful) !== round(a - b) && { capped: true }),
    });
  }
  return { details, score, importance };
}

function verdictOf({ score, importance }) {
  const size = Math.abs(score);
  if ((size <= EQUAL_POINTS && size <= EQUAL_SHARE * importance) || size <= NEGLIGIBLE_SHARE * importance) return 'equal';
  return score > 0 ? 'better' : score < 0 ? 'worse' : 'equal';
}

function warningsFor(item, player) {
  return ['level', 'str', 'dex', 'int'].flatMap((code) => {
    const need = own(own(item, 'requires'), code);
    const have = own(player, code);
    return Number.isFinite(need) && Number.isFinite(have) && have < need ? [{ code, need, have }] : [];
  });
}

const squash = (raw) => raw.trim().replace(/\s+/g, ' ');

/** Une ligne non comprise présente à l'identique sur les deux objets ne change rien à la comparaison. */
function withoutShared(mine, theirs) {
  const rest = theirs.map(squash);
  return mine.filter((raw) => {
    const at = raw ? rest.indexOf(squash(raw)) : -1;
    if (at >= 0) rest.splice(at, 1);
    return at < 0;
  });
}

function unique(list) {
  const seen = new Set();
  return list.filter((x) => {
    const key = JSON.stringify(x);
    return !seen.has(key) && seen.add(key);
  });
}

// Un écart de dégâts par seconde se compte en proportion de l'arme la plus forte.
const sizeOf = (d) => Math.abs(d.delta) / (UNITS[d.id] * (d.id.startsWith('dps_') ? Math.max(d.before, d.after) : 1));

/** Compare avec un seul emplacement. `score` sert à choisir entre deux anneaux et ne sort pas d'ici. */
function judgeSlot(slot, { item, gear, profile, player }) {
  const wornAt = (s) => (slotsFor(own(gear, s)).includes(s) ? gear[s] : undefined);
  const worn = wornAt(slot);
  const unknown = [];

  // Une main contre deux, ou un objet que l'autre main ne permet pas : on ignore ce qui la remplirait.
  const other = slot === 'main' ? wornAt('off') : slot === 'off' ? wornAt('main') : undefined;
  const handsChange = (slot === 'main' && worn && isTwoHanded(item) !== isTwoHanded(worn))
    || !(slot === 'main' ? handsFit(item, other) : handsFit(other, item));
  if (!worn && !(slot === 'off' && handsChange)) unknown.push({ code: 'not_worn', slot });

  const isUnidentified = (x) => x?.identified === false;
  if (isUnidentified(item) || isUnidentified(worn)) unknown.push({ code: 'unidentified' });
  // Rareté illisible : l'objet pourrait être un unique à effet spécial.
  if (item.rarity === null || (worn && worn.rarity == null)) unknown.push({ code: 'unknown_rarity' });
  if (item.rarity === 'unique') unknown.push({ code: 'unique' });
  if (worn?.rarity === 'unique') unknown.push({ code: 'worn_unique' });

  const after = measure(item);
  const before = worn && measure(worn);
  for (const raw of withoutShared(after.unclear, before?.unclear ?? [])) unknown.push({ code: 'unknown_line', raw });
  for (const raw of withoutShared(before?.unclear ?? [], after.unclear)) unknown.push({ code: 'worn_unknown_line', raw });

  if (worn && worn.itemClass !== item.itemClass && (isWeapon(worn) || isWeapon(item))) unknown.push({ code: 'weapon_type' });
  // Un carquois ne sert qu'avec un arc : face à un bouclier, l'arme change aussi.
  else if (worn && !handsChange && slot === 'off' && (worn.itemClass === 'quiver') !== (item.itemClass === 'quiver')) unknown.push({ code: 'off_type' });
  // Le rechargement change les dégâts réels d'une arbalète, et on ne sait pas de combien.
  if (worn && before.reload !== after.reload) unknown.push({ code: 'reload' });
  if (handsChange) unknown.push({ code: 'hands' });
  if (!Object.keys(UNITS).some((id) => weightOf(profile, id) > 0)) unknown.push({ code: 'no_priorities' });

  const result = before ? compare(before.totals, after.totals, profile, player) : { details: [], score: 0, importance: 0 };
  const verdict = unknown.length ? 'unknown' : verdictOf(result);
  const reasons = verdict === 'unknown' ? [] : result.details
    .filter((d) => d.impact !== 0)
    .sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact))
    .slice(0, 3)
    .map(({ id, delta, impact }) => ({ id, delta, impact }));
  // Différences réelles que les priorités du joueur ne comptent pas : à dire plutôt qu'à taire.
  const ignored = verdict === 'unknown' ? [] : result.details
    .filter((d) => d.delta !== 0 && (!d.weight || d.idle) && UNITS[d.id])
    .sort((a, b) => sizeOf(b) - sizeOf(a)).slice(0, 3)
    .map(({ id, delta }) => ({ id, delta }));
  return {
    worn: Boolean(worn),
    score: result.score,
    judged: { verdict, slot, reasons, ignored, unknown: unique(unknown), warnings: warningsFor(item, player), details: result.details },
  };
}

/** Sans doute le même objet, modifié depuis son enregistrement. Un objet magique n'a pas de nom propre. */
function isChanged(worn, item) {
  if (!isObject(worn) || worn.itemClass !== item.itemClass) return false;
  if (worn.name && item.name) return worn.name === item.name && worn.base === item.base;
  return Number.isFinite(item.itemLevel) && worn.itemLevel === item.itemLevel;
}

/** Verdict complet, au format de docs/CONTRAT-OBJET.md. Ne lève jamais d'exception. */
export function judge(input) {
  const { item, gear, profile, player } = input ?? {};
  const slots = slotsFor(item);
  if (!slots.length) {
    const code = isObject(item) && !item.itemClass && !['gem', 'currency'].includes(item.rarity) ? 'unknown_class' : 'not_equipment';
    return { verdict: 'unknown', slot: null, reasons: [], ignored: [], unknown: [{ code }], warnings: warningsFor(item, player), details: [], others: [] };
  }
  const same = slots.find((s) => own(gear, s) && JSON.stringify(gear[s]) === JSON.stringify(item));
  if (same) {
    const { details } = judgeSlot(same, { item, gear, profile, player }).judged;
    return { verdict: 'equal', already: true, slot: same, reasons: [], ignored: [], unknown: [], warnings: warningsFor(item, player), details, others: [] };
  }
  const changed = slots.find((s) => isChanged(own(gear, s), item));
  const mark = changed ? { changed } : {};
  const context = { item, gear, profile, player };
  if (item.itemClass !== 'ring') {
    // Arme à une main : la main principale, sauf si seule la main secondaire porte le même type.
    const slot = slots.find((s) => own(gear, s)?.itemClass === item.itemClass) ?? slots[0];
    // Deux armes portées : l'autre main est jugée aussi, si elle est du même type.
    const others = slots.filter((s) => s !== slot && own(gear, s)?.itemClass === item.itemClass).map((s) => judgeSlot(s, context).judged);
    return { ...judgeSlot(slot, context).judged, others, ...mark };
  }
  // Anneaux : d'abord un verdict connu, puis un emplacement enregistré, puis le plus grand gain.
  const known = (r) => Number(r.judged.verdict !== 'unknown');
  const [best, second] = slots.map((slot) => judgeSlot(slot, context))
    .sort((a, b) => known(b) - known(a) || Number(b.worn) - Number(a.worn) || known(a) * (b.score - a.score));
  return { ...best.judged, others: [second.judged], ...mark };
}
