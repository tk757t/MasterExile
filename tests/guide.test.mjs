import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  newState, restore, go, toggle, enterZone, permanentProgress, isRequired, nextRequired, tickNext, blockedBy,
} from '../ui/guide.js';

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

// Appuie sur « cocher » autant de fois que l'étape affichée a d'objectifs obligatoires restants.
const pressAll = (state, zone) => {
  let s = state;
  while (s.stage === state.stage && nextRequired(s, stages)) s = tickNext(s, stages, zone);
  return s;
};

test('nextRequired : premier obligatoire non coché, sans facultatif ni permanent', () => {
  let s = go(newState(), stages, at('clearfell'));
  assert.equal(nextRequired(s, stages).id, 'to-grelwood');
  s = tickNext(s, stages, null);
  assert.equal(nextRequired(s, stages), null);
  s = tickNext(go(s, stages, at('grelwood')), stages, null);
  assert.equal(nextRequired(s, stages).id, 'tangle-waypoint');
});

test('tout l’acte 1 avec enterZone et tickNext seulement', () => {
  let s = newState();
  let zone = 'G1_1';
  const play = (nextZone, expected) => {
    s = enterZone(pressAll(s, zone), stages, nextZone);
    zone = nextZone;
    assert.equal(idAt(s), expected);
  };
  play('G1_town', 'town-arrival');
  play('G1_2', 'clearfell');
  play('G1_4', 'grelwood');
  play('G1_5', 'red-vale');

  // Le joueur a oublié de cocher : il est déjà revenu à Grelbois.
  s = enterZone(enterZone(s, stages, 'G1_town'), stages, 'G1_4');
  zone = 'G1_4';
  assert.equal(idAt(s), 'red-vale');
  const reached = [];
  for (let i = 0; i < 3; i++) {
    s = tickNext(s, stages, zone);
    reached.push(idAt(s));
  }
  assert.deepEqual(reached, ['red-vale', 'town-spikes', 'grelwood-return']);

  play('G1_6', 'grim-tangle');
  play('G1_7', 'cemetery');
  play('G1_9', 'crypts');
  play('G1_7', 'cemetery-return');
  play('G1_11', 'hunting-grounds');
  play('G1_13_1', 'farmlands');
  play('G1_13_2', 'village');
  play('G1_town', 'town-village');
  play('G1_14', 'ramparts');
  play('G1_15', 'manor');
  play('G1_town', 'town-end');
  s = pressAll(s, zone);
  assert.equal(idAt(s), 'town-end');
  for (const stage of stages) {
    for (const step of stage.steps) {
      assert.equal(Boolean(s.done[`${stage.id}/${step.id}`]), isRequired(step), `${stage.id}/${step.id}`);
    }
  }
});

test('tickNext : avance par la zone même s’il reste des objectifs non obligatoires', () => {
  const s = go(newState(), stages, at('village'));
  const one = tickNext(s, stages, 'G1_town');
  assert.equal(idAt(one), 'village');
  assert.equal(idAt(tickNext(one, stages, 'G1_town')), 'town-village');
  assert.equal(idAt(tickNext(one, stages, 'G1_13_2')), 'village');
});

test('tickNext : tout coché, la zone prime sur l’étape facultative qui suit', () => {
  let s = go(newState(), stages, at('clearfell'));
  for (const id of ['beira', 'campsite']) s = toggle(s, stages, at('clearfell'), id);
  assert.equal(idAt(tickNext(s, stages, 'G1_4')), 'grelwood');
  assert.equal(idAt(tickNext(s, stages, null)), 'mud-burrow');
});

test('tickNext : zone null, coche sans avancer puis renvoie le même état', () => {
  const s = tickNext(go(newState(), stages, at('clearfell')), stages, null);
  assert.equal(idAt(s), 'clearfell');
  assert.ok(s.done['clearfell/to-grelwood']);
  assert.equal(tickNext(s, stages, null), s);
  assert.equal(idAt(tickNext(s, stages, 'G1_4')), 'grelwood');
});

test('étapes facultatives : rien à cocher, on avance seulement par la zone', () => {
  for (const [id, own, zone, next] of [
    ['mud-burrow', 'G1_3', 'G1_4', 'grelwood'], ['freythorn', 'G1_12', 'G1_13_1', 'farmlands'],
  ]) {
    const s = go(newState(), stages, at(id));
    assert.equal(nextRequired(s, stages), null);
    assert.equal(tickNext(s, stages, null), s);
    assert.equal(tickNext(s, stages, own), s);
    assert.equal(blockedBy(s, stages, zone), null);
    assert.equal(idAt(tickNext(s, stages, zone)), next);
  }
});

test('dernière étape : aucun débordement', () => {
  let s = go(newState(), stages, stages.length - 1);
  assert.equal(blockedBy(s, stages, 'G1_town'), null);
  s = toggle(s, stages, s.stage, 'leftovers');
  s = tickNext(s, stages, 'G1_town');
  assert.equal(idAt(s), 'town-end');
  assert.equal(nextRequired(s, stages), null);
  assert.equal(tickNext(s, stages, 'G1_town'), s);
});

test('blockedBy : signale l’étape suivante tant qu’il reste des obligatoires', () => {
  let s = go(newState(), stages, at('village'));
  const next = stages[at('town-village')];
  assert.deepEqual(blockedBy(s, stages, 'G1_town'), { next, remaining: 2 });
  assert.equal(blockedBy(s, stages, null), null);
  assert.equal(blockedBy(s, stages, 'G1_13_2'), null);
  assert.equal(blockedBy(s, stages, 'G1_14'), null);
  s = tickNext(s, stages, null);
  assert.deepEqual(blockedBy(s, stages, 'G1_town'), { next, remaining: 1 });
  s = tickNext(s, stages, null);
  assert.equal(idAt(s), 'village');
  assert.equal(blockedBy(s, stages, 'G1_town'), null);
});

test('blockedBy : ignore une zone commune à l’étape affichée et à la suivante', () => {
  const step = { id: 'x' };
  const shared = [{ id: 'a', zones: ['Z'], steps: [step] }, { id: 'b', zones: ['Z'], steps: [step] }];
  assert.equal(blockedBy(newState(), shared, 'Z'), null);
});

test('un groupe d’étapes se parcourt dans n’importe quel ordre', () => {
  const step = (id) => ({ id, text: { fr: id, en: id } });
  const route = [
    { id: 'port', zones: ['P'], steps: [step('a')] },
    { id: 'ile1', group: 'iles', zones: ['A', 'A2'], steps: [step('a')] },
    { id: 'ile2', group: 'iles', zones: ['B'], steps: [step('a')] },
    { id: 'fin', zones: ['P'], steps: [step('a')] },
    { id: 'suite', zones: ['C'], steps: [step('a')] },
  ];
  const stageAfter = (from, zone) => route[enterZone({ stage: from, done: {} }, route, zone).stage].id;
  assert.equal(stageAfter(0, 'B'), 'ile2');
  assert.equal(stageAfter(2, 'A2'), 'ile1', 'retour à une île laissée de côté');
  assert.equal(stageAfter(1, 'P'), 'ile1', 'passer au port ne termine pas les îles');
  assert.equal(stageAfter(1, 'C'), 'suite');
  assert.equal(stageAfter(4, 'A'), 'suite', 'hors du groupe, on ne recule jamais');
});

test('un groupe : on n’en sort au campement que lorsqu’il est fini, dans tout ordre', () => {
  const step = (id) => ({ id, text: { fr: id, en: id } });
  const route = [
    { id: 'arrivee', zones: ['P'], town: true, steps: [step('a')] },
    { id: 'ile1', group: 'iles', zones: ['A'], steps: [step('a')] },
    { id: 'ile2', group: 'iles', zones: ['B'], steps: [step('a')] },
    { id: 'ile3', group: 'iles', zones: ['C'], optional: true, steps: [{ ...step('a'), optional: true }] },
    { id: 'camp', zones: ['P'], town: true, steps: [step('a')] },
  ];
  const id = (s) => route[s.stage].id;
  let s = enterZone(newState(), route, 'C');
  assert.equal(id(s = enterZone(s, route, 'P')), 'ile3', 'aucune île obligatoire n’est faite');
  s = enterZone(s, route, 'B');
  s = tickNext(s, route, 'B');
  assert.equal(id(s), 'ile1', 'il reste la première île');
  assert.equal(id(enterZone(s, route, 'P')), 'ile1');
  assert.equal(blockedBy(s, route, 'P'), null, 'pas de rappel à chaque passage au campement');
  s = tickNext(enterZone(s, route, 'A'), route, 'A');
  assert.equal(id(enterZone(s, route, 'P')), 'camp');
});
