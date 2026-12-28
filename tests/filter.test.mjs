import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WEAPONS, makeFilter, filterSummary } from '../ui/filter.js';

const read = (file) => JSON.parse(readFileSync(new URL(`../ui/data/${file}`, import.meta.url), 'utf8'));
const { profiles } = read('profiles.json');
const { currencies } = read('currencies.json');
const allWeapons = WEAPONS.map((w) => w.id);
const DATE = '2026-12-28';
const make = (o = {}) => makeFilter({ profile: profiles[0], weapons: allWeapons, name: 'Survie', date: DATE, ...o });

// --- Vérificateur strict. Syntaxe : https://pathofexile.com/item-filter/about (28 décembre 2026).
// Les lignes « # » viennent d'exemples de joueurs, pas de la page officielle.
const CLASSES = ['Rings', 'Amulets', 'Belts', 'Gloves', 'Boots', 'Body Armours', 'Helmets', 'Shields', 'Bucklers', 'Foci', 'Quivers',
  'One Hand Maces', 'Two Hand Maces', 'Quarterstaves', 'Spears', 'Bows', 'Crossbows', 'Wands', 'Sceptres', 'Staves', 'Charms',
  'Life Flasks', 'Mana Flasks', 'Stackable Currency'];
const BASES = ['Uncut Skill Gem', 'Uncut Support Gem', 'Uncut Spirit Gem', ...currencies.map((c) => c.names.en)];
const COLOURS = ['Red', 'Green', 'Blue', 'Brown', 'White', 'Yellow', 'Cyan', 'Grey', 'Orange', 'Pink', 'Purple'];
const SHAPES = ['Circle', 'Diamond', 'Hexagon', 'Square', 'Star', 'Triangle', 'Cross', 'Moon', 'Raindrop', 'Kite', 'Pentagon', 'UpsideDownHouse'];

const int = (min, max) => (s) => /^(0|[1-9]\d{0,4})$/.test(s) && Number(s) >= min && Number(s) <= max;
const oneOf = (list) => (s) => list.includes(s);
const exactly = (...checks) => (args) => args.length === checks.length && checks.every((ok, i) => ok(args[i]));
const quoted = (list) => (rest) => {
  if (!/^"[^"]+"( "[^"]+")*$/.test(rest)) return false;
  const names = [...rest.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  return new Set(names).size === names.length && names.every((n) => list.includes(n));
};
const words = (check) => (rest) => check(rest.split(' '));
const colour = words((a) => (a.length === 3 || a.length === 4) && a.every(int(0, 255)));
const number = words(exactly(int(0, 99999)));

const CONDITIONS = {
  Class: quoted(CLASSES), BaseType: quoted(BASES), Rarity: words(exactly(oneOf(['Normal', 'Magic', 'Rare', 'Unique']))),
  ItemLevel: number, Quality: number, BaseArmour: number, BaseEvasion: number, BaseEnergyShield: number, Sockets: number,
};
const ACTIONS = {
  SetFontSize: words(exactly(int(1, 45))), SetTextColor: colour, SetBorderColor: colour, SetBackgroundColor: colour,
  PlayAlertSound: words(exactly(int(1, 16), int(0, 300))),
  PlayEffect: words((a) => COLOURS.includes(a[0]) && (a.length === 1 || (a.length === 2 && a[1] === 'Temp'))),
  MinimapIcon: words(exactly(int(0, 2), oneOf(COLOURS), oneOf(SHAPES))),
};

/** Lit un filtre en blocs, ou lève une erreur sur la première ligne douteuse. */
function check(text) {
  assert.ok(text.endsWith('\r\n'), 'dernière ligne terminée');
  assert.ok(!/[\r\n]/.test(text.replaceAll('\r\n', '')), 'fins de ligne \\r\\n seulement');
  const blocks = [];
  for (const line of text.slice(0, -2).split('\r\n')) {
    assert.ok(!/\p{C}|\p{Zl}|\p{Zp}/u.test(line), `caractère interdit : ${JSON.stringify(line)}`);
    if (line === '' || line.startsWith('#')) continue;
    if (/^(Show|Hide|Minimal)$/.test(line)) { blocks.push({ type: line, conditions: {}, actions: {} }); continue; }
    const m = /^ {4}([A-Za-z]+) (?:(=|!|!=|<=|>=|<|>|==) )?(\S.*)$/.exec(line);
    assert.ok(m && blocks.length, `ligne mal formée : ${line}`);
    const [, word, op, rest] = m;
    const block = blocks.at(-1);
    const isCondition = Object.hasOwn(CONDITIONS, word);
    assert.ok(isCondition || (Object.hasOwn(ACTIONS, word) && !op), `mot inconnu : ${line}`);
    assert.ok((isCondition ? CONDITIONS : ACTIONS)[word](rest), `valeur refusée : ${line}`);
    const part = isCondition ? block.conditions : block.actions;
    assert.ok(!Object.hasOwn(part, word), `répété dans le bloc : ${line}`);
    assert.ok(!isCondition || !Object.keys(block.actions).length, `condition après une action : ${line}`);
    part[word] = { op: op ?? '=', values: rest.startsWith('"') ? [...rest.matchAll(/"([^"]+)"/g)].map((x) => x[1]) : rest.split(' ') };
  }
  return blocks;
}

function checkSafe(text) {
  const blocks = check(text);
  assert.ok(blocks.every((b) => b.type === 'Show'));
  assert.deepEqual(blocks.at(-1), { type: 'Show', conditions: {}, actions: {} });
  assert.ok(text.endsWith('\r\nShow\r\n'));
  for (const b of blocks.slice(0, -1)) assert.ok(Object.keys(b.conditions).length, 'seul le dernier bloc est sans condition');
  return blocks;
}

/** Premier bloc qui retient un objet, comme dans le jeu. */
const RANKS = ['Normal', 'Magic', 'Rare', 'Unique'];
const compare = { '=': (a, b) => a === b, '<=': (a, b) => a <= b, '>': (a, b) => a > b };
const matches = (item) => (block) => Object.entries(block.conditions).every(([word, { op, values }]) => {
  if (word === 'Class' || word === 'BaseType') {
    return values.some((v) => (op === '==' ? item[word] === v : (item[word] ?? '').includes(v)));
  }
  if (word === 'Rarity') return compare[op](RANKS.indexOf(item.Rarity), RANKS.indexOf(values[0]));
  return compare[op](item[word] ?? 0, Number(values[0]));
});
const codeOf = (options, item) => {
  const blocks = checkSafe(make(options));
  const codes = filterSummary({ profile: profiles[0], weapons: allWeapons, ...options });
  assert.equal(codes.length, blocks.length - 1);
  return codes[blocks.findIndex(matches(item))] ?? null;
};
const weights = (w) => ({ profile: { weights: w } });

test('filtre : le vérificateur refuse les lignes fausses', () => {
  const bad = ['Class "Swords"', 'Class Bows', 'Class "Bows', 'Class "Bows""Rings"', 'Rarity Epic', 'SetFontSize 46', 'SetFontSize 0',
    'SetTextColor 1 2', 'SetTextColor 1 2 256', 'PlayAlertSound 17 100', 'PlayEffect Black', 'MinimapIcon 3 Red Star', 'MinimapIcon 0 Red Heart',
    'SetFontSize = 40', 'BaseArmour > x', 'BaseArmour => 0', 'Colour 1 2 3', 'toString 1', 'Class "Bows" # fin'];
  for (const line of bad) assert.throws(() => check(`Show\r\n    ${line}\r\n`), undefined, line);
  for (const text of ['Show', 'Show\n', 'show\r\n', '    Rarity Rare\r\n', 'Show\r\nRarity Rare\r\n', 'Show Rarity Rare\r\n']) {
    assert.throws(() => check(text), undefined, JSON.stringify(text));
  }
  assert.equal(check('# x\r\nShow\r\n    BaseArmour > 0\r\n    SetTextColor 1 2 3 4\r\n\r\nShow\r\n').length, 2);
});

test('filtre : chaque profil et chaque arme donnent un fichier valide, sans rien cacher', () => {
  for (const profile of profiles) {
    for (const weapons of [[], allWeapons, ...allWeapons.map((id) => [id])]) checkSafe(make({ profile, weapons, name: profile.label.fr }));
  }
});

test('filtre : armes reconnues, nommées comme dans le jeu', () => {
  assert.deepEqual(allWeapons, ['mace1', 'mace2', 'quarterstaff', 'spear', 'bow', 'crossbow', 'wand', 'sceptre', 'staff']);
  for (const { id, name } of WEAPONS) {
    assert.equal(codeOf({ weapons: [id] }, { Class: name, Rarity: 'Rare' }), 'weapons');
    assert.equal(codeOf({ weapons: [id] }, { Class: name, Rarity: 'Magic' }), 'weapons_plain');
    assert.equal(codeOf({ weapons: [id] }, { Class: name, Rarity: 'Normal' }), 'weapons_plain');
    for (const other of WEAPONS.filter((w) => w.id !== id)) {
      assert.equal(codeOf({ weapons: [id] }, { Class: other.name, Rarity: 'Rare' }), 'rares', `${id} / ${other.name}`);
    }
  }
});

test('filtre : chaque objet tombe dans le bon bloc', () => {
  const top = ['exalted', 'divine', 'chaos', 'annulment', 'vaal'];
  for (const c of currencies) {
    assert.equal(codeOf({}, { Class: 'Stackable Currency', BaseType: c.names.en, Rarity: 'Normal' }), top.includes(c.id) ? 'currency_top' : 'currency');
  }
  for (const kind of ['Skill', 'Support', 'Spirit']) assert.equal(codeOf({}, { BaseType: `Uncut ${kind} Gem (Level 3)`, Rarity: 'Normal' }), 'gems');
  for (const Class of ['Rings', 'Amulets', 'Belts']) {
    assert.equal(codeOf({}, { Class, Rarity: 'Rare' }), 'jewellery');
    assert.equal(codeOf({}, { Class, Rarity: 'Unique' }), 'uniques');
    assert.equal(codeOf({}, { Class, Rarity: 'Magic' }), null);
  }
  assert.equal(codeOf({}, { Class: 'Quivers', Rarity: 'Rare' }), 'rares');
  assert.equal(codeOf({}, { Class: 'Charms', Rarity: 'Magic' }), null);
});

test('filtre : la défense la plus importante choisit les armures', () => {
  const body = { Class: 'Body Armours', Rarity: 'Rare' };
  const armour = weights({ armour: 4, evasion: 2, energy_shield: 1 });
  assert.equal(codeOf(armour, { ...body, BaseArmour: 50 }), 'base_armour');
  assert.equal(codeOf(armour, { ...body, BaseEvasion: 50 }), 'rares');
  assert.equal(codeOf(armour, { ...body, BaseArmour: 50, Rarity: 'Magic' }), null);
  assert.equal(codeOf(armour, { Class: 'Boots', Rarity: 'Rare', BaseEvasion: 9 }), 'boots');
  assert.equal(codeOf(weights({ evasion: 2 }), { ...body, BaseEvasion: 50 }), 'base_evasion');
  assert.equal(codeOf(weights({ energy_shield: 1 }), { Class: 'Foci', Rarity: 'Rare', BaseEnergyShield: 9 }), 'base_energy_shield');
  const bases = (w) => filterSummary(weights(w)).filter((c) => c.startsWith('base_'));
  assert.deepEqual(bases({ armour: 3, evasion: 3, energy_shield: 1 }), ['base_armour', 'base_evasion']);
  assert.deepEqual(bases({ armour: 3, evasion: 3, energy_shield: 3 }), ['base_armour', 'base_evasion', 'base_energy_shield']);
  assert.deepEqual(bases({}), []);
});

test('filtre : résumé stable, du plus au moins important', () => {
  assert.deepEqual(filterSummary({ profile: profiles[0], weapons: ['bow'] }), ['currency_top', 'currency', 'gems', 'uniques', 'jewellery',
    'weapons', 'base_armour', 'base_evasion', 'base_energy_shield', 'boots', 'weapons_plain', 'rares']);
  assert.deepEqual(filterSummary({ profile: { weights: {} }, weapons: [] }),
    ['currency_top', 'currency', 'gems', 'uniques', 'jewellery', 'boots', 'rares']);
});

test('filtre : lisible, et jamais par la seule couleur', () => {
  const luminance = (rgb) => rgb.map((v) => v / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const codes = filterSummary({ profile: profiles[0], weapons: allWeapons });
  const seen = new Map();
  let last = 45;
  checkSafe(make()).slice(0, -1).forEach(({ actions }, i) => {
    const rgb = (word) => { const v = actions[word].values.map(Number); assert.equal(v[3] ?? 255, 255, 'opaque'); return v.slice(0, 3); };
    assert.ok(contrast(rgb('SetTextColor'), rgb('SetBackgroundColor')) >= 7, `texte : ${codes[i]}`);
    assert.ok(contrast(rgb('SetBorderColor'), rgb('SetBackgroundColor')) >= 3, `bord : ${codes[i]}`);
    const size = Number(actions.SetFontSize.values[0]);
    assert.ok(size <= last, 'taille décroissante');
    last = size;
    const kind = codes[i].startsWith('base_') ? 'base' : codes[i];
    const look = `${size} ${actions.MinimapIcon.values[0]} ${actions.MinimapIcon.values[2]}`;
    assert.equal(seen.get(look) ?? kind, kind, 'taille et icône propres à chaque catégorie');
    seen.set(look, kind);
    assert.ok(!actions.PlayAlertSound, 'aucun son');
  });
});

test('filtre : en-tête bilingue', () => {
  const head = make().split('\r\nShow')[0];
  for (const text of ['Survie', DATE, 'MasterExile', "rien n'est caché", 'nothing is hidden', 'client français', 'French client',
    "This product isn't affiliated with or endorsed by Grinding Gear Games in any way."]) assert.ok(head.includes(text), text);
});

test('filtre : un nom ou une date hostile reste dans son commentaire', () => {
  const clean = checkSafe(make());
  for (const evil of ['a\r\nHide\r\n', 'a\nHide', 'a\rHide', 'a\u2028Hide\u2029Minimal', '"\u0000\u0085\u000b\u000cHide', '\u202eediH', '\ud800', 'x'.repeat(1e5), '']) {
    for (const key of ['name', 'date']) {
      const text = make({ [key]: evil });
      assert.deepEqual(checkSafe(text), clean);
      assert.ok(text.split('\r\n').every((l) => l.length < 200));
    }
  }
  assert.ok(make({ name: 'a\r\n  "Hide"' }).includes('a "Hide"'));
});

test('filtre : aucune exception, données abîmées ignorées', () => {
  const plain = filterSummary({ profile: { weights: {} }, weapons: [] });
  for (const o of [undefined, null, {}, { profile: null, weapons: null }, { profile: 3, weapons: 'bow', name: 4, date: {} },
    { profile: { weights: { armour: Infinity, evasion: -3, energy_shield: '5' } }, weapons: ['sword1', 'toString', null, {}, 'Bows"\r\nHide'] },
    { profile: { weights: { armour: NaN, evasion: 1e308, energy_shield: 2.5 } } }]) {
    checkSafe(makeFilter(o));
    assert.deepEqual(filterSummary(o), plain);
  }
});

test('filtre : déterministe', () => {
  assert.equal(make(), make());
  assert.equal(make({ weapons: ['bow', 'mace1', 'bow', 'inconnue'] }), make({ weapons: ['mace1', 'bow'] }));
});
