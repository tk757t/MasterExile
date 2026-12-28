// Fichier .build de GGG : lecture prudente et conseils de l'auteur. Fonctions pures ; un build est une donnée, jamais du code.
// Format « Version: 1 (Experimental) », lu le 28 décembre 2026 : https://www.pathofexile.com/developer/docs/game
// Le champ `link` est ignoré : il n'est ni gardé, ni affiché, ni ouvert.

import { normalize } from './item/patterns.js';

const BYTES_MAX = 1048576;
const LIST_MAX = 100; // aptitudes et emplacements gardés
const COUNT_MAX = BYTES_MAX;
const LEVEL_MAX = 100;
const MAX = { name: 100, author: 60, ascendancy: 60, description: 4000, id: 200, unique: 100, text: 1000 };

// Offhand1 est supposé, par symétrie avec Weapon1. Weapon2 et Offhand2 désignent peut-être le second jeu
// d'armes : ils restent inconnus plutôt que rangés au mauvais endroit.
const SLOT_BY_INVENTORY = new Map(Object.entries({
  Helm1: 'helmet', BodyArmour1: 'body', Gloves1: 'gloves', Boots1: 'boots', Belt1: 'belt', Amulet1: 'amulet',
  Ring1: 'ring1', Ring2: 'ring2', Weapon1: 'main', Offhand1: 'off',
}));
const SLOTS = new Set(SLOT_BY_INVENTORY.values());

const isObject = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const listOf = (x) => (Array.isArray(x) ? x : []);

// --- Textes ---

/** Coupe entre deux mots si possible, jamais au milieu d'un caractère. */
function cut(text, max) {
  if (text.length <= max) return text;
  let short = text.slice(0, max - 1);
  const space = Math.max(short.lastIndexOf(' '), short.lastIndexOf('\n'));
  if (!/\s/.test(text[max - 1]) && space > max / 2) short = short.slice(0, space);
  return `${short.replace(/[\ud800-\udbff]$/, '').trimEnd()}…`;
}

/** Retire les caractères invisibles ou de contrôle et les espaces en trop. Appliquée deux fois, ne change plus rien. */
function tidy(text, max) {
  const clean = text.replace(/\r\n?/g, '\n').replace(/[\t\v\f]/g, ' ')
    .replace(/(?!\n)[\p{Cc}\p{Cs}\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/gu, '')
    .replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return cut(clean, max);
}

// <m>{ Texte }, <rgb(255, 0, 0)>{…}, <red{…} (chevron oublié), <rgb(255 (fin coupée)
const TAG = /<[a-z][\w-]{0,30}(?:\([^()<>{}]{0,60}\))?(?:>(?:\s{0,8}\{)?|\s{0,8}\{)|<[a-z][\w-]{0,30}\([^()<>{}]{0,60}$/iy;

/** Garde le texte et retire les balises, imbriquées ou mal fermées. Une seule passe, sans récursion. */
function stripMarkup(text) {
  const open = []; // pour chaque accolade ouverte : vient-elle d'une balise ?
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '<') {
      TAG.lastIndex = i;
      const tag = TAG.exec(text)?.[0];
      if (tag) {
        if (tag.endsWith('{')) open.push(true);
        i += tag.length - 1;
        continue;
      }
    } else if (c === '{') open.push(false);
    else if (c === '}' && open.pop() !== false) continue;
    out += c;
  }
  return out.replace(/[^\S\n]{1,8}(?=[.,)](?:\s|$))/g, '');
}

const written = (x, max) => (typeof x === 'string' ? tidy(stripMarkup(x), max) : '');
const stored = (x, max) => (typeof x === 'string' ? tidy(x, max) : '');

/** « Metadata/Items/Gems/SkillGemIceNova » -> « Ice Nova ». Tiré de l'identifiant : ce n'est pas un nom officiel. */
function nameFromId(id) {
  const last = id.split('/').filter(Boolean).pop() ?? id;
  return cut((last.replace(/^(?:Skill|Support|Spirit)Gem(?=.)/, '').replace(/_/g, ' ')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2').trim()) || id, MAX.name);
}

// --- Lecture ---

/** [min, max]. Un entier seul est compris « à partir de ce niveau » : interprétation NON CONFIRMÉE par la documentation. */
function levelsFrom(raw) {
  const list = Array.isArray(raw) ? raw : [raw];
  if (list.length < 1 || list.length > 2 || !list.every(Number.isInteger)) return null;
  const [a, b = LEVEL_MAX] = list.map((n) => Math.min(LEVEL_MAX, Math.max(0, n)));
  return [Math.min(a, b), Math.max(a, b)];
}

/** Une entrée peut être un identifiant seul ou un objet. */
const entry = (x) => (typeof x === 'string' ? { id: x } : isObject(x) && typeof x.id === 'string' ? x : null);
const countEntries = (list) => listOf(list).reduce((n, x) => n + (entry(x)?.id ? 1 : 0), 0);

/** Transforme les éléments valides, jusqu'à la limite. */
function collect(list, make) {
  const kept = [];
  for (const x of listOf(list)) {
    if (kept.length >= LIST_MAX) break;
    const made = make(x);
    if (made) kept.push(made);
  }
  return kept;
}

function readSkill(raw) {
  const skill = entry(raw);
  const id = skill && stored(skill.id, MAX.id);
  if (!id) return null;
  return {
    id, name: nameFromId(id), levels: levelsFrom(skill.level_interval),
    text: written(skill.additional_text, MAX.text), supports: countEntries(skill.support_skills),
  };
}

function readSlot(raw) {
  if (!isObject(raw)) return null;
  const slot = SLOT_BY_INVENTORY.get(raw.inventory_id) ?? null;
  const unique = written(raw.unique_name, MAX.unique) || null;
  const text = written(raw.additional_text, MAX.text);
  return slot || unique || text ? { slot, unique, text, levels: levelsFrom(raw.level_interval) } : null;
}

export function parseBuild(text) {
  const no = (reason) => ({ ok: false, reason });
  if (typeof text !== 'string') return no('empty');
  if (text.length > BYTES_MAX || new TextEncoder().encode(text).length > BYTES_MAX) return no('too_big');
  if (!text.trim()) return no('empty'); // trim() retire aussi la marque d'ordre des octets
  let raw;
  try { raw = JSON.parse(text.replace(/^\ufeff/, '')); } catch { return no('not_json'); }
  if (!isObject(raw) || typeof raw.name !== 'string'
    || ![raw.passives, raw.skills, raw.inventory_slots].some(Array.isArray)) return no('not_build');
  return { ok: true, build: {
    name: written(raw.name, MAX.name),
    author: written(raw.author, MAX.author) || null,
    description: written(raw.description, MAX.description),
    ascendancy: written(raw.ascendancy, MAX.ascendancy) || null,
    passives: countEntries(raw.passives),
    skills: collect(raw.skills, readSkill),
    slots: collect(raw.inventory_slots, readSlot),
  } };
}

const count = (x) => (Number.isInteger(x) && x >= 0 && x <= COUNT_MAX ? x : 0);
const storedLevels = (x) => (Array.isArray(x) && x.length === 2 && x[0] <= x[1] ? levelsFrom(x) : null);

/** Build relu du stockage, ou null. Les balises ont déjà été retirées à la lecture du fichier. */
export function restoreBuild(raw) {
  if (!isObject(raw) || typeof raw.name !== 'string' || !Array.isArray(raw.skills) || !Array.isArray(raw.slots)) return null;
  return {
    name: stored(raw.name, MAX.name),
    author: stored(raw.author, MAX.author) || null,
    description: stored(raw.description, MAX.description),
    ascendancy: stored(raw.ascendancy, MAX.ascendancy) || null,
    passives: count(raw.passives),
    skills: collect(raw.skills, (s) => {
      const id = isObject(s) && stored(s.id, MAX.id);
      return id ? { id, name: nameFromId(id), levels: storedLevels(s.levels), text: stored(s.text, MAX.text), supports: count(s.supports) } : null;
    }),
    slots: collect(raw.slots, (s) => {
      if (!isObject(s)) return null;
      const slot = SLOTS.has(s.slot) ? s.slot : null;
      const unique = stored(s.unique, MAX.unique) || null;
      const text = stored(s.text, MAX.text);
      return slot || unique || text ? { slot, unique, text, levels: storedLevels(s.levels) } : null;
    }),
  };
}

// --- Statistiques citées ---
//
// Dans le doute, une statistique n'est pas citée : une phrase qui contient une négation, ou qui parle des ennemis,
// ne cite rien du tout. Les comparaisons se font sur des mots entiers, sans accents ni majuscules.

const words = (text) => new Set(text.split(' '));

const SYNONYMS = {
  life: ['life', 'max life', 'vie', 'vie max', 'points de vie', 'pv'],
  life_inc: ['increased life', 'increased maximum life'],
  life_regen: ['life regen', 'life regeneration rate', 'regen de vie', 'regen vie'],
  life_on_kill: ['life on kill'],
  life_leech: ['vol de vie'],
  mana: ['mana', 'max mana', 'mana max'],
  mana_inc: ['increased mana', 'increased maximum mana'],
  mana_regen_inc: ['mana regen', 'mana regeneration rate', 'increased mana regeneration rate', 'regen de mana', 'regen mana'],
  mana_on_kill: ['mana on kill'],
  mana_leech: ['vol de mana'],
  res_all: ['all res', 'all resist', 'all resists', 'all resistance', 'all resistances', 'all ele res', 'all elemental res', 'all elemental resistance',
    'elemental res', 'elemental resist', 'elemental resists', 'elemental resistance', 'elemental resistances', 'ele res',
    'toutes les res', 'toutes les resistances', 'toutes resistances', 'resistances elementaires'],
  max_res: ['maximum resistances', 'resistances maximales'],
  armour: ['armor', 'armure'],
  armour_inc: ['increased armour', 'increased armor'],
  evasion: ['evasion'],
  evasion_inc: ['increased evasion', 'increased evasion rating'],
  energy_shield: ['maximum energy shield', 'max energy shield'],
  energy_shield_inc: ['increased energy shield', 'increased maximum energy shield'],
  energy_shield_recharge: ['energy shield recharge rate', 'faster start of energy shield recharge'],
  block: ['chance to block', 'chance de bloquer', 'chance de blocage', 'chances de blocage'],
  str: ['str'],
  dex: ['dex'],
  int: ['int'],
  all_attributes: ['tous attributs'],
  move_speed: ['movespeed'],
  crit_chance_inc: ['crit', 'crit chance', 'critical chance', 'critical hit chance', 'critical strike chance', 'increased critical hit chance',
    'chance de critique', 'chances de critique', 'chance de coup critique', 'chances de coup critique', 'chance de touche critique', 'chances de touche critique'],
  crit_chance_add: ['crit', 'crit chance', 'critical chance', 'critical strike chance',
    'chance de critique', 'chances de critique', 'chance de coup critique', 'chances de coup critique', 'chance de touche critique'],
  crit_damage: ['crit damage', 'critical damage', 'crit multi', 'crit multiplier', 'critical multiplier', 'degats critiques', 'degats de critique', 'multiplicateur critique'],
  accuracy: ['accuracy'],
  level_spell: ['level of all spell skills', 'spell skill levels', 'spell levels'],
  level_melee: ['level of all melee skills', 'melee skill levels'],
  level_projectile: ['level of all projectile skills', 'projectile skill levels'],
  level_minion: ['level of all minion skills', 'minion skill levels', 'minion levels'],
  minion_damage: ['minions damage'],
  minion_life: ['minions life'],
  rarity: ['item rarity', 'rarity of items', 'rarete des objets', 'magic find'],
  ...Object.fromEntries([['phys', 'physical'], ['fire', 'fire'], ['cold', 'cold'], ['lightning', 'lightning'], ['chaos', 'chaos']].flatMap(([id, en]) => [
    [`${id}_inc`, [`increased ${en} damage`]], [`add_${id}`, [`flat ${en} damage`, `adds ${en} damage`]],
  ])),
};

// Expressions qui contiennent un mot du vocabulaire sans parler de la statistique, ou un faux mot de négation.
const NEUTRAL = ['en vie', 'a vie', 'cout en vie', 'cout en mana', 'cout de mana', 'flacon de vie', 'flacons de vie', 'flacon de mana', 'flacons de mana',
  'qualite de vie', 'duree de vie', 'quality of life', 'flask of life', 'life on hit', 'mana on hit', 'vie par coup', 'mana par coup',
  'max res', 'max resist', 'max resists', 'etat esprit', 'a esprit', 'body armour', 'body armor',
  'piece armure', 'pieces armure', 'en force', 'a force', 'par force', 'at least', 'au moins', 'du moins'];

const NEGATIONS = words('no not non without never avoid avoiding ignore ignores ignoring skip skipping nor neither instead rather except unlike cannot forget drop stop '
  + 'lack lacks lacking lose loses losing less lower reduced reduce sacrifice sacrifices too hardly rarely barely regain regains convert converts converted spend spends inoculation worst waste wasted useless unnecessary unneeded unimportant dont doesnt wont cant isnt zero 0 '
  + 'trop passer passez pire gaspillage convertit convertir sans pas ne ni jamais aucun aucune eviter evite evitez ignorer ignorez inutile inutiles perdre perd perdez oublier oublie oubliez moins lieu plutot sauf hors reduit reduite reduire');
const ENEMIES = words('enemy enemies monster monsters ennemi ennemis ennemie ennemies monstre monstres penetrate penetrates penetrating penetration penetre penetrer '
  + 'bypass bypasses bypassing exposure break breaks breaking broken brise briser shred');
const isRefusal = (w) => NEGATIONS.has(w) || ENEMIES.has(w) || w.endsWith("n't") || w.endsWith("'s");

const BREAKS = words('. ; ! ? but however then mais puis');
const JOINERS = words(', / & + and or et ou');
const ARTICLES = words('a au aux la le les de du des');
const FRENCH = words('le la les de du des et au aux une pour avec sur il ton ta tes');

// Mots courts et courants : leurs voisins peuvent changer leur sens.
const RESOURCES = new Set(['life', 'max life', 'maximum life', 'vie', 'vie max', 'vie maximale', 'mana', 'max mana', 'maximum mana', 'mana max', 'mana maximal',
  'spirit', 'esprit', 'energy shield', 'bouclier energie', 'armour', 'armor', 'armure', 'evasion', 'strength', 'str']);
const BAD_BEFORE = words('low full half missing real save saves saving change sauver sauve change pleine basse ma main biggest its cost');
const BAD_AFTER = words('flask flasks tap cost costs remnant remnants recovery recoup loss reservation reserved drain steal orb orbs potion potions charge charges '
  + 'gem gems walker vessel tempest storm piece pieces slot type basse of basique');
// Mots français qui existent en anglais avec un autre sens : il faut un indice que le texte est en français.
const FRENCH_ONLY = new Set(['force', 'precision']);
const FRENCH_BAD_AFTER = words('de du des est brute');

const TOKEN = /\d+(?:\.\d+)?(?![\p{L}\p{N}_])|[\p{L}\p{N}_]+(?:['-][\p{L}\p{N}_]+)*|[^\s()[\]"«»“”]/gu;
const ELISION = /^(?:[dlnscmtj]|qu|jusqu|lorsqu|puisqu)'(?=.)/;

/** Un mot composé (« life-tap ») reste entier, sauf si `known` reconnaît l'expression (« energy-shield »). */
function tokenize(line, known) {
  // « ES » n'est le bouclier d'énergie qu'en majuscules : « tu es » est du français.
  const text = normalize(line.replace(/(?<![\p{L}\p{N}_'’-])ES(?![\p{L}\p{N}_'’-])/gu, (es, at) => (/\btu\s+$/i.test(line.slice(Math.max(0, at - 6), at)) ? es : 'energy shield')));
  return (text.match(TOKEN) ?? []).flatMap((token) => {
    const word = token.replace(ELISION, '');
    const parts = word.split('-');
    const list = parts.length > 1 && parts.length < 6 && known(parts) ? parts : [word];
    return token.startsWith("n'") ? ['ne', ...list] : list;
  });
}

// Énumérations : « fire, cold and lightning res », « résistances au feu et au froid », « attack and cast speed ».
const SERIES = [
  { ends: words('res resist resists resistance resistances'),
    items: new Map(Object.entries({ fire: 'res_fire', feu: 'res_fire', cold: 'res_cold', froid: 'res_cold', lightning: 'res_lightning', foudre: 'res_lightning', chaos: 'res_chaos' })) },
  { ends: words('speed vitesse'),
    items: new Map(Object.entries({ move: 'move_speed', movement: 'move_speed', deplacement: 'move_speed', attack: 'attack_speed', attaque: 'attack_speed',
      cast: 'cast_speed', casting: 'cast_speed', incantation: 'cast_speed' })) },
];

const SERIES_MAX = 8; // une énumération sans fin ne doit pas ralentir la lecture

/** Suite d'éléments à partir de `at` : { ids, end }, `end` étant la position après le dernier élément. */
function readItems(tokens, at, items) {
  const ids = [];
  let end = at;
  for (let i = at; ids.length < SERIES_MAX && items.has(tokens[i]);) {
    ids.push(items.get(tokens[i]));
    end = ++i;
    if (!JOINERS.has(tokens[i])) break;
    while (JOINERS.has(tokens[i]) || ARTICLES.has(tokens[i])) i++;
  }
  return { ids, end };
}

function readSeries(tokens, at) {
  for (const { ends, items } of SERIES) {
    const before = tokens[at - 1];
    if (items.has(tokens[at])) {
      const { ids, end } = readItems(tokens, at, items);
      if (!ends.has(tokens[end])) continue;
      // « max fire res » veut souvent dire « monter au plafond » : ce n'est pas la résistance maximale.
      if (items.has('fire') && before === 'max') return { ids: [], end: end + 1 };
      return { ids: items.has('fire') && before === 'maximum' ? ['max_res'] : ids, end: end + 1 };
    }
    if (ends.has(tokens[at])) {
      let start = at + 1;
      let highest = /^maximales?$/.test(tokens[start]);
      if (highest) start++;
      while (ARTICLES.has(tokens[start])) start++;
      let { ids, end } = readItems(tokens, start, items);
      if (!ids.length || /^(?:damage|degats)$/.test(tokens[end])) continue;
      if (/^maximales?$/.test(tokens[end])) { highest = true; end++; }
      return { ids: highest ? ['max_res'] : ids, end };
    }
  }
  return null;
}

/** Le voisinage de l'expression laisse-t-il un doute ? */
function isDoubtful(phrase, tokens, start, end, french) {
  const after = tokens[end];
  if (FRENCH_ONLY.has(phrase)) {
    const alone = (t) => t === undefined || /^[^\p{L}\p{N}]$/u.test(t);
    return FRENCH_BAD_AFTER.has(after) || !(french || (alone(tokens[start - 1]) && alone(after)));
  }
  if (!RESOURCES.has(phrase)) return false;
  let i = start - 1;
  while (ARTICLES.has(tokens[i]) || tokens[i] === 'of') i--;
  return tokens[i] === '%' || BAD_BEFORE.has(tokens[start - 1]) || BAD_AFTER.has(after); // « à 35 % de vie » est un seuil
}

/** Statistiques d'une proposition, et si elle contient une négation. */
function readClause(tokens, phrases, longest, french) {
  const ids = [];
  let refused = false;
  for (let i = 0; i < tokens.length;) {
    let size = Math.min(longest, tokens.length - i);
    while (size > 0 && !phrases.has(tokens.slice(i, i + size).join(' '))) size--;
    const series = readSeries(tokens, i);
    if (series && series.end >= i + size) { // à longueur égale, l'énumération sait aussi lire « maximum » autour d'elle
      ids.push(...series.ids);
      i = series.end;
    } else if (size) {
      const phrase = tokens.slice(i, i + size).join(' ');
      if (!isDoubtful(phrase, tokens, i, i + size, french)) ids.push(...phrases.get(phrase));
      i += size;
    } else {
      if (isRefusal(tokens[i]) || (tokens[i] === 'besoin' && tokens[i - 1] === 'plus')
        || (tokens[i] === 'low' && tokens[i + 1] === 'priority')) refused = true;
      i++;
    }
  }
  return { ids: refused ? [] : ids, refused };
}

function phraseTable(stats) {
  const phrases = new Map(NEUTRAL.map((p) => [p, []]));
  const add = (text, id) => {
    const key = tokenize(text, () => false).join(' ');
    if (!key) return;
    if (!phrases.has(key)) phrases.set(key, []);
    if (!phrases.get(key).includes(id)) phrases.get(key).push(id);
  };
  for (const { id, label } of stats) {
    for (const lang of ['fr', 'en']) if (typeof label?.[lang] === 'string') add(label[lang], id);
    if (Object.hasOwn(SYNONYMS, id)) for (const text of SYNONYMS[id]) add(text, id);
  }
  return phrases;
}

/** Identifiants cités dans les textes du build, dans l'ordre de stats.json. `stats` : le fichier ou sa liste. */
export function buildMentions(build, stats) {
  const list = listOf(Array.isArray(stats) ? stats : stats?.stats).filter((s) => isObject(s) && typeof s.id === 'string');
  if (!isObject(build) || !list.length) return [];
  const phrases = phraseTable(list);
  const longest = Math.max(...[...phrases.keys()].map((p) => p.split(' ').length));
  const known = (parts) => phrases.has(parts.join(' ')) || readSeries(parts, 0)?.end === parts.length;
  const found = new Set();
  const texts = [build.description, ...[...listOf(build.slots), ...listOf(build.skills)].map((x) => x?.text)];
  for (const text of texts) {
    if (typeof text !== 'string') continue;
    const lines = text.split('\n').map((line) => tokenize(line, known));
    const french = lines.some((tokens) => tokens.some((t) => FRENCH.has(t)));
    let refusedList = false; // « À éviter : » suivi d'une liste, jusqu'à la ligne vide
    for (const tokens of lines) {
      if (!tokens.length) refusedList = false;
      let clause = [];
      let refused = false;
      for (const token of [...tokens, '.']) {
        if (!BREAKS.has(token)) { clause.push(token); continue; }
        const read = readClause(clause, phrases, longest, french);
        if (!refusedList) for (const id of read.ids) found.add(id);
        if (clause.length) refused = read.refused;
        clause = [];
      }
      if (refused && tokens.at(-1) === ':') refusedList = true;
    }
  }
  return list.filter((s) => found.has(s.id)).map((s) => s.id);
}

// --- Usage ---

// Le verdict répartit ces statistiques et ne lit que le poids des parts (ui/item/verdict.js).
const SPLIT = new Map([['res_all', ['res_fire', 'res_cold', 'res_lightning']], ['all_attributes', ['str', 'dex', 'int']]]);
const CITED_WEIGHT = 4;

/** Copie des poids, avec au moins 4 pour chaque statistique citée. Aucun poids ne baisse. */
export function weightsFor(base, mentions) {
  const weights = {};
  for (const [id, w] of Object.entries(isObject(base) ? base : {})) if (Number.isFinite(w)) weights[id] = Math.min(5, Math.max(0, w));
  for (const id of listOf(mentions)) {
    if (typeof id !== 'string' || !/^[a-z][a-z_]*$/.test(id)) continue;
    for (const one of [id, ...(SPLIT.get(id) ?? [])]) weights[one] = Math.max(CITED_WEIGHT, Object.hasOwn(weights, one) ? weights[one] : 0);
  }
  return weights;
}

/** Conseils de l'auteur pour ces emplacements. Sans niveau connu, tous sont rendus. */
export function adviceFor(build, slots, level) {
  const wanted = listOf(slots).filter((s) => typeof s === 'string');
  const advice = [];
  for (const s of listOf(build?.slots)) {
    if (!wanted.includes(s?.slot) || !(s.unique || s.text)) continue;
    if (Number.isFinite(level) && s.levels && (level < s.levels[0] || level > s.levels[1])) continue;
    if (!advice.some((a) => a.unique === s.unique && a.text === s.text)) advice.push({ slot: s.slot, levels: s.levels, unique: s.unique, text: s.text });
  }
  return advice;
}
