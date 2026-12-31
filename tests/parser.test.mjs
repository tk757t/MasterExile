import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseItem } from '../ui/item/parser.js';
import { patternStats } from '../ui/item/patterns.js';
import { en, fr, others } from './fixtures/items.mjs';

const { stats } = JSON.parse(readFileSync(new URL('../ui/data/stats.json', import.meta.url)));
const statIds = stats.map((s) => s.id);
const SEP = '--------';
const text = (...lines) => lines.join('\n');
const parse = (t) => {
  const result = parseItem(t);
  assert.equal(result.ok, true, `${result.reason} : ${String(t).slice(0, 80)}`);
  return result.item;
};
const CLASS = { fr: "Classe d'objet: ", en: 'Item Class: ' };
const LEVEL = { fr: "Niveau de l'objet: 10", en: 'Item Level: 10' };
const RARITY = { fr: 'Rareté: ', en: 'Rarity: ' };
const itemWith = (lang, itemClass, ...lines) => parse(text(
  CLASS[lang] + itemClass, `${RARITY[lang]}Rare`, 'Nom', 'Base', SEP, LEVEL[lang], SEP, ...lines,
));
/** Analyse une seule ligne d'effet, sur une bague par défaut. */
const line = (lang, raw, itemClass = lang === 'fr' ? 'Bagues' : 'Rings') => {
  const { lines, notes } = itemWith(lang, itemClass, raw);
  assert.equal(lines.length, 1, `${raw} -> notes : ${notes}`);
  return lines[0];
};
const effect = (raw, id, value, more = {}) => {
  const { range, ...rest } = more;
  return { raw, kind: 'explicit', known: true, local: false, stats: [{ id, value, ...(range && { range }) }], ...rest };
};
const unknown = (raw, more = {}) => ({ raw, kind: 'explicit', known: false, local: false, stats: [], ...more });
const NO_REQ = { level: null, str: null, dex: null, int: null };
const item = (more) => ({
  lang: 'en', rarity: 'rare', itemClass: null, classText: '', name: null, base: null, identified: true, corrupted: false, locked: false,
  quality: null, itemLevel: null, requires: NO_REQ, properties: [], lines: [], notes: [], modifiers: null, ...more,
});

// ---- Textes de test, résultat complet ----

test('objet normal', () => {
  assert.deepEqual(parse(en.normal), item({
    rarity: 'normal', itemClass: 'boots', classText: 'Boots', base: 'Rawhide Boots', itemLevel: 3,
    properties: [{ id: 'evasion', values: [14], raw: 'Evasion Rating: 14' }],
  }));
  assert.deepEqual(parse(fr.normal), item({
    lang: 'fr', rarity: 'normal', itemClass: 'boots', classText: 'Bottes', base: 'Bottes en cuir brut', itemLevel: 3,
    properties: [{ id: 'evasion', values: [14], raw: "Score d'Évasion: 14" }],
  }));
});

test('objet magique : arme, effets locaux', () => {
  assert.deepEqual(parse(en.magic), item({
    rarity: 'magic', itemClass: 'mace1', classText: 'One Hand Maces', base: 'Heavy Wooden Club of Ease', itemLevel: 6,
    requires: { ...NO_REQ, level: 4, str: 10 },
    properties: [
      { id: 'phys_damage', values: [7, 13], raw: 'Physical Damage: 7-13 (augmented)' },
      { id: 'crit_chance', values: [5], raw: 'Critical Hit Chance: 5.00%' },
      { id: 'attacks_per_second', values: [1.52], raw: 'Attacks per Second: 1.52 (augmented)' },
    ],
    lines: [
      effect('Adds 1 to 3 Physical Damage', 'add_phys', 2, { range: [1, 3], local: true }),
      effect('5% increased Attack Speed', 'attack_speed', 5, { local: true }),
    ],
  }));
  assert.equal(parse(fr.magic).base, "Gourdin lourd de l'aisance");
});

test('objet rare', () => {
  assert.deepEqual(parse(en.rare), item({
    itemClass: 'ring', classText: 'Rings', name: 'Grim Loop', base: 'Ruby Ring', itemLevel: 14,
    requires: { ...NO_REQ, level: 12 },
    lines: [
      effect('+22% to Fire Resistance (implicit)', 'res_fire', 22, { kind: 'implicit' }),
      effect('+18 to maximum Life', 'life', 18),
      effect('+9% to Cold Resistance', 'res_cold', 9),
      effect('Adds 1 to 4 Fire damage to Attacks', 'add_fire', 2.5, { range: [1, 4] }),
      effect('+7 to Strength', 'str', 7),
    ],
  }));
});

test("objet unique : ligne inconnue gardée, texte d'ambiance en note", () => {
  assert.deepEqual(parse(en.unique), item({
    rarity: 'unique', itemClass: 'helmet', classText: 'Helmets', name: 'Test Crown', base: 'Rusted Greathelm',
    corrupted: true, quality: 17, itemLevel: 65,
    properties: [{ id: 'armour', values: [34], raw: 'Armour: 34 (augmented)' }],
    lines: [effect('+21 to Dexterity', 'dex', 21), unknown('Your steps remember every stone')],
    notes: ['A made-up line of flavour text.'],
  }));
  assert.deepEqual(parse(fr.unique).notes, ["Une phrase d'ambiance inventée."]);
});

test('copie détaillée', () => {
  assert.deepEqual(parse(en.detailed), item({
    itemClass: 'boots', classText: 'Boots', name: 'Dusk Trail', base: 'Charmed Shoes', quality: 20, itemLevel: 71, modifiers: 2,
    requires: { level: 70, str: null, dex: 51, int: 51 },
    properties: [
      { id: 'evasion', values: [245], raw: 'Evasion Rating: 245 (augmented)' },
      { id: 'energy_shield', values: [76], raw: 'Energy Shield: 76 (augmented)' },
      { id: 'sockets', values: [1], raw: 'Sockets: S ' },
    ],
    lines: [
      effect('+18% to Fire Resistance (rune)', 'res_fire', 18, { kind: 'rune' }),
      effect('+77(65-79) to maximum Mana', 'mana', 77),
      effect('+20(20-23)% to Chaos Resistance', 'res_chaos', 20),
    ],
  }));
});

test('objet non identifié : pas de nom propre', () => {
  assert.deepEqual(parse(en.unidentified), item({
    itemClass: 'belt', classText: 'Belts', base: 'Rawhide Belt', itemLevel: 9, identified: false,
  }));
  assert.equal(parse(text("Classe d'objet: Ceintures", 'Rareté: Rare', 'Ceinture', SEP, 'Non identifié')).identified, false);
});

test("textes qui ne sont pas des objets", () => {
  for (const t of [others.empty, others.blank, null, undefined]) assert.deepEqual(parseItem(t), { ok: false, reason: 'empty' });
  for (const t of [others.foreign, others.separatorOnly, 'Item Class: Inconnue\nRarity: Bizarre', '--------']) {
    assert.deepEqual(parseItem(t), { ok: false, reason: 'not_item' });
  }
  assert.deepEqual(parseItem(others.huge), { ok: false, reason: 'too_big' });
  const start = 'Rarity: Rare\n';
  assert.equal(parseItem(start + 'x'.repeat(32768 - start.length)).ok, true);
  assert.deepEqual(parseItem(start + 'x'.repeat(32769 - start.length)), { ok: false, reason: 'too_big' });
});

test('une classe inconnue garde son texte', () => {
  const found = parse('Item Class: Tablets\nRarity: Magic\nBreach Tablet');
  assert.deepEqual([found.itemClass, found.classText, found.base], [null, 'Tablets', 'Breach Tablet']);
});

test('français et anglais donnent le même objet', () => {
  const same = ({ rarity, itemClass, identified, corrupted, quality, itemLevel, requires, properties, lines, notes }) => ({
    rarity, itemClass, identified, corrupted, quality, itemLevel, requires, notes: notes.length,
    properties: properties.map(({ id, values }) => ({ id, values })),
    lines: lines.map(({ raw, ...rest }) => rest),
  });
  for (const id of Object.keys(fr)) assert.deepEqual(same(parse(fr[id])), same(parse(en[id])), id);
});

// ---- Statistiques ----

const R = (a, b) => ({ range: [a, b] });
/** [id, valeur, anglais, français, reste attendu] */
const TABLE = [
  ['life', 20, '+20 to maximum Life', '+20 de Vie maximale'],
  ['life_inc', 8, '8% increased maximum Life', "8% d'Augmentation de la Vie maximale"],
  ['life_regen', 2.4, '2.4 Life Regeneration per second', '2,4 de Vie Régénérée par seconde'],
  ['life_on_kill', 7, 'Gain 7 Life per enemy killed', 'Vous gagnez 7 de Vie par Ennemi Tué'],
  ['life_leech', 5, 'Leech 5% of Physical Attack Damage as Life', "Draine 5% des Dégâts Physiques d'Attaque sous forme de Vie"],
  ['mana', 60, '+60 to maximum Mana', '+60 de Mana maximal'],
  ['mana_inc', 6, '6% increased maximum Mana', "6% d'Augmentation du Mana maximal"],
  ['mana_regen_inc', 50, '50% increased Mana Regeneration Rate', "50% d'Augmentation de Taux de Régénération de Mana"],
  ['mana_on_kill', 4, 'Gain 4 Mana per enemy killed', 'Vous gagnez 4 de Mana par Ennemi Tué'],
  ['mana_leech', 4, 'Leeches 4% of Physical Damage as Mana', '4% des Dégâts Physiques Drainent du Mana'],
  ['spirit', 30, '+30 to Spirit', "+30 d'Esprit"],
  ['res_fire', 20, '+20% to Fire Resistance', '+20% à la Résistance au feu'],
  ['res_cold', 20, '+20% to Cold Resistance', '+20% à la Résistance au froid'],
  ['res_lightning', -20, '-20% to Lightning Resistance', '-20% à la Résistance à la foudre'],
  ['res_chaos', 20, '+20% to Chaos Resistance', '+20% à la Résistance au chaos'],
  ['res_all', 10, '+10% to all Elemental Resistances', '+10% à toutes les Résistances Élémentaires'],
  ['max_res', 2, '+2% to Maximum Fire Resistance', '+2% à la Résistance au feu maximale'],
  ['armour', 20, '+20 to Armour', "+20 à l'Armure"],
  ['armour_inc', 60, '60% increased Armour', "60% d'Augmentation de l'Armure"],
  ['evasion', 30, '+30 to Evasion Rating', "+30 au Score d'Évasion"],
  ['evasion_inc', 80, '80% increased Evasion Rating', "80% d'Augmentation du Score d'Évasion"],
  ['energy_shield', 20, '+20 to maximum Energy Shield', "+20 de Bouclier d'énergie maximal"],
  ['energy_shield_inc', 30, '30% increased Energy Shield', "30% d'Augmentation du Bouclier d'énergie"],
  ['energy_shield_recharge', 15, '15% faster start of Energy Shield Recharge', "Le Démarrage de la Recharge du Bouclier d'énergie est 15% plus rapide"],
  ['block', 5, '+5% to Block chance', '+5% aux chances de Bloquer'],
  ['stun_threshold', 40, '+40 to Stun Threshold', "+40 de Seuil d'Étourdissement"],
  ['thorns', 30, '25 to 35 Cold Thorns damage', 'Les Épines ont 25 à 35 Dégâts de Froid', R(25, 35)],
  ['str', 10, '+10 to Strength', '+10 de Force'],
  ['dex', 10, '+10 to Dexterity', '+10 de Dextérité'],
  ['int', 10, '+10 to Intelligence', "+10 d'Intelligence"],
  ['all_attributes', 10, '+10 to all Attributes', '+10 à tous les Attributs'],
  ['less_requirements', 35, '35% reduced Attribute Requirements', "35% de Réduction du prérequis d'Attributs"],
  ['move_speed', 20, '20% increased Movement Speed', "20% d'Augmentation de la Vitesse de déplacement"],
  ['move_speed', -5, '5% reduced Movement Speed', '5% de Réduction de la Vitesse de déplacement'],
  ['attack_speed', 7, '7% increased Attack Speed', "7% d'Augmentation de la Vitesse d'Attaque"],
  ['cast_speed', 9, '9% increased Cast Speed', "9% d'Augmentation de la Vitesse d'incantation"],
  ['add_phys', 2.5, 'Adds 1 to 4 Physical Damage to Attacks', 'Ajoute 1 à 4 Dégâts Physiques aux Attaques', R(1, 4)],
  ['add_fire', 40, 'Adds 33 to 47 Fire Damage', 'Ajoute 33 à 47 Dégâts de Feu', R(33, 47)],
  ['add_cold', 5, 'Adds 3 to 7 Cold damage to Attacks', 'Ajoute 3 à 7 Dégâts de Froid aux Attaques', R(3, 7)],
  ['add_lightning', 15.5, 'Adds 1 to 30 Lightning damage to Attacks', 'Ajoute 1 à 30 Dégâts de Foudre aux Attaques', R(1, 30)],
  ['add_chaos', 6, 'Adds 4 to 8 Chaos Damage', 'Ajoute 4 à 8 Dégâts de Chaos', R(4, 8)],
  ['phys_inc', 90, '90% increased Physical Damage', "90% d'Augmentation des Dégâts Physiques"],
  ['fire_inc', 25, '25% increased Fire Damage', "25% d'Augmentation des Dégâts de Feu"],
  ['cold_inc', 25, '25% increased Cold Damage', "25% d'Augmentation des Dégâts de Froid"],
  ['lightning_inc', 25, '25% increased Lightning Damage', "25% d'Augmentation des Dégâts de Foudre"],
  ['chaos_inc', 25, '25% increased Chaos Damage', "25% d'Augmentation des Dégâts de Chaos"],
  ['elemental_attack_inc', 18, '18% increased Elemental Damage with Attacks', "18% d'Augmentation des Dégâts Élémentaires avec les Attaques"],
  ['spell_inc', 22, '22% increased Spell Damage', "22% d'Augmentation des Dégâts des Sorts"],
  ['crit_chance_inc', 30, '30% increased Critical Hit Chance', "30% d'Augmentation des Chances de Touche critique"],
  ['crit_chance_add', 1.5, '+1.5% to Critical Hit Chance', '+1,5% aux Chances de Touche critique'],
  ['crit_damage', 10, '10% increased Critical Damage Bonus', "10% d'Augmentation du Bonus de Dégâts critiques"],
  ['accuracy', 200, '+200 to Accuracy Rating', '+200 au Score de Précision'],
  ['level_spell', 1, '+1 to Level of all Spell Skills', '+1 au Niveau de toutes les Aptitudes de Sort'],
  ['level_melee', 2, '+2 to Level of all Melee Skills', '+2 au Niveau de toutes les Aptitudes de Mêlée'],
  ['level_projectile', 1, '+1 to Level of all Projectile Skills', '+1 au Niveau de toutes les Aptitudes à Projectiles'],
  ['level_minion', 3, '+3 to Level of all Minion Skills', '+3 au Niveau de toutes les Aptitudes de Créatures'],
  ['minion_damage', 12, 'Minions deal 12% increased Damage', "Les Créatures ont 12% d'Augmentation de Dégâts"],
  ['minion_life', 14, 'Minions have 14% increased maximum Life', "Les Créatures ont 14% d'Augmentation de Vie maximale"],
  ['rarity', 10, '10% increased Rarity of Items found', "10% d'Augmentation de la Rareté des Objets trouvés"],
  ['light_radius', 15, '15% increased Light Radius', "15% d'Augmentation du Rayonnement lumineux"],
];

test('chaque statistique est reconnue dans les deux langues', () => {
  assert.deepEqual([...new Set(TABLE.map((row) => row[0]))].sort(), [...statIds].sort());
  for (const [id, value, enLine, frLine, more] of TABLE) {
    assert.deepEqual(line('en', enLine), effect(enLine, id, value, more));
    assert.deepEqual(line('fr', frLine), effect(frLine, id, value, more));
  }
});

test('les motifs ne citent que des statistiques de stats.json, toutes couvertes', () => {
  assert.deepEqual([...patternStats('en')].sort(), [...statIds].sort());
  assert.deepEqual([...patternStats('fr')].sort(), [...statIds].sort());
});

test('une condition ou un complément rend la ligne non comprise', () => {
  for (const [, , enLine, frLine] of TABLE) {
    for (const [lang, raw] of [
      ['en', `${enLine} while on Low Life`], ['en', `${enLine} if you've killed Recently`], ['en', `Allies have ${enLine}`],
      ['fr', `${frLine} tant que votre Vie est basse`], ['fr', `${frLine} si vous avez tué récemment`],
    ]) assert.deepEqual(line(lang, raw), unknown(raw));
  }
});

test('formulations voisines laissées non comprises', () => {
  for (const [lang, raw] of [
    ['en', '20% increased Stun Threshold'], ['fr', "20% d'Augmentation du Seuil d'Étourdissement"],
    ['en', '+1 to Level of all Fire Spell Skills'], ['en', '10% increased Critical Hit Chance for Spells'],
    ['en', '10% more Physical Damage'], ['en', '+20 to Fire Resistance'], ['en', '20 to maximum Life'],
    ['en', '10% increased Damage'], ['en', '+1% to all Maximum Elemental Resistances'],
    ['en', '20% increased Block chance'],
  ]) assert.deepEqual(line(lang, raw), unknown(raw));
});

test('autres formulations françaises des fichiers du jeu', () => {
  for (const [raw, value, ...ids] of [
    ['3% des Dégâts Physiques Drainent de la Vie', 3, 'life_leech'],
    ["Draine 3% des Dégâts Physiques d'Attaque sous forme de Mana", 3, 'mana_leech'],
    ["8% d'Augmentation de la Rareté des Objets cédés", 8, 'rarity'],
    ["10% d'Augmentation de Vitesse de déplacement", 10, 'move_speed'],
    ['+12% aux Résistances au feu et à la foudre', 12, 'res_fire', 'res_lightning'],
    ['+9 de Force et de Dextérité', 9, 'str', 'dex'],
    ["9% d'Augmentation de l'Armure, de l'Évasion et du Bouclier d'énergie globaux", 9, 'armour_inc', 'evasion_inc', 'energy_shield_inc'],
    ["20% d'Augmentation du prérequis d'Attributs", -20, 'less_requirements'],
    ['+25% au Bonus de Dégâts Critiques', 25, 'crit_damage'],
  ]) assert.deepEqual(line('fr', raw).stats, ids.map((id) => ({ id, value })), raw);
  assert.equal(line('fr', "25% d'Augmentation des chances de Bloquer", 'Boucliers').local, true);
});

test('états, notes et en-têtes détaillés en français', () => {
  const state = (...rows) => itemWith('fr', 'Bagues', ...rows);
  assert.equal(state('Non identifié (Palier 3)').identified, false);
  assert.equal(itemWith('en', 'Rings', 'Unidentified (Tier 3)').identified, false);
  assert.equal(state('Double Corruption').corrupted, true);
  assert.equal(itemWith('en', 'Rings', 'Twice Corrupted').corrupted, true);
  for (const raw of ['Reflété', 'Sanctifié', 'Non modifiable']) assert.deepEqual([state(raw).locked, state(raw).lines], [true, []], raw);
  for (const raw of ['Scindé', 'Objet fissuré', 'Commentaire: ~price 1 exalted']) assert.deepEqual([state(raw).notes, state(raw).lines], [[raw], []], raw);

  const found = state('{ Modificateur Implicite — Vie }', '+10(8-12) de Vie maximale',
    '{ Préfixe : « Amélioration » (Palier : 4) — Mana }', '+77(65-79) de Mana maximal',
    '{ Artisanat Préfixe : « Runique » }', '+5 de Force', '{ Profané Suffixe : « implicite » (Palier : 1) }', '+1,5(1-2)% aux Chances de Touche critique',
    '{ Amélioration de Corruption — Mana }', "+6 d'Esprit — Valeur fixe");
  assert.deepEqual(found.lines.map((l) => [l.kind, l.stats[0].id, l.stats[0].value]), [
    ['implicit', 'life', 10], ['explicit', 'mana', 77], ['explicit', 'str', 5], ['explicit', 'crit_chance_add', 1.5], ['enchant', 'spirit', 6]]);
  assert.equal(found.modifiers, 3);
  assert.equal(itemWith('en', 'Rings', '{ Corruption Enhancement — Mana }', '+6 to Spirit').lines[0].kind, 'enchant');
});

test('une ligne peut donner plusieurs statistiques', () => {
  const ids = (lang, raw, value) => {
    const found = line(lang, raw);
    assert.ok(found.known && found.stats.every((s) => s.value === value), raw);
    return found.stats.map((s) => s.id);
  };
  const [A, E, S] = ['armour_inc', 'evasion_inc', 'energy_shield_inc'];
  assert.deepEqual(ids('en', '40% increased Armour and Evasion', 40), [A, E]);
  assert.deepEqual(ids('en', '40% increased Evasion and Energy Shield', 40), [E, S]);
  assert.deepEqual(ids('en', '40% reduced Armour, Evasion and Energy Shield', -40), [A, E, S]);
  assert.deepEqual(ids('fr', "40% d'Augmentation de l'Armure et du Bouclier d'énergie", 40), [A, S]);
  assert.deepEqual(ids('fr', "300% d'Augmentation de l'Armure, de l'Évasion et du Bouclier d'énergie", 300), [A, E, S]);
  assert.deepEqual(ids('en', '+12 to Strength and Dexterity', 12), ['str', 'dex']);
});

test('effets locaux selon la classe', () => {
  const local = (raw, itemClass, lang = 'en') => line(lang, raw, itemClass).local;
  assert.equal(local('90% increased Physical Damage', 'Bows'), true);
  assert.equal(local('90% increased Global Physical Damage', 'Bows'), false);
  assert.equal(local('Adds 1 to 4 Fire Damage', 'Spears'), true);
  assert.equal(local('Adds 1 to 4 Fire Damage to Attacks', 'Spears'), false);
  assert.equal(local('+1.5% to Critical Hit Chance', 'Crossbows'), true);
  assert.equal(local('+200 to Accuracy Rating', 'Bows'), false);
  assert.equal(local('25% increased Fire Damage', 'Wands'), false);
  assert.equal(local('+20 to Armour', 'Gloves'), true);
  assert.equal(local("60% d'Augmentation de l'Armure", 'Armures', 'fr'), true);
  assert.equal(local('+20 to Armour', 'Belts'), false);
  assert.equal(local('10% increased Attack Speed', 'Gloves'), false);
  assert.equal(local('20% increased Block chance', 'Shields'), true);
  assert.equal(local('30% increased Energy Shield', 'Foci'), true);
  assert.equal(local('30% increased Energy Shield', 'Amulets'), false);
});

// ---- Classes, propriétés, prérequis ----

const CLASSES = {
  ring: ['Rings', 'Bagues'], amulet: ['Amulets', 'Amulettes'], belt: ['Belts', 'Ceintures'], gloves: ['Gloves', 'Gants'],
  boots: ['Boots', 'Bottes'], body: ['Body Armours', 'Armures'], helmet: ['Helmets', 'Casques'],
  shield: ['Shields', 'Boucliers', 'Pavois', 'Targes', 'Écus'], buckler: ['Bucklers', 'Bocles'], focus: ['Foci', 'Foci', 'Focus'],
  quiver: ['Quivers', 'Carquois'], mace1: ['One Hand Maces', 'Masses à une main'], mace2: ['Two Hand Maces', 'Masses à deux mains'],
  sword1: ['One Hand Swords', 'Épées à une main'], sword2: ['Two Hand Swords', 'Épées à deux mains'],
  axe1: ['One Hand Axes', 'Haches à une main'], axe2: ['Two Hand Axes', 'Haches à deux mains'],
  quarterstaff: ['Quarterstaves', 'Bâtons de combat'], spear: ['Spears', 'Lances'], bow: ['Bows', 'Arcs'],
  crossbow: ['Crossbows', 'Arbalètes'], wand: ['Wands', 'Baguettes'], sceptre: ['Sceptres', 'Sceptres'],
  staff: ['Staves', 'Bâtons'], talisman: ['Talismans', 'Talismans'], dagger: ['Daggers', 'Dagues'], claw: ['Claws', 'Griffes'],
  flail: ['Flails', "Fléaux d'armes"], charm: ['Charms', 'Charmes'], life_flask: ['Life Flasks', 'Flacons de Vie'],
  mana_flask: ['Mana Flasks', 'Flacons de Mana'], jewel: ['Jewels', 'Joyaux'], skill_gem: ['Skill Gems', "Gemmes d'aptitude"],
  support_gem: ['Support Gems', 'Gemmes de soutien'], spirit_gem: ['Spirit Gems', "Gemmes d'Esprit"],
  currency: ['Stackable Currency', 'Objets monétaires empilables', 'Objets monétaires'], waystone: ['Waystones', 'Pierres de téléportation'],
};

test('toutes les classes du contrat, dans les deux langues', () => {
  const contract = readFileSync(new URL('../docs/CONTRAT-OBJET.md', import.meta.url), 'utf8');
  const section = contract.split('### Classes')[1].split('###')[0];
  assert.deepEqual([...section.matchAll(/`(\w+)`/g)].map((m) => m[1]).sort(), Object.keys(CLASSES).sort());
  for (const [id, [english, ...french]] of Object.entries(CLASSES)) {
    assert.equal(parse(CLASS.en + english).itemClass, id);
    for (const label of french) assert.equal(parse(CLASS.fr + label).itemClass, id, label);
  }
});

const PROPERTIES = [
  ['armour', [1157], 'Armour: 1157', 'Armure: 1157'],
  ['evasion', [245], 'Evasion Rating: 245 (augmented)', "Score d'Évasion: 245 (augmented)"],
  ['energy_shield', [76], 'Energy Shield: 76', "Bouclier d'énergie: 76"],
  ['ward', [50], 'Runic Ward: 50', 'Sauvegarde runique: 50'],
  ['block', [25], 'Block chance: 25%', 'Chances de Blocage: 25%'],
  ['spirit', [100], 'Spirit: 100', 'Esprit: 100'],
  ['phys_damage', [49, 73], 'Physical Damage: 49-73', 'Dégâts Physiques: 49-73'],
  ['fire_damage', [5, 9], 'Fire Damage: 5-9', 'Dégâts de Feu: 5-9'],
  ['cold_damage', [5, 9], 'Cold Damage: 5-9', 'Dégâts de Froid: 5-9'],
  ['lightning_damage', [1, 20], 'Lightning Damage: 1-20', 'Dégâts de Foudre: 1-20'],
  ['chaos_damage', [5, 9], 'Chaos Damage: 5-9', 'Dégâts de Chaos: 5-9'],
  ['elemental_damage', [5, 9, 1, 20], 'Elemental Damage: 5-9 (augmented), 1-20 (augmented)', 'Dégâts Élémentaires: 5-9 (augmented), 1-20 (augmented)'],
  ['crit_chance', [5], 'Critical Hit Chance: 5.00%', 'Chances de Touche critique: 5,00%'],
  ['attacks_per_second', [1.15], 'Attacks per Second: 1.15', 'Attaques par seconde: 1,15'],
  ['reload_time', [0.8], 'Reload Time: 0.80', 'Temps de Rechargement: 0,80'],
  ['sockets', [3], 'Sockets: S S S', 'Châsses: S S S'],
  ['stack', [3, 20], 'Stack Size: 3/20', "Taille de l'ensemble: 3/20"],
  ['gem_level', [12], 'Level: 12 (Max)', 'Niveau: 12 (Max)'],
  ['other', [2], 'Charm Slots: 2', 'Emplacements de charme: 2'],
];

test('propriétés du contrat', () => {
  for (const [id, values, ...raws] of PROPERTIES) {
    for (const [i, raw] of raws.entries()) {
      const lang = i ? 'fr' : 'en';
      const found = parse(text(`${RARITY[lang]}Rare`, 'Nom', 'Base', SEP, raw, SEP, LEVEL[lang]));
      assert.deepEqual(found.properties, [{ id, values, raw }]);
    }
  }
  const odd = parse(text('Rarity: Rare', 'Name', 'Base', SEP, 'Armour: lots', SEP, 'Item Level: 1'));
  assert.deepEqual(odd.properties, [{ id: 'other', values: [], raw: 'Armour: lots' }]);
});

test('prérequis : formes nouvelle et ancienne', () => {
  const requires = (...lines) => parse(text(...lines)).requires;
  assert.deepEqual(requires('Rarity: Rare', SEP, 'Requires: Level 70, 51 (unmet) Dex, 52 Int (unmet)'), { level: 70, str: null, dex: 51, int: 52 });
  assert.deepEqual(requires('Rarity: Rare', SEP, 'Requirements:', 'Level: 21 (unmet)', 'Str: 10'), { level: 21, str: 10, dex: null, int: null });
  assert.deepEqual(requires('Rareté: Rare', SEP, 'Prérequis : Niveau 51, 59 For, 42 Dex'), { level: 51, str: 59, dex: 42, int: null });
  assert.deepEqual(requires('Rareté: Rare', SEP, 'Prérequis:', 'Niveau: 21', 'For: 10'), { level: 21, str: 10, dex: null, int: null });
  const partial = parse(text('Rarity: Rare', SEP, 'Requires: Level 8, Monk'));
  assert.deepEqual([partial.requires.level, partial.notes], [8, ['Requires: Level 8, Monk']]);
});

// ---- Origine des lignes, notes ----

test('kind : suffixes et en-têtes détaillés', () => {
  const { lines } = itemWith('en', 'Rings', '{ Implicit Modifier }', '+10 to Strength',
    '{ Prefix Modifier "Implicit Rune" (Tier: 4) — Life }', '+10(8-12) to maximum Life (crafted)', 'Adds 1(1-2) to 4(3-5) Cold damage to Attacks',
    '{ Unique Modifier — Defences }', '+5 to Armour (fractured) (desecrated)', SEP, '+5 to Spirit (enchant)', '+6 to Spirit');
  assert.deepEqual(lines.map((l) => l.kind), ['implicit', 'explicit', 'explicit', 'explicit', 'enchant', 'explicit']);
  assert.ok(lines.every((l) => l.known));
  assert.deepEqual(lines[2].stats, [{ id: 'add_cold', value: 2.5, range: [1, 4] }]);
});

test("mode d'emploi, rappels entre parenthèses et textes non équipables en notes", () => {
  const jewel = parse(text('Item Class: Jewels', 'Rarity: Rare', 'A', 'Ruby', SEP, 'Item Level: 5', SEP, '10% increased Fire Damage',
    '(Reminder text', 'on two lines)', 'Strange effect', SEP, 'Place into an allocated Jewel Socket on the Passive Skill Tree.', 'Second line.'));
  assert.deepEqual(jewel.lines.map((l) => l.known), [true, false]);
  assert.equal(jewel.notes.length, 4);
  const gem = parse(text('Item Class: Skill Gems', 'Rarity: Gem', 'Fireball', SEP, 'Spell, Fire', 'Level: 5', 'Cast Time: 1.20 sec', SEP,
    'Requires: Level 14, 30 Int', SEP, 'Launches a ball of fire.'));
  assert.deepEqual([gem.rarity, gem.base, gem.name, gem.lines.length], ['gem', 'Fireball', null, 0]);
  assert.deepEqual(gem.properties.map((p) => p.id), ['gem_level', 'other']);
  assert.deepEqual(gem.notes, ['Spell, Fire', 'Launches a ball of fire.']);
  const orb = parse(text("Classe d'objet: Objets monétaires empilables", 'Rareté: Objet monétaire', 'Orbe', SEP, "Taille de l'ensemble: 1/10", SEP, 'Améliore un objet'));
  assert.deepEqual([orb.rarity, orb.itemClass, orb.notes], ['currency', 'currency', ['Améliore un objet']]);
});

test("objet inutilisable par le personnage : l'avertissement ne devient pas le nom", () => {
  const found = parse(text('Item Class: Rings', 'Rarity: Rare', 'You cannot use this item. Its stats will be ignored', SEP,
    'Grim Loop', 'Ruby Ring', SEP, 'Item Level: 14', SEP, 'Odd effect'));
  assert.deepEqual([found.name, found.base, found.notes.length, found.lines.length], ['Grim Loop', 'Ruby Ring', 1, 1]);
  const french = parse(text("Classe d'objet: Bagues", 'Rareté: Rare', 'Vous ne pouvez pas utiliser cet objet ; ses stats sont ignorées.', SEP,
    'Boucle sinistre', 'Bague en rubis', SEP, "Niveau de l'objet: 14"));
  assert.deepEqual([french.name, french.base, french.notes.length], ['Boucle sinistre', 'Bague en rubis', 1]);
});

// ---- Rien ne disparaît ----

const STRUCTURE = [/^-+$/, /^\{.*\}$/, /^(item class|classe d'objet) ?:/i, /^(rarity|raret[ée]) ?:/i, /^(item level|niveau de l'objet) ?: ?\d+$/i,
  /^(quality|qualit[ée]) ?: ?\+?\d+%/i, /^(requires|prérequis) ?: ?(level|niveau) \d+(, \d+ \p{L}+)*$/iu, /^(corrupted|corrompu|unidentified|non identifié)$/i];

const assertNothingLost = (source) => {
  const found = parse(source);
  const kept = [found.name, found.base, ...found.notes, ...found.properties.map((p) => p.raw), ...found.lines.map((l) => l.raw)];
  for (const raw of source.split(/\r\n|\n/)) {
    if (!raw.trim() || STRUCTURE.some((s) => s.test(raw.trim()))) continue;
    const index = kept.indexOf(raw);
    assert.notEqual(index, -1, `ligne perdue : ${raw}`);
    kept.splice(index, 1);
  }
  assert.deepEqual(kept.filter(Boolean), [], 'ligne en double');
};

test('rien ne disparaît : toutes les fixtures', () => {
  for (const source of [...Object.values(en), ...Object.values(fr)]) assertNothingLost(source);
  for (const source of Object.values(en)) assertNothingLost(source.replace('Item Level', 'Something'));
});

test('rien ne disparaît : lignes ajoutées partout', () => {
  const extras = ['Etrange', 'Etrange: 4', 'Etrange (implicit)', 'Note: ~price 1 exalted', 'Mirrored', '(ouvert', 'Right click to use', 'y'.repeat(900)];
  for (const source of [...Object.values(en), ...Object.values(fr)]) {
    const rows = source.split('\r\n');
    for (let at = 2; at <= rows.length; at += 1) {
      for (const extra of extras) assertNothingLost([...rows.slice(0, at), extra, ...rows.slice(at)].join('\n'));
    }
  }
});

// ---- Tolérances, robustesse, vitesse ----

test("tolérances d'écriture", () => {
  const same = (raw, id, value, lang = 'fr') => assert.deepEqual(line(lang, raw).stats, [{ id, value }], JSON.stringify(raw));
  for (const space of ['\u00a0', '\u202f', ' ']) {
    same(`+20${space}% à la Résistance au${space}feu`, 'res_fire', 20);
    assert.equal(parse(`Rareté${space}: Rare\n${SEP}\nNiveau de l’objet${space}: 71`).itemLevel, 71);
  }
  same('+30 d’Esprit', 'spirit', 30);
  same('+20 DE VIE MAXIMALE', 'life', 20);
  same('+20% a la Resistance au feu', 'res_fire', 20);
  same('+20 de Dextérité'.normalize('NFD'), 'dex', 20);
  same('2,4 de Vie Régénérée par seconde', 'life_regen', 2.4);
  same('+1,200 to Accuracy Rating', 'accuracy', 1200, 'en');
  same('−20% to Fire Resistance', 'res_fire', -20, 'en');
  for (const source of [...Object.values(en), ...Object.values(fr)]) {
    assert.deepEqual(parseItem(source.replaceAll('\r\n', '\n')), parseItem(source));
    assert.deepEqual(parseItem(`\ufeff\r\n${source}\r\n\r\n`), parseItem(source));
  }
});

test('textes tronqués ou aléatoires : jamais d’exception', () => {
  const sources = [...Object.values(en), ...Object.values(fr)];
  for (const source of sources) {
    for (let i = 0; i <= source.length; i += 1) { parseItem(source.slice(0, i)); parseItem(source.slice(i)); }
  }
  let seed = 42;
  const random = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
  const pieces = [...sources.flatMap((s) => s.split('\r\n')), '\n', '\r', ':', '(', ')', '{', '}', '%', '-', '+', '9'.repeat(400), '\ud800', '\0', 'é', ' '];
  for (let i = 0; i < 3000; i += 1) {
    let source = random(2) ? 'Rarity: Rare\n' : '';
    for (let n = random(20); n > 0; n -= 1) source += pieces[random(pieces.length)] + (random(3) ? '\n' : '');
    const result = parseItem(source);
    assert.ok(result.ok ? result.item : ['empty', 'not_item'].includes(result.reason));
  }
  for (const value of [42, {}, [], true]) assert.equal(parseItem(value).ok, false);
});

// Le budget visé est de 50 ms ; une machine d'intégration chargée est plusieurs fois plus lente.
// Le test cherche une explosion du temps de calcul, qui se compterait en secondes.
test('32 768 caractères : pas d’explosion du temps de calcul', () => {
  const start = `Item Class: Rings\nRarity: Rare\nA\nB\n${SEP}\nItem Level: 1\n${SEP}\n`;
  for (const piece of ['x', '1', ' ', '(', ')', '1,', '1(', '+20% to Fire Resistance\n', 'a\n', '(\n', '{\n', '\n', `a\n${SEP}\n`, '1-1 ', 'a: 1\n', ' (rune)', '\u0301']) {
    const source = (start + piece.repeat(32768)).slice(0, 32768);
    parseItem(source);
    // Le plus rapide de trois essais : on mesure l'analyse, pas la charge de la machine.
    const times = [0, 1, 2].map(() => { const t = performance.now(); parseItem(source); return performance.now() - t; });
    assert.ok(Math.min(...times) < 500, `${JSON.stringify(piece)} : ${times}`);
  }
});
