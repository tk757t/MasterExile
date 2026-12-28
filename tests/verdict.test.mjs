import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { judge, UNITS } from '../ui/item/verdict.js';

const load = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url)));
const statIds = load('../ui/data/stats.json').stats.map((s) => s.id);
const { profiles } = load('../ui/data/profiles.json');

const line = (id, value, extra = {}) => ({ raw: `${id} ${value}`, kind: 'explicit', known: true, local: false, stats: [{ id, value }], ...extra });
const local = (id, value) => line(id, value, { local: true });
const mystery = (raw) => ({ raw, kind: 'explicit', known: false, local: false, stats: [] });
const prop = (id, ...values) => ({ id, values, raw: `${id}: ${values.join('-')}` });
const make = (itemClass, lines = [], extra = {}) => ({
  lang: 'fr', rarity: 'rare', itemClass, classText: '', name: 'Test', base: '', identified: true, corrupted: false,
  quality: null, itemLevel: 10, requires: { level: null, str: null, dex: null, int: null },
  properties: [], lines, notes: [], ...extra,
});
const weapon = (itemClass, damage, aps, extra = [], lines = []) =>
  make(itemClass, lines, { properties: [prop('phys_damage', damage, damage), prop('attacks_per_second', aps), ...extra] });

const profile = { id: 'test', weights: { life: 3, res_fire: 3, res_cold: 3, res_lightning: 3, str: 2, dex: 2, int: 2, armour: 2, energy_shield: 2, block: 2, spirit: 2, move_speed: 4, dps_phys: 5, dps_elemental: 5, add_chaos: 3, crit_chance_add: 2 } };
const run = (item, gear, more = {}) => judge({ item, gear, profile, player: null, ...more });
const codes = (r) => r.unknown.map((u) => u.code);
const detail = (r, id) => r.details.find((d) => d.id === id);
const helmet = (...lines) => make('helmet', lines);

test('mieux, moins bien, équivalent', () => {
  const gear = { helmet: helmet(line('life', 30)) };
  const better = run(helmet(line('life', 90)), gear);
  assert.equal(better.verdict, 'better');
  assert.equal(better.slot, 'helmet');
  assert.deepEqual(better.unknown, []);
  assert.deepEqual(better.others, []);
  assert.deepEqual(better.details, [{ id: 'life', before: 30, after: 90, delta: 60, weight: 3, impact: 6 }]);
  assert.deepEqual(better.reasons, [{ id: 'life', delta: 60, impact: 6 }]);
  assert.equal(run(helmet(), gear).verdict, 'worse');
  assert.equal(run(helmet(line('life', 32)), gear).verdict, 'equal');
});

test('objet identique : équivalent, sans raison', () => {
  for (const item of [helmet(line('life', 37), line('res_all', 11)), helmet(), weapon('bow', 33, 1.15)]) {
    const r = run(structuredClone(item), { [item.itemClass === 'bow' ? 'main' : 'helmet']: item });
    assert.equal(r.verdict, 'equal');
    assert.deepEqual(r.reasons, []);
  }
});

test('petit écart : équivalent s’il est aussi petit par rapport aux objets', () => {
  assert.equal(run(helmet(line('life', 5)), { helmet: helmet() }).verdict, 'better');
  assert.equal(run(helmet(line('life', 105)), { helmet: helmet(line('life', 100)) }).verdict, 'equal');
});

test('inverser les objets inverse le verdict et les impacts', () => {
  const opposite = { better: 'worse', worse: 'better', equal: 'equal' };
  const pairs = [
    [helmet(line('life', 40)), helmet(line('res_all', 13), line('str', 7)), 'helmet'],
    [helmet(line('life', 40)), helmet(line('life', 41)), 'helmet'],
    [weapon('mace2', 40, 1.1), weapon('mace2', 30, 1.35, [prop('fire_damage', 5, 11)]), 'main'],
    [weapon('mace2', 40, 1.1), weapon('mace2', 200, 1.1), 'main'],
  ];
  for (const [a, b, slot] of pairs) {
    const go = run(a, { [slot]: b });
    const back = run(b, { [slot]: a });
    assert.equal(back.verdict, opposite[go.verdict]);
    assert.deepEqual(back.details.map((d) => -d.impact), go.details.map((d) => d.impact));
  }
});

test('trois raisons au plus, de la plus forte à la plus faible', () => {
  const r = run(helmet(line('life', 60), line('str', 5), line('res_cold', 12)), { helmet: helmet(line('res_fire', 48)) });
  assert.deepEqual(r.reasons.map((x) => x.id), ['res_fire', 'life', 'res_cold']);
  assert.ok(r.reasons[0].impact < 0 && r.reasons[1].impact > 0);
  assert.equal(r.details.length, 4);
});

test('res_all et all_attributes sont répartis', () => {
  const r = run(helmet(line('res_all', 10), line('res_fire', 5), line('all_attributes', 4)), { helmet: helmet() });
  assert.deepEqual(Object.fromEntries(r.details.map((d) => [d.id, d.after])), { res_fire: 15, res_cold: 10, res_lightning: 10, str: 4, dex: 4, int: 4 });
});

test('propriétés d’armure : les lignes locales ne comptent pas deux fois', () => {
  const item = make('shield', [local('armour', 20), local('armour_inc', 50), local('block', 3), line('life', 10)], {
    properties: [prop('armour', 120), prop('block', 26), prop('ward', 9)],
  });
  const r = run(item, { off: make('shield') });
  assert.equal(detail(r, 'armour').after, 120);
  assert.equal(detail(r, 'block').after, 26);
  assert.equal(detail(r, 'armour_inc'), undefined);
  assert.equal(detail(r, 'ward').after, 9);
  assert.equal(detail(r, 'ward').impact, 0);
  const lost = run(helmet(local('energy_shield', 15)), { helmet: helmet() });
  assert.equal(detail(lost, 'energy_shield').after, 15);
});

test('dégâts par seconde : moyenne × attaques, lignes locales non recomptées', () => {
  const item = make('mace2', [local('phys_inc', 40), local('attack_speed', 10), local('add_fire', 5), local('crit_chance_add', 1)], {
    properties: [prop('phys_damage', 10, 30), prop('elemental_damage', 2, 4, 6, 8), prop('fire_damage', 1, 3), prop('chaos_damage', 4, 6), prop('crit_chance', 6), prop('attacks_per_second', 1.5)],
  });
  const r = run(item, { main: weapon('mace2', 20, 1) });
  assert.deepEqual(Object.fromEntries(r.details.map((d) => [d.id, d.after])), { dps_phys: 30, dps_elemental: 18, add_chaos: 5, crit_chance_add: 6 });
  assert.equal(detail(r, 'dps_phys').before, 20);
});

test('le même gain de dégâts pèse plus sur une arme faible', () => {
  const gain = (from) => detail(run(weapon('bow', from + 10, 1), { main: weapon('bow', from, 1) }), 'dps_phys').impact;
  assert.ok(gain(15) > 5 * gain(300));
  assert.equal(run(weapon('bow', 25, 1), { main: weapon('bow', 15, 1) }).verdict, 'better');
  assert.equal(run(weapon('bow', 310, 1), { main: weapon('bow', 300, 1) }).verdict, 'equal');
});

test('attaques par seconde absentes : pas de dégâts par seconde, pas de verdict', () => {
  const half = make('bow', [], { properties: [prop('phys_damage', 10, 20)] });
  const other = make('bow', [], { properties: [prop('phys_damage', 10, 30)] });
  const r = run(half, { main: other });
  assert.deepEqual(r.details, []);
  assert.deepEqual(codes(r), ['unknown_line', 'worn_unknown_line']);
  assert.equal(r.unknown[0].raw, 'phys_damage: 10-20');
});

test('résistances : au-delà de 75 %, rien de plus', () => {
  const go = (after, fire, before = 10) => detail(run(helmet(line('res_fire', after)), { helmet: helmet(line('res_fire', before)) }, { player: { resistances: { fire } } }), 'res_fire');
  assert.deepEqual(go(34, 70), { id: 'res_fire', before: 10, after: 34, delta: 24, weight: 3, impact: 1.25, capped: true });
  assert.equal(go(34, 80).impact, 0);
  assert.equal(go(34, 20).impact, 6);
  assert.equal('capped' in go(34, 20), false);
  assert.equal(go(0, 90).impact, 0);
  assert.equal(go(0, 80, 17).impact, -3);
  for (const none of [null, undefined, NaN, '70']) assert.equal(go(34, none).impact, 6);
  assert.equal(run(helmet(line('res_fire', 40)), { helmet: helmet() }, { player: { resistances: { fire: 75 } } }).verdict, 'equal');
});

test('résistance négative : les points sous 0 comptent double, dans les deux sens', () => {
  const go = (id, have, before, after) => detail(run(helmet(line(id, after)), { helmet: helmet(line(id, before)) },
    { profile: { weights: { [id]: 3 } }, player: { resistances: { [id.slice(4)]: have } } }), id);
  for (const id of ['res_fire', 'res_cold', 'res_lightning', 'res_chaos']) {
    assert.equal(go(id, -30, 10, 34).impact, 12, id); // 24 points, tous sous 0
    assert.equal(go(id, -20, 10, 34).impact, 11, id); // 20 points doublés, 4 simples
    assert.equal(go(id, 0, 10, 34).impact, 6, id);
    assert.equal(go(id, 4, 34, 10).impact, -11, id); // l'échange inverse vaut exactement l'opposé
    assert.equal('capped' in go(id, -20, 10, 34), false);
  }
  // De -20 à 100 : 20 points doublés, 75 simples, le reste dépasse le plafond.
  assert.deepEqual(go('res_fire', -20, 0, 120), { id: 'res_fire', before: 0, after: 120, delta: 120, weight: 3, impact: 28.75, capped: true });
});

test('résistance négative : elle peut changer le verdict, le plafond aussi', () => {
  const swap = (fire) => run(helmet(line('res_fire', 20)), { helmet: helmet(line('life', 80)) }, { player: { resistances: { fire } } });
  assert.equal(swap(20).verdict, 'worse');
  assert.equal(swap(null).verdict, 'worse');
  assert.equal(swap(-20).verdict, 'better');
  assert.equal(swap(-20).reasons[0].id, 'res_fire');
  assert.deepEqual(swap(75).reasons.map((r) => r.id), ['life']);
});

test('inconnu : non équipable', () => {
  for (const item of [make('charm'), make('skill_gem'), null, undefined, 'x']) {
    const r = run(item, {});
    assert.equal(r.verdict, 'unknown');
    assert.equal(r.slot, null);
    assert.deepEqual(r.unknown, [{ code: 'not_equipment' }]);
  }
});

test('inconnu : rien d’enregistré', () => {
  const r = run(helmet(line('life', 50)), {});
  assert.equal(r.verdict, 'unknown');
  assert.deepEqual(r.unknown, [{ code: 'not_worn', slot: 'helmet' }]);
  assert.deepEqual(run(make('shield'), { main: make('mace1') }).unknown, [{ code: 'not_worn', slot: 'off' }]);
});

test('inconnu : uniques, lignes non comprises, non identifié, sans doublon', () => {
  const plain = helmet(line('life', 10));
  const odd = make('helmet', [mystery('a'), mystery('a'), mystery('b'), line('life', 90)], { rarity: 'unique', identified: false });
  const fresh = run(odd, { helmet: plain });
  assert.deepEqual(fresh.unknown, [{ code: 'unidentified' }, { code: 'unique' }, { code: 'unknown_line', raw: 'a' }, { code: 'unknown_line', raw: 'b' }]);
  assert.equal(fresh.verdict, 'unknown');
  assert.deepEqual(fresh.reasons, []);
  assert.equal(detail(fresh, 'life').delta, 80);
  assert.deepEqual(run(plain, { helmet: odd }).unknown, [{ code: 'unidentified' }, { code: 'worn_unique' }, { code: 'worn_unknown_line', raw: 'a' }, { code: 'worn_unknown_line', raw: 'b' }]);
  assert.deepEqual(codes(run(odd, { helmet: { ...odd, name: 'autre' } })).filter((c) => c === 'unidentified'), ['unidentified']);
});

test('inconnu : aucune priorité', () => {
  const item = helmet(line('life', 90));
  for (const p of [null, {}, { weights: null }, { weights: { life: 0 } }, { weights: { life: -2 } }, { weights: { life: NaN, inconnu: 5 } }]) {
    const r = run(item, { helmet: helmet() }, { profile: p });
    assert.deepEqual(r.unknown, [{ code: 'no_priorities' }]);
    assert.equal(r.details.length, 1);
  }
});

test('armes : type différent, une main contre deux mains', () => {
  assert.deepEqual(codes(run(weapon('sword1', 50, 1), { main: weapon('mace1', 5, 1) })), ['weapon_type']);
  assert.deepEqual(codes(run(weapon('mace2', 50, 1), { main: weapon('mace1', 5, 1) })), ['weapon_type', 'hands']);
  assert.deepEqual(codes(run(weapon('mace1', 50, 1), { main: weapon('mace2', 5, 1) })), ['weapon_type', 'hands']);
  assert.deepEqual(codes(run(weapon('mace2', 50, 1), { main: weapon('mace1', 5, 1), off: make('shield') })), ['weapon_type', 'hands']);
  assert.ok(detail(run(weapon('sword1', 50, 1), { main: weapon('mace1', 5, 1) }), 'dps_phys'));
});

test('main secondaire', () => {
  // Deux mains contre deux mains : la main secondaire vide ne gêne pas.
  assert.equal(run(weapon('mace2', 50, 1), { main: weapon('mace2', 20, 1) }).verdict, 'better');
  assert.equal(run(weapon('bow', 50, 1), { main: weapon('bow', 20, 1), off: make('quiver') }).verdict, 'better');
  // Un bouclier ferait retirer l'arme à deux mains.
  assert.deepEqual(run(make('shield'), { main: weapon('mace2', 20, 1) }).unknown, [{ code: 'hands' }]);
  assert.deepEqual(codes(run(make('shield'), { main: weapon('bow', 20, 1), off: make('quiver') })), ['hands']);
  assert.deepEqual(codes(run(make('shield'), { main: weapon('mace1', 20, 1), off: weapon('mace1', 20, 1) })), ['weapon_type']);
  assert.equal(run(make('focus', [line('life', 60)]), { main: make('wand'), off: make('focus') }).verdict, 'better');
  // Une arme portée en main secondaire se compare à une arme du même type.
  const sceptre = run(make('sceptre', [line('life', 60)]), { main: make('wand'), off: make('sceptre') });
  assert.deepEqual([sceptre.slot, sceptre.verdict], ['off', 'better']);
});

test('anneaux : deux enregistrés, le plus grand gain d’abord', () => {
  const ring = (life) => make('ring', [line('life', life)]);
  const r = run(ring(70), { ring1: ring(60), ring2: ring(10) });
  assert.deepEqual([r.slot, r.verdict], ['ring2', 'better']);
  assert.equal(r.others.length, 1);
  assert.equal(r.others[0].slot, 'ring1');
  assert.equal('others' in r.others[0], false);
  assert.equal(run(ring(5), { ring1: ring(100), ring2: ring(60) }).slot, 'ring2');
  const unique = make('ring', [], { rarity: 'unique' });
  const mixed = run(ring(5), { ring1: unique, ring2: ring(90) });
  assert.deepEqual([mixed.slot, mixed.verdict, codes(mixed.others[0])], ['ring2', 'worse', ['worn_unique']]);
  assert.equal(run(ring(5), { ring1: unique, ring2: unique }).slot, 'ring1');
});

test('anneaux : un seul enregistré, ou aucun', () => {
  const ring = make('ring', [line('life', 70)]);
  const one = run(ring, { ring2: make('ring') });
  assert.deepEqual([one.slot, one.verdict], ['ring2', 'better']);
  assert.deepEqual(one.others[0].unknown, [{ code: 'not_worn', slot: 'ring1' }]);
  const unique = run(ring, { ring2: make('ring', [], { rarity: 'unique' }) });
  assert.deepEqual([unique.slot, codes(unique)], ['ring2', ['worn_unique']]);
  const none = run(ring, {});
  assert.deepEqual([none.slot, none.verdict, codes(none)], ['ring1', 'unknown', ['not_worn']]);
  assert.equal(none.others[0].slot, 'ring2');
});

test('avertissements : seulement une valeur donnée et trop basse', () => {
  const item = make('helmet', [], { requires: { level: 30, str: 50, dex: 20, int: 10 } });
  const warn = (player) => run(item, { helmet: helmet() }, { player }).warnings;
  assert.deepEqual(warn({ level: 29, str: 0, dex: 19, int: 9 }), [
    { code: 'level', need: 30, have: 29 }, { code: 'str', need: 50, have: 0 },
    { code: 'dex', need: 20, have: 19 }, { code: 'int', need: 10, have: 9 },
  ]);
  assert.deepEqual(warn({ level: 30, str: 50, dex: 21, int: 10 }), []);
  assert.deepEqual(warn({ level: null, str: undefined, dex: NaN }), []);
  assert.deepEqual(warn(null), []);
  // Présents même sans verdict.
  assert.equal(run(item, {}, { player: { level: 1 } }).warnings.length, 1);
});

test('données hostiles : jamais d’exception, jamais de verdict affirmé', () => {
  for (const input of [undefined, null, 3, {}, { item: helmet() }]) assert.equal(judge(input).verdict, 'unknown');
  const bad = [null, 7, 'x', [], {}, [null], [{ stats: 4 }], [{ raw: 3, known: true, stats: [null] }],
    [line('life', NaN)], [line('life', 1e308)], [line('life', '9')], [line('__proto__', 4)], [line('constructor', 4)], [line('inconnu', 4)]];
  for (const lines of bad) {
    const item = make('helmet', lines);
    const verdict = Array.isArray(lines) && !lines.length ? 'equal' : 'unknown';
    assert.equal(run(item, { helmet: helmet() }).verdict, verdict, JSON.stringify(lines));
    assert.equal(run(helmet(), { helmet: item }).verdict, verdict, JSON.stringify(lines));
  }
  for (const properties of [null, 7, [null], [{ id: 'armour' }], [prop('armour', NaN)], [prop('phys_damage', 1), prop('attacks_per_second', 1)]]) {
    assert.equal(run(make('helmet', [], { properties }), { helmet: helmet() }).verdict, 'unknown', JSON.stringify(properties));
  }
  for (const gear of [null, 5, 'x', [], { helmet: 3 }, { helmet: make('boots') }]) {
    assert.deepEqual(codes(run(helmet(), gear)), ['not_worn']);
  }
  run(make('helmet', [], { requires: 'x' }), { helmet: helmet() }, { player: { resistances: 'x' } });
});

test('chaque statistique a une unité', () => {
  const split = ['res_all', 'all_attributes'];
  assert.deepEqual(Object.keys(UNITS).filter((id) => !id.startsWith('dps_')).sort(), statIds.filter((id) => !split.includes(id)).sort());
  assert.ok(Object.values(UNITS).every((u) => u > 0));
});

test('profils : textes, priorités valides, survie et vitesse partout', () => {
  assert.deepEqual(profiles.map((p) => p.id), ['survival', 'physical', 'elemental', 'spells', 'minions']);
  for (const p of profiles) {
    for (const t of [p.label, p.hint]) assert.ok(t.fr && t.en, p.id);
    for (const [id, w] of Object.entries(p.weights)) {
      assert.ok(Object.hasOwn(UNITS, id), `${p.id} : ${id}`);
      assert.ok(w >= 0 && w <= 5, `${p.id} : ${id}`);
    }
    for (const id of ['life', 'res_fire', 'res_cold', 'res_lightning', 'move_speed']) assert.ok(p.weights[id] > 0, `${p.id} : ${id}`);
    assert.equal(run(helmet(line('life', 80)), { helmet: helmet() }, { profile: p }).verdict, 'better');
  }
});

test('une rareté illisible empêche de juger', () => {
  const ring = (rarity) => ({ rarity, itemClass: 'ring', identified: true, requires: {}, properties: [], lines: [], notes: [] });
  const profile = { weights: { life: 5 } };
  const r = judge({ item: ring(null), gear: { ring1: ring('rare') }, profile });
  assert.ok(r.unknown.some((u) => u.code === 'unknown_rarity'));
});
