import test from 'node:test';
import assert from 'node:assert/strict';
import { slotsFor, wear, restoreGear } from '../ui/item/gear.js';

const make = (itemClass, name = itemClass) => ({
  lang: 'fr', rarity: 'rare', itemClass, classText: '', name, base: '', identified: true, corrupted: false,
  quality: null, itemLevel: 10, requires: { level: null, str: null, dex: null, int: null },
  properties: [], lines: [], notes: [],
});
const names = (gear) => Object.fromEntries(Object.entries(gear).map(([slot, item]) => [slot, item.name]));

test('emplacements de chaque classe', () => {
  const expected = {
    helmet: ['helmet'], body: ['body'], gloves: ['gloves'], boots: ['boots'], belt: ['belt'], amulet: ['amulet'],
    ring: ['ring1', 'ring2'],
  };
  for (const c of ['mace1', 'sword1', 'axe1', 'dagger', 'claw', 'flail', 'spear', 'wand', 'sceptre']) expected[c] = ['main', 'off'];
  for (const c of ['mace2', 'sword2', 'axe2', 'quarterstaff', 'bow', 'crossbow', 'staff', 'talisman']) expected[c] = ['main'];
  for (const c of ['shield', 'buckler', 'focus', 'quiver']) expected[c] = ['off'];
  for (const c of ['charm', 'life_flask', 'mana_flask', 'jewel', 'skill_gem', 'support_gem', 'spirit_gem', 'currency', 'waystone', null, 'toString']) expected[c] = [];
  for (const [c, slots] of Object.entries(expected)) assert.deepEqual(slotsFor(make(c)), slots, c);
  for (const bad of [null, undefined, 3, 'ring', [], {}]) assert.deepEqual(slotsFor(bad), []);
});

test('porter un objet ne modifie pas l’équipement reçu', () => {
  const before = Object.freeze({ helmet: make('helmet', 'ancien') });
  assert.deepEqual(names(wear(before, 'helmet', make('helmet', 'neuf'))), { helmet: 'neuf' });
  assert.deepEqual(names(before), { helmet: 'ancien' });
  assert.deepEqual(names(wear({ ring1: make('ring', 'a') }, 'ring2', make('ring', 'b'))), { ring1: 'a', ring2: 'b' });
});

test('emplacement ou objet qui ne convient pas : rien ne change', () => {
  const gear = { helmet: make('helmet') };
  assert.deepEqual(wear(gear, 'boots', make('helmet')), gear);
  assert.deepEqual(wear(gear, '__proto__', make('helmet')), gear);
  assert.deepEqual(wear(gear, 'helmet', null), gear);
  assert.deepEqual(wear(null, 'helmet', null), {});
});

test('deux mains : l’arme et la main secondaire s’excluent', () => {
  const shielded = { main: make('mace1'), off: make('shield') };
  assert.deepEqual(names(wear(shielded, 'main', make('mace2'))), { main: 'mace2' });
  assert.deepEqual(names(wear(shielded, 'main', make('sword1'))), { main: 'sword1', off: 'shield' });
  for (const off of ['shield', 'buckler', 'focus']) {
    assert.deepEqual(names(wear({ main: make('staff') }, 'off', make(off))), { off });
  }
  assert.deepEqual(names(wear({ main: make('mace2') }, 'off', make('mace1'))), { off: 'mace1' });
});

test('arc et carquois vont ensemble, et seulement ensemble', () => {
  assert.deepEqual(names(wear({ off: make('quiver') }, 'main', make('bow'))), { main: 'bow', off: 'quiver' });
  assert.deepEqual(names(wear({ main: make('bow') }, 'off', make('quiver'))), { main: 'bow', off: 'quiver' });
  assert.deepEqual(names(wear({ off: make('shield') }, 'main', make('bow'))), { main: 'bow' });
  assert.deepEqual(names(wear({ main: make('bow') }, 'off', make('shield'))), { off: 'shield' });
  assert.deepEqual(names(wear({ off: make('quiver') }, 'main', make('crossbow'))), { main: 'crossbow' });
});

test('stockage abîmé : seuls les objets utilisables sont gardés', () => {
  for (const bad of [null, undefined, 'x', 4, true, [], {}, [make('ring')]]) assert.deepEqual(restoreGear(bad), {});
  const good = make('ring', 'bon');
  assert.deepEqual(restoreGear({
    ring1: good, ring2: make('boots'), inconnu: make('ring'), helmet: null, gloves: 'texte',
    boots: { itemClass: 'boots' }, body: { ...make('body'), lines: [null] },
    belt: { ...make('belt'), properties: [{ id: 'armour' }] },
    amulet: { ...make('amulet'), lines: [{ raw: 'x', stats: 'non' }] },
  }), { ring1: good });
  assert.deepEqual(names(restoreGear({ main: make('mace2'), off: make('shield') })), { main: 'mace2' });
  const gear = { main: make('bow'), off: make('quiver'), ring2: good };
  assert.deepEqual(restoreGear(JSON.parse(JSON.stringify(gear))), gear);
});
