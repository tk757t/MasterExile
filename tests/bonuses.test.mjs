import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newState, go, toggle, permanentProgress } from '../ui/guide.js';
import { missedBonuses, bonusRecap } from '../ui/bonuses.js';

const { stages: act1 } = JSON.parse(readFileSync(new URL('../ui/data/act1.json', import.meta.url), 'utf8'));
const at = (id) => act1.findIndex((s) => s.id === id);
const keys = (list) => list.map((x) => x.key);
const bonus = (id) => ({ id, permanent: true, reward: { fr: '+1', en: '+1' } });
const twoActs = [
  { id: 'a', act: 1, steps: [bonus('one'), { id: 'prep', permanent: true }, { id: 'gem', reward: { fr: 'x', en: 'x' } }] },
  { id: 'b', act: 2, steps: [{ id: 'walk' }] },
  { id: 'c', act: 2, steps: [bonus('two'), bonus('three')] },
];

test('rappel : rien au départ, ni pour l’étape affichée', () => {
  assert.deepEqual(missedBonuses(newState(), act1, []), []);
  assert.deepEqual(missedBonuses(go(newState(), act1, at('clearfell')), act1, []), []);
});

test('rappel : bonus non coché d’une étape passée, avec son étape et son objectif', () => {
  const [missed, ...rest] = missedBonuses(go(newState(), act1, at('grelwood')), act1, []);
  assert.equal(rest.length, 0);
  assert.equal(missed.key, 'clearfell/beira');
  assert.equal(missed.stage, act1[at('clearfell')]);
  assert.equal(missed.step.id, 'beira');
});

test('rappel : un bonus coché ou déjà rappelé ne revient pas', () => {
  const state = toggle(go(newState(), act1, at('farmlands')), act1, at('freythorn'), 'king-mists');
  assert.deepEqual(keys(missedBonuses(state, act1, [])), ['clearfell/beira', 'hunting-grounds/crowbell']);
  assert.deepEqual(keys(missedBonuses(state, act1, ['clearfell/beira'])), ['hunting-grounds/crowbell']);
  const ticked = toggle(state, act1, at('hunting-grounds'), 'crowbell');
  assert.deepEqual(keys(missedBonuses(ticked, act1, [])), ['clearfell/beira']);
});

test('rappel : étape facultative comprise, préparation sans récompense exclue', () => {
  const missed = keys(missedBonuses(go(newState(), act1, at('village')), act1, []));
  assert.ok(missed.includes('freythorn/king-mists'));
  assert.ok(!missed.includes('freythorn/altars'));
  assert.ok(!missed.includes('farmlands/lute'));
});

test('rappel : liste des rappels abîmée ou absente', () => {
  const state = { stage: 1, done: {} };
  for (const seen of [undefined, null, 'a/one', 3, {}, [null, 4, {}, 'inconnu/x']]) {
    assert.deepEqual(keys(missedBonuses(state, twoActs, seen)), ['a/one']);
  }
  assert.deepEqual(missedBonuses(state, twoActs, [null, 'a/one']), []);
});

test('rappel : un bonus d’un acte précédent reste rappelé', () => {
  assert.deepEqual(keys(missedBonuses({ stage: 2, done: {} }, twoActs, [])), ['a/one']);
});

test('récapitulatif : un groupe par acte, dans l’ordre', () => {
  const recap = bonusRecap({ stage: 0, done: { 'c/two': true } }, twoActs);
  assert.deepEqual(recap.map(({ act, done, total }) => [act, done, total]), [[1, 0, 1], [2, 1, 2]]);
  assert.deepEqual(recap[1].list.map((x) => [x.key, x.done]), [['c/two', true], ['c/three', false]]);
  assert.equal(recap[1].list[0].stage, twoActs[2]);
  assert.equal(recap[1].list[0].step, twoActs[2].steps[0]);
});

test('récapitulatif : acte 1 si le champ manque, aucun groupe vide', () => {
  assert.deepEqual(bonusRecap(newState(), act1).map((g) => g.act), [1]);
  assert.deepEqual(bonusRecap(newState(), [{ id: 'x', act: 3, steps: [{ id: 'y' }] }]), []);
});

test('récapitulatif : mêmes totaux que permanentProgress', () => {
  let state = newState();
  for (const [stage, step] of [['clearfell', 'beira'], ['freythorn', 'altars'], ['manor', 'candlemass']]) {
    state = toggle(state, act1, at(stage), step);
  }
  const [{ done, total }] = bonusRecap(state, act1);
  assert.deepEqual({ done, total }, permanentProgress(state, act1));
  assert.equal(done, 2);
});

test('les arguments ne sont pas modifiés', () => {
  const state = { stage: 2, done: { 'c/two': true } };
  const seen = ['a/one'];
  const before = structuredClone([state, twoActs, seen]);
  missedBonuses(state, twoActs, seen);
  bonusRecap(state, twoActs);
  assert.deepEqual([state, twoActs, seen], before);
});

test('rien n’est « oublié » dans un groupe en cours ni pendant un détour facultatif', () => {
  const bonus = (id) => ({ id, permanent: true, reward: { fr: 'x', en: 'x' }, text: { fr: 'x', en: 'x' } });
  const stages = [
    { id: 'a', zones: [], group: 'g', steps: [bonus('1')] }, { id: 'b', zones: [], group: 'g', steps: [bonus('1')] },
    { id: 'c', zones: [], steps: [bonus('1')] }, { id: 'd', zones: [], optional: true, steps: [bonus('1')] }, { id: 'e', zones: [], steps: [] },
  ];
  const missed = (stage) => missedBonuses({ stage, done: {} }, stages, []).map((x) => x.key);
  assert.deepEqual(missed(1), []);
  assert.deepEqual(missed(2), ['a/1', 'b/1']);
  assert.deepEqual(missed(3), ['a/1', 'b/1']);
  assert.deepEqual(missed(4), ['a/1', 'b/1', 'c/1', 'd/1']);
});
