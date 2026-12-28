import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { penaltyIn, reviewResistances } from '../ui/resistances.js';

const data = JSON.parse(readFileSync(new URL('../ui/data/resistances.json', import.meta.url)));
const item = (itemClass, ...stats) => ({
  itemClass, identified: true, properties: [],
  lines: stats.map(([id, value]) => ({ raw: `${id} ${value}`, kind: 'explicit', known: true, local: false, stats: [{ id, value }] })),
});
const player = (fire, cold, lightning, chaos) => ({ resistances: { fire, cold, lightning, chaos } });
const review = (p, act = 1, gear = {}) => reviewResistances({ data, player: p, gear, act });
const ids = (r) => r.list.map((x) => x.id);
const entry = (r, id) => r.list.find((x) => x.id === id);
const ALL_SLOTS = ['ring1', 'ring2', 'amulet', 'belt', 'boots', 'gloves', 'helmet', 'body'];

test('données : version, sources, textes', () => {
  assert.equal(data.gameVersion, '1.0.1');
  assert.match(data.checked, /^\d{4}-\d\d-\d\d$/);
  assert.ok(Object.values(data.sources).every((url) => url.startsWith('https://')));
  assert.deepEqual([data.cap, data.low], [75, 30]);
  assert.deepEqual(data.slots, [...ALL_SLOTS, 'off']);
  assert.match(data.notes.fr, /MasterExile/);
  assert.match(data.notes.en, /MasterExile/);
});

test('malus de chaque acte, puis après la campagne', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 12].map((act) => penaltyIn(data, act)), [0, -10, -20, -30, -40, -50, -60, -60]);
});

test('écart à l’entrée de l’acte suivant', () => {
  for (const act of [1, 2, 3, 4, 5, 6]) {
    const r = review(player(20, 20, 20, 20), act);
    assert.deepEqual([r.act, r.penalty, r.nextPenalty], [act, penaltyIn(data, act), -10]);
    assert.equal(entry(r, 'res_fire').value, 20);
    assert.equal(entry(r, 'res_fire').afterNext, 10);
    assert.equal(entry(r, 'res_chaos').afterNext, 20);
  }
  const after = review(player(20, 20, 20, 20), 7);
  assert.deepEqual([after.penalty, after.nextPenalty, entry(after, 'res_fire').afterNext], [-60, 0, 20]);
});

test('acte inconnu : aucun malus annoncé, act vaut null', () => {
  for (const act of [null, undefined, 0, -1, 2.5, NaN, Infinity, '2', {}]) {
    assert.equal(penaltyIn(data, act), 0);
    const r = reviewResistances({ data, player: player(20, 20, 20, 20), gear: {}, act });
    assert.deepEqual([r.act, r.penalty, r.nextPenalty, r.list[0].afterNext], [null, 0, 0, 20]);
  }
});

test('états et points manquants, bornes comprises', () => {
  const at = (value) => { const x = entry(review(player(value, null, null, null)), 'res_fire'); return [x.state, x.missing]; };
  assert.deepEqual([-1, 0, 29, 30, 74, 75, 90].map(at), [
    ['negative', 76], ['low', 75], ['low', 46], ['ok', 45], ['ok', 1], ['capped', 0], ['capped', 0],
  ]);
});

test('la plus basse d’abord, égalités stables', () => {
  const r = review(player(40, -5, 10, 0));
  assert.deepEqual(ids(r), ['res_cold', 'res_lightning', 'res_fire', 'res_chaos']);
  assert.deepEqual([r.known, r.first], [true, 'res_cold']);
  assert.deepEqual(ids(review(player(10, 10, 10, 10))), ['res_fire', 'res_cold', 'res_lightning', 'res_chaos']);
  assert.deepEqual(ids(review(player(20, 10, 10, 10))), ['res_cold', 'res_lightning', 'res_fire', 'res_chaos']);
});

test('chaos négatif : premier seulement si les autres sont correctes', () => {
  assert.equal(review(player(30, 75, 50, -10)).first, 'res_chaos');
  assert.equal(ids(review(player(30, 75, 50, -10)))[0], 'res_chaos');
  assert.deepEqual(ids(review(player(29, 75, 50, -10))), ['res_fire', 'res_lightning', 'res_cold', 'res_chaos']);
  assert.equal(review(player(30, 75, 50, 0)).first, 'res_fire');
  // Une valeur inconnue ne peut pas être conseillée : elle ne retient pas le chaos.
  assert.deepEqual(ids(review(player(null, 60, 60, -10))), ['res_chaos', 'res_cold', 'res_lightning', 'res_fire']);
});

test('tout au plafond : rien à corriger ; chaos seul en retard : c’est lui', () => {
  assert.equal(review(player(75, 80, 75, 75)).first, null);
  assert.equal(review(player(75, 80, 75, 75)).known, true);
  assert.equal(review(player(75, 75, 75, 20)).first, 'res_chaos');
});

test('valeurs inconnues : à la fin, sans chiffre inventé', () => {
  const none = review(player(null, null, null, null), 2);
  assert.deepEqual([none.known, none.first], [false, null]);
  assert.deepEqual(none.list[0], { id: 'res_fire', value: null, afterNext: null, state: 'unknown', missing: null, slots: ALL_SLOTS });
  const some = review(player(null, 50, null, 10));
  assert.deepEqual(ids(some), ['res_cold', 'res_chaos', 'res_fire', 'res_lightning']);
  assert.deepEqual([some.known, some.first], [true, 'res_cold']);
});

test('emplacements : ceux qui portent déjà la résistance sont exclus', () => {
  const gear = {
    ring1: item('ring', ['res_fire', 20]), amulet: item('amulet', ['res_all', 8]),
    belt: item('belt', ['life', 40]), boots: item('boots', ['res_cold', 15], ['res_chaos', -5]),
  };
  const r = review(player(10, 10, 10, 10), 1, gear);
  const without = (...out) => ALL_SLOTS.filter((s) => !out.includes(s));
  assert.deepEqual(entry(r, 'res_fire').slots, without('ring1', 'amulet'));
  assert.deepEqual(entry(r, 'res_cold').slots, without('amulet', 'boots'));
  assert.deepEqual(entry(r, 'res_lightning').slots, without('amulet'));
  assert.deepEqual(entry(r, 'res_chaos').slots, ALL_SLOTS);
});

test('main secondaire : seulement un bouclier, une bocle ou un focus enregistré', () => {
  const slots = (off) => entry(review(player(10, 10, 10, 10), 1, { off }), 'res_fire').slots;
  for (const c of ['shield', 'buckler', 'focus']) {
    assert.deepEqual(slots(item(c)), [...ALL_SLOTS, 'off']);
    assert.deepEqual(slots(item(c, ['res_fire', 10])), ALL_SLOTS);
  }
  for (const off of [undefined, null, item('quiver'), item('sceptre')]) assert.deepEqual(slots(off), ALL_SLOTS);
});

test('données hostiles : jamais d’exception', () => {
  const odd = [undefined, null, 3, 'x', [], {}, { __proto__: null }];
  for (const x of odd) {
    assert.equal(penaltyIn(x, 2), 0);
    assert.equal(penaltyIn({ penalty: x }, 2), 0);
    assert.equal(reviewResistances(x).list.length, 4);
    assert.equal(reviewResistances({ data: x, player: x, gear: x, act: x }).first, null);
    assert.equal(review(x).known, false);
    assert.equal(review({ resistances: x }).known, false);
    for (const lines of [x, [x], [{ known: true, stats: x }], [{ known: true, stats: [x] }]]) {
      assert.deepEqual(entry(review(player(1, 1, 1, 1), 1, { belt: { lines }, off: x }), 'res_fire').slots, ALL_SLOTS);
    }
  }
  assert.equal(review(player('10', NaN, Infinity, {})).known, false);
  assert.equal(penaltyIn({ penalty: { 1: 'x', 2: NaN } }, 1), 0);
});

test('les entrées ne sont pas modifiées', () => {
  const input = { data, player: player(40, -5, 10, 0), gear: { belt: item('belt', ['res_fire', 5]) }, act: 3 };
  const copy = structuredClone(input);
  reviewResistances(input);
  assert.deepEqual(input, copy);
});
