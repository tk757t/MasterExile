// Les textes de gemmes de ce fichier sont FABRIQUÉS : leur forme est plausible, mais ils n'ont pas été copiés du jeu.
// Les formulations françaises n'ont pas été vérifiées en jeu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseItem } from '../ui/item/parser.js';
import { explainGem } from '../ui/item/gem.js';

const data = JSON.parse(readFileSync(new URL('../ui/data/gems.json', import.meta.url), 'utf8'));
const SEP = '--------';
const parse = (...lines) => {
  const result = parseItem(lines.join('\n'));
  assert.ok(result.ok);
  return result.item;
};
const raws = (result) => [...result.drawbacks.map((d) => d.raw), ...result.effects, ...result.rest];
const same = (a, b) => assert.deepEqual([...a].sort(), [...b].sort());
/** Une gemme de soutien inventée qui ne contient que ces lignes. */
const gem = (lang, ...notes) => ({ lang, rarity: 'gem', itemClass: 'support_gem', name: null, base: 'Zzz', notes, lines: [], properties: [] });
const codes = (lang, line) => {
  const result = explainGem(gem(lang, 'Support', line), data);
  same(raws(result), ['Support', line]);
  return result.drawbacks.map((d) => d.code);
};

const EN = ['Item Class: Support Gems', 'Rarity: Gem', 'Controlled Destruction', SEP, 'Support, Spell', 'Level: 1', 'Cost Multiplier: 130%', SEP,
  'Requires: Level 8, 5 Int', SEP, 'Supports Spells that Hit, boosting their damage but preventing them from dealing Critical Hits.', SEP,
  'Supported Skills deal more Spell Damage', 'Supported Skills cannot deal Critical Hits', SEP,
  'This is a Support Gem. It does not grant a bonus to your character, but to skills in sockets connected to it.',
  'Place into a Skill Gem Socket. Right click to remove from a socket.'];
const FR = ["Classe d'objet: Gemmes de soutien", 'Rareté: Gemme', 'Destruction maîtrisée', SEP, 'Soutien, Sort', 'Niveau: 1', 'Multiplicateur de coût : 130 %', SEP,
  "Modifie les Sorts qui Touchent, leur octroyant davantage de dégâts, mais les empêchant d'infliger des Touches critiques.", SEP,
  'Les Aptitudes modifiées infligent davantage de Dégâts de Sort', 'Les Aptitudes modifiées ne peuvent pas infliger de Touches critiques', SEP,
  'Ceci est une Gemme de soutien. Elle ne peut pas être utilisée seule.', 'Placez-la dans une châsse de gemme. Clic droit pour la retirer.'];

for (const [lang, text, cost] of [['en', EN, 'Cost Multiplier: 130%'], ['fr', FR, 'Multiplicateur de coût : 130 %']]) {
  test(`gemme connue, en ${lang}`, () => {
    const item = parse(...text);
    const result = explainGem(item, data);
    assert.equal(result.name, text[2]);
    assert.equal(result.type, 'support');
    assert.equal(result.known.id, 'controlled_destruction');
    same(result.drawbacks.map((d) => d.code), ['cost', 'cannot', 'cannot']);
    assert.equal(result.drawbacks.find((d) => d.code === 'cost').raw, cost);
    assert.equal(result.effects.length, 1);
    for (const help of text.slice(-2)) assert.ok(result.rest.includes(help), help);
    assert.deepEqual(result.pitfalls, ['same_family', 'attributes', 'cost']);
    same(raws(result), [...item.notes, ...item.lines.map((l) => l.raw), ...item.properties.map((p) => p.raw)]);
  });
}

test('gemme inconnue : aucune fiche, seulement son propre texte', () => {
  const result = explainGem(gem('en', 'Support', 'Supported Skills deal 20% less Damage', 'Supported Skills Chain'), data);
  assert.equal(result.known, null);
  assert.deepEqual(result.drawbacks, [{ raw: 'Supported Skills deal 20% less Damage', code: 'less' }]);
  assert.deepEqual(result.effects, ['Supported Skills Chain']);
  assert.deepEqual(result.rest, ['Support']);
  assert.equal(explainGem({ ...gem('en'), base: 'Brutality' }, data).known, null, 'un nom proche ne suffit pas');
});

test('gemme sans inconvénient', () => {
  const result = explainGem(parse('Item Class: Skill Gems', 'Rarity: Gem', 'Zzz Bolt', SEP, 'Spell, Fire', 'Level: 5', 'Cost: 12 Mana', SEP,
    'Launches a ball of fire.', SEP, 'Deals 10 to 20 Fire Damage'), data);
  assert.equal(result.type, 'skill');
  assert.deepEqual(result.drawbacks, []);
  assert.deepEqual(result.effects, ['Launches a ball of fire.', 'Deals 10 to 20 Fire Damage']);
  assert.deepEqual(result.pitfalls, []);
});

test("gemme d'Esprit : la règle sur l'Esprit est rappelée", () => {
  const result = explainGem({ ...gem('en', 'Buff', 'Reservation: 30 Spirit'), itemClass: 'spirit_gem' }, data);
  assert.equal(result.type, 'spirit');
  assert.deepEqual(result.drawbacks, [], 'la réservation de base est normale');
  assert.deepEqual(result.pitfalls, ['spirit']);
});

const DRAWBACKS = [
  ['en', 'less', 'Supported Skills deal 25% less Damage'],
  ['en', 'less', 'Supported Skills deal 25% less Damage with Hits against Enemies'],
  ['en', 'less', 'Supports any Skill that Hits, causing it to Gain Fire damage but deal less Cold and Lightning damage.'],
  ['en', 'less', 'Supported Skills have 30% less Cost and 20% less Damage'],
  ['en', 'less', 'Supported Skills have 20% less Cooldown Recovery Rate'],
  ['en', 'less', 'Enemies take 20% less Damage from Supported Skills'],
  ['en', 'reduced', 'Supported Skills have 15% reduced Attack Speed'],
  ['en', 'reduced', '20% reduced Cost Efficiency of Supported Skills'],
  ['en', 'cannot', 'Supported Skills cannot inflict Elemental Ailments'],
  ['en', 'cannot', 'Supported Skills can’t Chain'],
  ['en', 'cannot', 'It is unable to inflict Elemental Ailments'],
  ['en', 'cost', 'Cost Multiplier: 101%'],
  ['en', 'reservation', 'Additional Reservation: 40 Spirit'],
  ['en', 'reservation', 'Supported Skills reserve 15 additional Spirit'],
  ['en', 'only', 'Supported Skills only affect Allies'],
  ['en', 'instead', 'Supported Skills create a cloud instead'],
  ['en', 'instead', 'Supported Skills cost Life instead of Mana'],
  ['en', 'more', 'Supported Skills have 30% increased Cost'],
  ['en', 'more', 'Supported Skills cost 50% more Mana'],
  ['en', 'more', 'You take 20% increased Damage'],
  ['en', 'more', 'Supported Skills have 40% longer Cooldown'],
  ['en', 'more', 'Supported Skills have 50% more Cast Time'],
  ['en', 'more', '20% increased Reservation'],
  ['en', 'loses', 'Lose 5% of Life per second'],
  ['en', 'loses', 'Sacrifice 10% of maximum Life'],
  ['en', 'loses', 'Supported Skills deal no Damage'],
  ['en', 'loses', 'Supported Skills no longer deal Fire Damage'],
  ['fr', 'more', 'Les Aptitudes soutenues coûtent 50% de plus de Mana'],
  ['fr', 'more', '30% d\'Augmentation des Coûts'],
  ['fr', 'more', 'Vous subissez 20% d\'Augmentation des Dégâts'],
  ['fr', 'loses', 'Les Aptitudes soutenues n\'infligent aucun Dégât'],
  ['fr', 'cannot', 'Les Aptitudes soutenues ne peuvent infliger de Dégâts de Feu'],
  ['fr', 'less', 'Les Aptitudes modifiées infligent 25 % de Dégâts en moins'],
  ['fr', 'less', '25% de moins de Dégâts'],
  ['fr', 'less', 'En contrepartie, elle inflige moins de Dégâts de Froid et de Feu.'],
  ['fr', 'reduced', "15% de Réduction de la Vitesse d'attaque"],
  ['fr', 'cannot', "L'Aptitude modifiée ne peut pas infliger d'Altérations élémentaires"],
  ['fr', 'cannot', 'Les Aptitudes modifiées ne peuvent plus Ricocher'],
  ['fr', 'cost', 'Multiplicateur de coût: 120%'],
  ['fr', 'reservation', "Réservation supplémentaire : 40 d'Esprit"],
  ['fr', 'only', 'Affecte uniquement vos Alliés'],
  ['fr', 'only', 'Affecte seulement vos Alliés'],
];
for (const [lang, code, line] of DRAWBACKS) test(`inconvénient ${code} : ${line}`, () => assert.deepEqual(codes(lang, line), [code]));

const HARMLESS = [
  ['en', 'Supported Skills have 20% reduced Cost'],
  ['en', 'Supported Skills have 20% less Mana Cost'],
  ['en', 'You take 10% less Damage taken from Hits'],
  ['en', '10% less Damage taken while Channelling'],
  ['en', 'Enemies in the area deal 10% less Damage'],
  ['en', 'Supported Skills have 20% reduced Cooldown'],
  ['en', 'Supported Skills cannot be Evaded'],
  ['en', 'Enemies cannot Regenerate Life'],
  ['en', 'Cost Multiplier: 100%'],
  ['en', 'Cost Multiplier: 80%'],
  ['en', 'Regardless of the target, Supported Skills Pierce'],
  ['fr', '20% de Réduction du Coût en Mana'],
  ['fr', '10% de moins de Dégâts subis'],
  ['fr', 'Les Ennemis infligent 10% de moins de Dégâts'],
  ['fr', "Tire au moins 3 Projectiles"],
  ['fr', 'Multiplicateur de coût : 100 %'],
];
for (const [lang, line] of HARMLESS) test(`pas un inconvénient : ${line}`, () => assert.deepEqual(codes(lang, line), []));

test("modes d'emploi et rappels entre parenthèses : dans rest", () => {
  const help = ['Place into an empty Skill slot. You cannot do this in combat.', 'This is a Support Gem. It does nothing alone.',
    'Right click to remove from a socket.', '(Frozen enemies', 'cannot act)', '(Shock is only one of the ailments)'];
  const result = explainGem(gem('en', 'Support', ...help), data);
  assert.deepEqual(result.rest, ['Support', ...help]);
  assert.deepEqual([result.drawbacks, result.effects], [[], []]);
});

test('une parenthèse jamais fermée ne cache pas un inconvénient', () => {
  const result = explainGem(gem('en', 'Support', '(Something', 'Supported Skills cannot Chain'), data);
  assert.deepEqual(result.drawbacks.map((d) => d.code), ['cannot']);
});

test('texte vide', () => {
  const result = explainGem(parse('Item Class: Support Gems', 'Rarity: Gem'), data);
  assert.deepEqual(result, { name: null, type: 'support', known: null, drawbacks: [], effects: [], rest: [], pitfalls: ['same_family', 'attributes'] });
});

test('données hostiles : jamais une exception', () => {
  const bad = [undefined, null, 0, '', 'x', [], {}, { notes: 'x', lines: {}, properties: 3 }, { itemClass: '__proto__', lang: 'zz', base: 4, name: {} },
    { ...gem('en'), notes: [null, 3, {}, ''], lines: [null, {}, { raw: 3 }], properties: [undefined, { id: 'other' }] }];
  const badData = [undefined, null, 1, {}, { gems: {}, rules: [] }, { gems: [null, 1, {}, { names: null }, { names: { en: 4, fr: null } }], rules: null }, data];
  for (const item of bad) for (const d of badData) assert.ok(Array.isArray(explainGem(item, d).rest));
  assert.equal(explainGem(gem('en'), { rules: null }).pitfalls.length, 0);
  assert.equal(explainGem({ ...gem('en'), base: null }, { gems: [{ id: 'a', names: { fr: null, en: '' } }] }).known, null);
  const start = performance.now();
  for (const piece of ['less ', '(', 'reduced a ', ', ', 'enemies ', '1', 'cost ', 'reserves ', 'moins de ']) {
    for (const size of [990, 32000]) {
      const line = piece.repeat(Math.floor(size / piece.length));
      assert.equal(raws(explainGem(gem('en', ...Array(30).fill(line)), data)).length, 30);
    }
  }
  explainGem(gem('en', ...Array(16000).fill('(')), data);
  assert.ok(performance.now() - start < 2000, 'pas de ligne qui bloque');
});

test('gems.json : version, sources https et règles', () => {
  assert.match(data.gameVersion, /^\d+\.\d+\.\d+$/);
  assert.match(data.checked, /^\d{4}-\d{2}-\d{2}$/);
  for (const url of Object.values(data.sources)) assert.equal(new URL(url).protocol, 'https:');
  assert.deepEqual(Object.keys(data.rules).sort(), ['attributes', 'cost', 'same_family', 'spirit']);
  for (const [code, rule] of Object.entries(data.rules)) {
    assert.ok(Object.hasOwn(data.sources, rule.source), code);
    for (const lang of ['fr', 'en']) assert.ok(rule[lang].trim() && rule[lang].length <= 200, `${code}.${lang}`);
  }
});

test('gems.json : fiches complètes, courtes, sans doublon', () => {
  const unique = (list) => assert.equal(new Set(list).size, list.length);
  unique(data.gems.map((g) => g.id));
  unique(data.gems.map((g) => g.names.en));
  unique(data.gems.map((g) => g.names.fr).filter(Boolean));
  for (const g of data.gems) {
    assert.ok(Object.hasOwn(data.sources, g.source), g.id);
    assert.ok(g.names.en.trim(), g.id);
    assert.ok(g.names.fr === null || g.names.fr.trim(), g.id);
    for (const part of ['what', 'drawback', 'mistake']) {
      for (const lang of ['fr', 'en']) assert.ok(g[part][lang].trim() && g[part][lang].length <= 200, `${g.id}.${part}.${lang}`);
    }
    for (const lang of ['fr', 'en']) {
      if (g.names[lang]) assert.equal(explainGem({ ...gem(lang), base: g.names[lang] }, data).known, g);
    }
  }
});
