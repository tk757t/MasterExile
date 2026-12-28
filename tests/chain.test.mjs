import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { judge } from '../ui/item/verdict.js';
import { parseItem } from '../ui/item/parser.js';
import { nextStep } from '../ui/item/next.js';

const { profiles } = JSON.parse(readFileSync(new URL('../ui/data/profiles.json', import.meta.url)));

// Chaîne complète, avec des textes fabriqués : les cas trouvés à la relecture de la phase 1.
const read = (...rows) => {
  const r = parseItem(rows.join('\n'));
  assert.ok(r.ok);
  return r.item;
};
const sep = '--------';
const helmet = (...rows) => read('Item Class: Helmets', 'Rarity: Rare', 'A', 'B', sep, ...rows);
const survival = profiles.find((p) => p.id === 'survival');
const against = (item, slot, worn, player, profile = survival) => judge({ item, gear: { [slot]: worn }, profile, player });

test('relecture : une valeur avec séparateur de milliers est bien lue', () => {
  const worn = helmet('Armour: 900', sep, 'Item Level: 50');
  for (const value of ['1 234', '1,234', '1.234', '1\u202f234', '1234']) {
    assert.equal(against(helmet(`Armour: ${value} (augmented)`, sep, 'Item Level: 50'), 'helmet', worn).verdict, 'better', value);
  }
});

test('relecture : ce qui n’est pas compris avant le niveau d’objet empêche de juger', () => {
  const plain = helmet('Armour: 90', sep, 'Item Level: 50');
  for (const row of ['Mystery: 30%', 'Cannot be Frozen', 'Grants Skill: Level 18 Firebolt']) {
    const odd = helmet('Armour: 90', row, sep, 'Item Level: 50');
    assert.ok(against(plain, 'helmet', odd).unknown.some((u) => u.code === 'worn_unknown_line'), row);
    assert.ok(against(odd, 'helmet', plain).unknown.some((u) => u.code === 'unknown_line'), row);
    const better = helmet('Armour: 900', row, sep, 'Item Level: 50');
    assert.equal(against(better, 'helmet', odd).verdict, 'better', 'ligne identique des deux côtés');
  }
});

test('relecture : rareté illisible de l’objet porté', () => {
  const relic = read('Item Class: Helmets', 'Rarity: Relic', 'A', 'B', sep, 'Armour: 5', sep, 'Item Level: 50');
  assert.ok(against(helmet('Armour: 90', sep, 'Item Level: 5'), 'helmet', relic).unknown.some((u) => u.code === 'unknown_rarity'));
});

test('relecture : temps de rechargement différents', () => {
  const crossbow = (reload) => read('Item Class: Crossbows', 'Rarity: Rare', 'A', 'B', sep, 'Physical Damage: 20-40',
    'Attacks per Second: 1.60', `Reload Time: ${reload}`, sep, 'Item Level: 9');
  assert.ok(against(crossbow('0.70'), 'main', crossbow('1.80')).unknown.some((u) => u.code === 'reload'));
});

test('relecture : résistance maximale inutile sous 75 %', () => {
  const amulet = (row) => read('Item Class: Amulets', 'Rarity: Rare', 'A', 'B', sep, 'Item Level: 9', sep, row);
  const [max, fire] = [amulet('+2% to Maximum Fire Resistance'), amulet('+14% to Fire Resistance')];
  assert.equal(against(max, 'amulet', fire, { resistances: { fire: 20 } }).verdict, 'worse');
  const full = { resistances: { fire: 100, cold: 75, lightning: 80 } };
  assert.equal(against(max, 'amulet', fire, full).verdict, 'better');
});

test('relecture : relire un anneau déjà porté ne conseille pas de remplacer l’autre', () => {
  const ring = (life) => read('Item Class: Rings', 'Rarity: Rare', 'A', 'B', sep, 'Item Level: 9', sep, `+${life} to maximum Life`);
  const r = judge({ item: ring(90), gear: { ring1: ring(90), ring2: ring(5) }, profile: survival });
  assert.deepEqual([r.verdict, r.already, r.slot], ['equal', true, 'ring1']);
});

test('relecture : carquois face à un bouclier, classe inconnue, écarts non comptés, petit écart', () => {
  const off = (cls) => read(`Item Class: ${cls}`, 'Rarity: Rare', 'A', 'B', sep, 'Item Level: 9', sep, '+9 to maximum Life');
  assert.ok(against(off('Quivers'), 'off', off('Shields')).unknown.some((u) => u.code === 'off_type'));
  assert.deepEqual(judge({ item: off('Thingies'), gear: {}, profile: survival }).unknown, [{ code: 'unknown_class' }]);
  const mace = (max) => read('Item Class: One Hand Maces', 'Rarity: Rare', 'A', 'B', sep, `Physical Damage: 2-${max}`, 'Attacks per Second: 1.40', sep, 'Item Level: 9');
  const spells = against(mace(120), 'main', mace(12), null, profiles.find((p) => p.id === 'spells'));
  assert.equal(spells.verdict, 'equal');
  assert.equal(spells.ignored[0].id, 'dps_phys');
  assert.equal(against(helmet('Armour: 1550', sep, 'Item Level: 5'), 'helmet', helmet('Armour: 1500', sep, 'Item Level: 5')).verdict, 'equal');
});

test('relecture : jamais de conseil destructeur sur l’objet porté, même modifié', () => {
  const boots = (...rows) => read('Item Class: Boots', 'Rarity: Rare', 'Dusk Trail', 'Charmed Shoes', sep, 'Quality: +20%', 'Sockets: S', sep, 'Item Level: 71', sep, ...rows);
  const worn = boots('+45 to maximum Life', '+20% to Cold Resistance');
  for (const profile of profiles) {
    const item = boots('+12 to maximum Mana', '+20% to Cold Resistance');
    const result = judge({ item, gear: { boots: worn }, profile });
    assert.equal(result.changed, 'boots');
    assert.deepEqual([nextStep({ item, result }).action, nextStep({ item, result }).reason], ['keep', 'worn_changed'], profile.id);
  }
  const magic = (name, ...rows) => read('Item Class: Boots', 'Rarity: Magic', name, sep, 'Item Level: 9', sep, ...rows);
  const item = magic('Rawhide Boots of Ice', '+5% to Cold Resistance');
  const result = judge({ item, gear: { boots: magic('Healthy Rawhide Boots', '+40 to maximum Life') }, profile: survival });
  assert.equal(nextStep({ item, result }).action, 'keep');
});

test('relecture : un objet reflété ou sanctifié ne s’améliore pas', () => {
  for (const state of ['Mirrored', 'Sanctified', 'Corrupted']) {
    const item = read('Item Class: Boots', 'Rarity: Rare', 'A', 'B', sep, 'Item Level: 71', sep, '+45 to maximum Life', sep, state);
    assert.equal(nextStep({ item, result: judge({ item, gear: { boots: item }, profile: survival }) }).action, 'keep', state);
  }
});
