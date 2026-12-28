import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { newState, enterZone, tickNext, nextRequired, go, key, isRequired } from '../ui/guide.js';

const folder = new URL('../ui/data/', import.meta.url);
const read = (name) => JSON.parse(readFileSync(new URL(name, folder), 'utf8'));
const files = readdirSync(folder).filter((f) => f.endsWith('.json'));
const shown = readFileSync(new URL('../ui/store.js', import.meta.url), 'utf8').match(/ACTS = \[([\d, ]+)\]/)[1].split(',').map(Number);

// Choix du projet ou simples listes : rien à vérifier contre une version du jeu.
const WITHOUT_VERSION = ['stats.json', 'profiles.json'];

/** Version du jeu suivie par MasterExile. La changer ici montre toutes les données à revérifier. */
const GAME_VERSION = '1.0.1';

test(`données : vérifiées pour la version ${GAME_VERSION} du jeu`, () => {
  const old = [];
  for (const name of files) {
    if (WITHOUT_VERSION.includes(name)) continue;
    const { gameVersion, checked } = read(name);
    assert.match(checked ?? '', /^\d{4}-\d{2}-\d{2}$/, `${name} : date de vérification absente`);
    if (gameVersion !== GAME_VERSION) old.push(`${name} (${gameVersion})`);
  }
  assert.deepEqual(old, [], `À revérifier pour la version ${GAME_VERSION} : ${old.join(', ')}. Voir docs/METTRE-A-JOUR.md`);
});

const acts = files.map((f) => f.match(/^act(\d+)\.json$/)?.[1]).filter(Boolean).map(Number).sort((a, b) => a - b);
const stagesOf = (list) => list.flatMap((n) => read(`act${n}.json`).stages.map((s) => ({ ...s, act: n })));

test('actes : affichés seulement s’ils existent, dans l’ordre et sans trou', () => {
  shown.forEach((n, i) => { assert.equal(n, i + 1); assert.ok(acts.includes(n)); });
});

for (const n of acts) {
  test(`acte ${n} : format, langues, longueurs`, () => {
    const act = read(`act${n}.json`);
    assert.equal(act.act, n);
    if (n > 1) assert.ok(existsSync(new URL(`../docs/sources/acte${n}.md`, import.meta.url)), 'sources absentes');
    for (const s of act.stages) {
      assert.match(s.id, /^[a-z0-9-]+$/);
      assert.ok(Array.isArray(s.zones), s.id);
      for (const z of s.zones) assert.match(z, /^[A-Z][A-Za-z0-9_]+$/, `${s.id} : ${z}`);
      if (!s.zones.length) assert.equal(s.confirm, true, `${s.id} : zone sans identifiant, à confirmer`);
      assert.ok(s.town ? s.level === undefined : Number.isInteger(s.level), `${s.id} : niveau`);
      assert.ok(s.name.fr && s.name.en, s.id);
      assert.ok(s.steps.length, s.id);
      assert.equal(new Set(s.steps.map((x) => x.id)).size, s.steps.length, s.id);
      for (const x of s.steps) {
        for (const text of [x.text, ...(x.reward ? [x.reward] : [])]) {
          for (const lang of ['fr', 'en']) assert.ok(text[lang]?.trim() && text[lang].length <= 120, `${s.id}/${x.id} ${lang} (${text[lang]?.length})`);
        }
      }
      if (s.optional) assert.ok(s.steps.every((x) => x.optional || x.permanent), `${s.id} : étape facultative avec un objectif obligatoire`);
    }
  });
}

test('actes : identifiants d’étape uniques dans toute la campagne', () => {
  const ids = stagesOf(acts).map((s) => s.id);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});

test('campagne écrite : jouable de bout en bout au clavier, avec les seuls changements de zone', () => {
  const stages = stagesOf(acts);
  let state = newState();
  for (let guard = 0; state.stage < stages.length - 1 && guard < 1000; guard += 1) {
    const zone = stages[state.stage].zones[0] ?? null;
    while (nextRequired(state, stages)) {
      const before = state;
      state = tickNext(state, stages, zone);
      assert.notEqual(state, before);
      if (state.stage !== before.stage) break;
    }
    if (nextRequired(state, stages)) continue;
    const { group } = stages[state.stage];
    const open = group ? stages.findIndex((s) => s.group === group && s.steps.some((x) => isRequired(x) && !state.done[key(s, x)])) : -1;
    if (open !== -1) { state = go(state, stages, open); continue; }
    const next = stages.findIndex((s, i) => i > state.stage && !s.optional && (!group || s.group !== group));
    if (next === -1) break;
    // Sans identifiant connu, le joueur avance avec le bouton ou le raccourci « étape suivante ».
    const entered = stages[next].zones.length ? enterZone(state, stages, stages[next].zones[0]) : { ...state, stage: next };
    assert.ok(entered.stage > state.stage, `bloqué à « ${stages[state.stage].id} » en entrant dans « ${stages[next].id} »`);
    state = entered;
  }
  while (nextRequired(state, stages)) state = tickNext(state, stages, null);
  const forgotten = stages.filter((s) => s.steps.some((x) => isRequired(x) && !state.done[key(s, x)])).map((s) => s.id);
  assert.deepEqual(forgotten, []);
});
