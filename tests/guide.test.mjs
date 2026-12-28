import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newState, restore, go, toggle, enterZone, permanentProgress } from '../ui/guide.js';
import { strings } from '../ui/i18n.js';

const { stages } = JSON.parse(readFileSync(new URL('../ui/data/act1.json', import.meta.url)));
const at = (id) => stages.findIndex((s) => s.id === id);
const idAt = (state) => stages[state.stage].id;
const tickAll = (state, id) => stages[at(id)].steps
  .filter((x) => !x.optional && !x.permanent)
  .reduce((s, x) => toggle(s, stages, at(id), x.id), state);

test('données : identifiants uniques, textes français et anglais présents', () => {
  const ids = stages.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const s of stages) {
    assert.ok(s.zones.length && s.zones.every((z) => /^G1_\w+$/.test(z)), s.id);
    assert.equal(new Set(s.steps.map((x) => x.id)).size, s.steps.length, s.id);
    for (const t of [s.name, ...s.steps.flatMap((x) => [x.text, ...(x.reward ? [x.reward] : [])])]) {
      assert.ok(t.fr && t.en, `${s.id} : traduction manquante`);
    }
  }
});

test('interface : les deux langues ont les mêmes textes', () => {
  assert.deepEqual(Object.keys(strings.fr).sort(), Object.keys(strings.en).sort());
});

test('parcours complet, objectifs requis cochés', () => {
  let s = newState();
  const walk = [
    ['riverbank', 'G1_town', 'town-arrival'], ['town-arrival', 'G1_2', 'clearfell'],
    ['clearfell', 'G1_4', 'grelwood'], ['grelwood', 'G1_5', 'red-vale'],
    ['red-vale', 'G1_town', 'town-spikes'], ['town-spikes', 'G1_4', 'grelwood-return'],
    ['grelwood-return', 'G1_6', 'grim-tangle'], ['grim-tangle', 'G1_7', 'cemetery'],
    ['cemetery', 'G1_9', 'crypts'], ['crypts', 'G1_7', 'cemetery-return'],
    ['cemetery-return', 'G1_11', 'hunting-grounds'], ['hunting-grounds', 'G1_13_1', 'farmlands'],
    ['farmlands', 'G1_13_2', 'village'], ['village', 'G1_town', 'town-village'],
    ['town-village', 'G1_14', 'ramparts'], ['ramparts', 'G1_15', 'manor'], ['manor', 'G1_town', 'town-end'],
  ];
  for (const [from, zone, to] of walk) {
    s = enterZone(tickAll(s, from), stages, zone);
    assert.equal(idAt(s), to);
  }
});

test('un détour au campement ne change pas l’étape', () => {
  let s = go(newState(), stages, at('red-vale'));
  s = enterZone(s, stages, 'G1_town');
  assert.equal(idAt(s), 'red-vale');
  s = enterZone(s, stages, 'G1_4');
  assert.equal(idAt(s), 'red-vale');
  assert.equal(idAt(enterZone(s, stages, 'G1_5')), 'red-vale');
});

test('passer d’une crypte au cimetière puis à l’autre ne saute rien', () => {
  let s = go(newState(), stages, at('crypts'));
  s = toggle(s, stages, at('crypts'), 'draven');
  s = enterZone(s, stages, 'G1_7');
  s = enterZone(s, stages, 'G1_9');
  assert.equal(idAt(s), 'crypts');
});

test('une zone inconnue est ignorée', () => {
  const s = go(newState(), stages, 3);
  assert.equal(enterZone(s, stages, 'HideoutFelled'), s);
});

test('tout cocher avance ; décocher n’avance pas', () => {
  let s = toggle(newState(), stages, 0, 'wounded-man');
  assert.equal(s.stage, 0);
  s = toggle(s, stages, 0, 'miller');
  assert.equal(s.stage, 1);
  s = toggle(go(s, stages, 0), stages, 0, 'miller');
  assert.equal(s.stage, 0);
});

test('5 récompenses permanentes dans l’acte 1', () => {
  assert.deepEqual(permanentProgress(newState(), stages), { done: 0, total: 5 });
});

test('un état abîmé est réparé', () => {
  assert.deepEqual(restore(null, stages), newState());
  assert.deepEqual(restore({ stage: 999, done: { 'x/y': true, 'riverbank/miller': true } }, stages),
    { stage: stages.length - 1, done: { 'riverbank/miller': true } });
});
