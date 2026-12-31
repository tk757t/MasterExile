// Analyse d'un objet copié depuis le jeu. Fonctions pures, sans exception ; forme du résultat : docs/CONTRAT-OBJET.md.
// Règle : aucune ligne ne disparaît. Dans le doute, une ligne reste dans `lines` avec `known: false`.
import {
  CLASSES, HELP, LABELS, RARITIES, REQUIREMENTS, STATES, SUFFIXES, UNUSABLE, matchEffect, normalize,
} from './patterns.js';

const MAX_TEXT = 32768;
const MAX_LINE = 300; // aucune ligne utile n'est plus longue ; au-delà, elle est gardée sans être analysée

const WEAPONS = new Set(['mace1', 'mace2', 'sword1', 'sword2', 'axe1', 'axe2', 'quarterstaff', 'spear', 'bow', 'crossbow',
  'wand', 'sceptre', 'staff', 'talisman', 'dagger', 'claw', 'flail']);
const ARMOURS = new Set(['gloves', 'boots', 'body', 'helmet', 'shield', 'buckler', 'focus']);
const TEXT_ONLY = new Set(['skill_gem', 'support_gem', 'spirit_gem', 'currency', 'waystone', 'gem']);
const GEAR = new Set([...WEAPONS, ...ARMOURS, 'ring', 'amulet', 'belt', 'quiver']);
const WEAPON_STATS = new Set(['add_phys', 'add_fire', 'add_cold', 'add_lightning', 'add_chaos', 'phys_inc', 'attack_speed',
  'crit_chance_add', 'crit_chance_inc']);
const ARMOUR_STATS = new Set(['armour', 'armour_inc', 'evasion', 'evasion_inc', 'energy_shield', 'energy_shield_inc', 'block']);

const WHOLE = new Set(['armour', 'evasion', 'energy_shield', 'ward']);

/** Découpe « libellé: valeur » ; null s'il n'y a pas de deux-points. */
function labelled(line) {
  const at = line.indexOf(':');
  return at < 1 ? null : { label: line.slice(0, at), value: line.slice(at + 1).trim() };
}

function readRow(raw, lang) {
  const norm = raw.length > MAX_LINE ? '' : normalize(raw, lang);
  const pair = labelled(norm);
  return { raw, norm, pair, field: pair && LABELS[lang].get(pair.label) };
}

/** Lignes non vides, groupées entre les séparateurs. */
function sectionsOf(text) {
  const sections = [[]];
  for (const raw of text.split(/\r\n|\n|\r/)) {
    const line = raw.trim();
    if (/^-{4,}$/.test(line)) sections.push([]);
    else if (line) sections.at(-1).push(raw.replace('\ufeff', ''));
  }
  return sections.filter((s) => s.length);
}

function detectLang(rows) {
  for (const raw of rows) {
    if (raw.length > MAX_LINE) continue;
    const label = labelled(normalize(raw))?.label;
    for (const lang of ['fr', 'en']) if (['CLASS', 'RARITY'].includes(LABELS[lang].get(label))) return lang;
  }
  return null;
}

/** Classe, rareté et noms. Rend le nombre de sections lues. */
function readHeader(item, sections, lang) {
  const names = [];
  const seen = new Set();
  let used = 1;
  const read = (raw) => {
    const { norm, pair, field } = readRow(raw, lang);
    if ((field === 'CLASS' || field === 'RARITY') && !seen.has(field)) {
      seen.add(field);
      if (field === 'CLASS') {
        item.classText = raw.slice(raw.indexOf(':') + 1).trim();
        item.itemClass = CLASSES[lang].get(pair.value) ?? null;
      } else {
        item.rarity = RARITIES[lang].get(pair.value) ?? null;
        if (!item.rarity) item.notes.push(raw);
      }
    } else if (UNUSABLE.test(norm)) {
      item.notes.push(raw);
      used = 2; // les noms suivent, après un séparateur
    } else names.push(raw);
  };
  sections[0].forEach(read);
  if (used === 2 && !names.length) sections[1]?.forEach(read);
  else used = 1;

  const twoNames = names.length > 1 && !['normal', 'magic', 'gem', 'currency'].includes(item.rarity);
  if (twoNames) item.name = names.shift().trim();
  item.base = names.shift()?.trim() ?? null;
  item.notes.push(...names);
  return used;
}

const withoutRemarks = (value) => value.replace(/\([^()]*\)/g, '').replace(/ {2,}/g, ' ').replace(/ (?=,)/g, '').trim();

/** Lit « niveau 51, 59 for » ou « level: 21 ». Rend false si une partie n'est pas comprise. */
function readRequirements(item, value) {
  let complete = true;
  for (const part of withoutRemarks(value).split(',')) {
    const [, before, digits, after] = part.trim().match(/^([a-z]*)[: ]*(\d{1,9}) ?([a-z]*)$/) ?? [];
    const id = REQUIREMENTS.get(before || after);
    if (!id || (before && after)) complete = false;
    else item.requires[id] = Number(digits);
  }
  return complete;
}

/** Valeurs d'une propriété connue, ou null si elles n'ont pas la forme attendue. */
function propertyValues(id, text) {
  const value = withoutRemarks(text);
  if (id === 'sockets') return /^[a-z](?:[ -][a-z])*$/.test(value) ? [value.split(/[ -]/).length] : null;
  if (id.endsWith('_damage')) {
    const parts = value.split(',').map((p) => p.trim().match(/^(\d{1,9})-(\d{1,9})$/));
    return parts.every(Boolean) ? parts.flatMap((p) => [Number(p[1]), Number(p[2])]) : null;
  }
  if (id === 'stack') return value.match(/^(\d{1,9})\/(\d{1,9})$/)?.slice(1).map(Number) ?? null;
  // « 1 234 », « 1,234 » ou « 1.234 » : ces valeurs sont entières, le signe sépare donc les milliers.
  if (WHOLE.has(id) && /^\d{1,3}(?:[ .,]\d{3})+$/.test(value)) return [Number(value.replace(/\D/g, ''))];
  const number = value.match(/^\+?(\d{1,9}(?:\.\d{1,4})?)(?:%| ?s| sec)?$/);
  return number && [Number(number[1])];
}

const otherProperty = ({ raw, pair }) => ({ id: 'other', values: (pair.value.match(/\d{1,9}(?:\.\d{1,4})?/g) ?? []).map(Number), raw });

/** Champ ou propriété au libellé connu. Rend false si la ligne n'en est pas. */
function readField(item, row) {
  const { raw, field, pair } = row;
  if (!field || field === 'CLASS' || field === 'RARITY') return false;
  if (field === 'NOTE') item.notes.push(raw);
  else if (field === 'REQUIRES') {
    if (pair.value && !readRequirements(item, pair.value)) item.notes.push(raw);
  } else if (field === 'QUALITY' || field === 'ITEM_LEVEL') {
    const key = field === 'QUALITY' ? 'quality' : 'itemLevel';
    const number = withoutRemarks(pair.value).match(/^[+]?(-?\d{1,9})%?$/);
    if (number && item[key] === null) item[key] = Number(number[1]);
    else item.properties.push(otherProperty(row));
  } else {
    const values = propertyValues(field, pair.value);
    item.properties.push(values ? { id: field, values, raw } : otherProperty(row));
  }
  return true;
}

/** Retire les suffixes connus de la fin de ligne ; `kind` est l'origine qu'ils donnent. */
function stripSuffixes(norm) {
  let text = norm.replace(/ — (?:unscalable value|valeur fixe)$/, '');
  let kind = null;
  let tagged = false;
  while (text.endsWith(')')) {
    const at = text.lastIndexOf('(');
    const id = SUFFIXES.get(text.slice(at + 1, -1).trim());
    if (at < 1 || !id) break;
    if (id !== 'other') kind = id;
    tagged = true;
    text = text.slice(0, at).trim();
  }
  return { text, kind, tagged };
}

// Palier d'un objet non identifié : « Unidentified (Tier 3) », « Non identifié (Palier 3) ».
const TIER = /(?<=^(?:unidentified|non identifie)) ?\((?:tier|palier) \d{1,3}\)$/;

// En-têtes de la copie détaillée qui annoncent un vrai modificateur : « { Prefix Modifier "…" } », « { Préfixe : « … » } ».
const AFFIX = /^\{ ?(?:[^"«—(]*\b)?(?:prefix|suffix|prefixe|suffixe)\b/;

/** Origine donnée par un en-tête de copie détaillée, sans tenir compte du nom de l'effet. */
function headerKind(norm) {
  const title = norm.split(/["«—(]/)[0];
  if (/\bimplicite?\b/.test(title)) return 'implicit';
  if (/\brun(?:e|ique)\b/.test(title)) return 'rune';
  return /\benchant|\benhancement\b|\bamelioration\b/.test(title) ? 'enchant' : 'explicit';
}

function isLocal(item, stats, option) {
  if (option === 'global') return false;
  // L'esprit d'un sceptre est une propriété de l'objet ; ailleurs, c'est un bonus à part.
  if (item.itemClass === 'sceptre' && stats.every((s) => s.id === 'spirit')) return true;
  const ids = WEAPONS.has(item.itemClass) ? WEAPON_STATS : ARMOURS.has(item.itemClass) ? ARMOUR_STATS : null;
  return Boolean(ids) && stats.every((s) => ids.has(s.id));
}

/** Nombre de lignes d'un rappel entre parenthèses commençant à `at`, 0 si ce n'en est pas un. */
function reminderLength(rows, at) {
  if (!rows[at].norm.startsWith('(')) return 0;
  if (rows[at].norm.endsWith(')')) return 1;
  for (let i = at + 1; i < rows.length; i += 1) {
    if (rows[i].norm.includes('(')) return 0;
    if (rows[i].norm.endsWith(')')) return i - at + 1;
  }
  return 0;
}

/** Lit une section. Rend ses lignes de texte : effets, notes, ou encore à classer. */
function readSection(item, rows, lang, inProperties) {
  const texts = [];
  let kind = null; // origine donnée par le dernier en-tête { … }
  let requirements = false;
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    const { raw, norm, pair, field } = row;
    if (norm.startsWith('{') && norm.endsWith('}')) {
      kind = headerKind(norm);
      if (AFFIX.test(norm)) item.modifiers = (item.modifiers ?? 0) + 1;
      continue;
    }
    const state = STATES.get(norm.replace(TIER, ''));
    if (state === 'corrupted') { item.corrupted = true; continue; }
    if (state === 'locked') item.locked = true;
    if (state === 'unidentified') { item.identified = false; continue; }
    if (state === 'note' || state === 'locked') { texts.push({ raw, note: true }); continue; }
    if (requirements && pair && REQUIREMENTS.has(withoutRemarks(pair.label)) && readRequirements(item, norm)) continue;
    requirements = field === 'REQUIRES' && !pair.value;
    if (readField(item, row)) continue;

    const reminder = reminderLength(rows, i);
    if (reminder) {
      for (const { raw: text } of rows.slice(i, i + reminder)) texts.push({ raw: text, note: true });
      i += reminder - 1;
      continue;
    }
    const suffix = stripSuffixes(norm);
    let effect = norm && matchEffect(suffix.text, lang);
    const local = Boolean(effect) && isLocal(item, effect.stats, effect.option);
    if (effect && effect.option === 'local' && !local) effect = null;
    if (!effect && !suffix.tagged && !kind && inProperties && pair?.value) item.properties.push(otherProperty(row));
    else {
      texts.push({
        raw, norm, local, kind: suffix.kind ?? kind ?? 'explicit', stats: effect ? effect.stats : null,
        effect: Boolean(effect) || suffix.tagged || kind !== null,
      });
    }
  }
  return texts;
}

/** Texte d'ambiance d'un objet unique : dernière section, sans nombre ni effet reconnu, après les effets explicites. */
function flavourSection(item, sections) {
  if (item.rarity !== 'unique') return null;
  const pending = sections.filter((s) => !s.inProperties && !s.help && s.texts.some((t) => !t.note));
  const last = pending.pop();
  const plain = last?.texts.every((t) => t.note || (!t.effect && t.norm && !/\d/.test(t.norm)));
  return plain && pending.some((s) => s.texts.some((t) => t.kind === 'explicit')) ? last : null;
}

function readBody(item, sections, lang) {
  const all = sections.map((s) => s.map((raw) => readRow(raw, lang)));
  const levelAt = all.findIndex((rows) => rows.some((r) => r.field === 'ITEM_LEVEL'));
  const read = all.map((rows, i) => {
    const inProperties = levelAt === -1 ? i === 0 : i < levelAt;
    return { inProperties, help: HELP.test(rows[0].norm), texts: readSection(item, rows, lang, inProperties) };
  });
  const flavour = flavourSection(item, read);
  const textOnly = TEXT_ONLY.has(item.itemClass) || TEXT_ONLY.has(item.rarity);
  for (const section of read) {
    // Avant le niveau d'objet, un texte libre décrit l'objet, sauf sur un équipement : là, il peut être un effet.
    const describes = section === flavour || section.help || (section.inProperties && levelAt !== -1 && !GEAR.has(item.itemClass));
    for (const { raw, note, effect, kind, local, stats } of section.texts) {
      if (note || (!stats && textOnly) || (!effect && describes)) item.notes.push(raw);
      else item.lines.push({ raw, kind, known: Boolean(stats), local, stats: stats ?? [] });
    }
  }
}

/** Rend { ok: true, item } ou { ok: false, reason: 'empty' | 'too_big' | 'not_item' }. */
export function parseItem(text) {
  if (typeof text !== 'string') return { ok: false, reason: 'empty' };
  if (text.length > MAX_TEXT) return { ok: false, reason: 'too_big' };
  if (!text.trim()) return { ok: false, reason: 'empty' };
  const sections = sectionsOf(text);
  const lang = sections.length ? detectLang(sections[0]) : null;
  if (!lang) return { ok: false, reason: 'not_item' };
  const item = {
    lang, rarity: null, itemClass: null, classText: '', name: null, base: null, identified: true, corrupted: false, locked: false,
    quality: null, itemLevel: null, requires: { level: null, str: null, dex: null, int: null },
    properties: [], lines: [], notes: [], modifiers: null,
  };
  const used = readHeader(item, sections, lang);
  if (!item.itemClass && !item.rarity) return { ok: false, reason: 'not_item' };
  readBody(item, sections.slice(used), lang);
  return { ok: true, item };
}
