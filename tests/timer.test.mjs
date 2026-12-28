import test from 'node:test';
import assert from 'node:assert/strict';
import { newTimer, start, pause, toAct, elapsed, resetAct, restoreTimer, formatTime } from '../ui/timer.js';

const HOUR = 3600_000;

test('chronomètre : lancer, mettre en pause, reprendre', () => {
  let t = newTimer();
  assert.deepEqual(t, { running: false, since: null, act: null, acts: {} });
  assert.equal(elapsed(t, 1, 5000), 0);
  t = start(t, 1, 1000);
  assert.equal(elapsed(t, 1, 4000), 3000);
  assert.equal(elapsed(t, 2, 4000), 0);
  t = pause(t, 4000);
  assert.deepEqual(t, { running: false, since: null, act: 1, acts: { 1: 3000 } });
  assert.equal(elapsed(t, 1, 99000), 3000);
  assert.equal(pause(t, 99000), t);
  t = start(t, 1, 100000);
  assert.equal(elapsed(t, 1, 100500), 3500);
});

test('chronomètre : relancer le même acte ne perd rien, un autre acte garde le premier', () => {
  const t = start(newTimer(), 1, 1000);
  assert.equal(elapsed(start(t, 1, 5000), 1, 6000), 5000);
  const other = start(t, 2, 5000);
  assert.equal(elapsed(other, 1, 6000), 4000);
  assert.equal(elapsed(other, 2, 6000), 1000);
});

test('chronomètre : changer d’acte', () => {
  let t = toAct(start(newTimer(), 1, 0), 2, 3000);
  assert.deepEqual(t, { running: true, since: 3000, act: 2, acts: { 1: 3000 } });
  assert.equal(toAct(t, 2, 4000), t);
  t = toAct(t, 1, 5000);
  assert.equal(elapsed(t, 1, 6000), 4000);
  assert.equal(elapsed(t, 2, 6000), 2000);
  const paused = toAct(pause(t, 6000), 3, 9000);
  assert.deepEqual(paused, { running: false, since: null, act: 3, acts: { 1: 4000, 2: 2000 } });
});

test('chronomètre : un acte inconnu ne change rien', () => {
  const t = start(newTimer(), 1, 0);
  for (const act of [0, 11, 1.5, '2', null, undefined, '__proto__']) {
    assert.equal(start(t, act, 50), t);
    assert.equal(toAct(t, act, 50), t);
    assert.equal(resetAct(t, act, 50), t);
    assert.equal(elapsed(t, act, 50), 0);
  }
});

test('chronomètre : une horloge qui recule ou abîmée ne retire jamais de temps', () => {
  const t = start({ ...newTimer(), acts: { 1: 2000 } }, 1, 10000);
  for (const now of [0, -5, NaN, undefined]) {
    assert.equal(elapsed(t, 1, now), 2000);
    assert.equal(pause(t, now).acts[1], 2000);
    assert.equal(toAct(t, 2, now).acts[1], 2000);
  }
});

test('chronomètre : le temps d’un acte est plafonné à 1000 heures', () => {
  const t = start(newTimer(), 1, 0);
  assert.equal(elapsed(t, 1, 5000 * HOUR), 1000 * HOUR);
  assert.equal(pause(t, 5000 * HOUR).acts[1], 1000 * HOUR);
});

test('chronomètre : remettre un acte à zéro', () => {
  const t = toAct(start(newTimer(), 1, 0), 2, 1000);
  assert.deepEqual(resetAct(t, 1, 3000), { running: true, since: 1000, act: 2, acts: {} });
  const again = resetAct(t, 2, 3000);
  assert.equal(elapsed(again, 2, 3500), 500);
  assert.equal(elapsed(again, 1, 3500), 1000);
  assert.deepEqual(resetAct(pause(t, 3000), 2, 9000), { running: false, since: null, act: 2, acts: { 1: 1000 } });
});

test('chronomètre : les fonctions ne modifient pas leur entrée', () => {
  const t = Object.freeze({ running: true, since: 0, act: 1, acts: Object.freeze({ 1: 5 }) });
  pause(t, 10); toAct(t, 2, 10); resetAct(t, 1, 10); start(t, 2, 10);
  assert.deepEqual(t, { running: true, since: 0, act: 1, acts: { 1: 5 } });
});

test('chronomètre : relu du disque, toujours en pause et borné', () => {
  for (const raw of [null, undefined, 3, 'x', [], {}, { acts: 'x', act: 'x' }, { acts: [1, 2], act: 11 }]) {
    assert.deepEqual(restoreTimer(raw), newTimer());
  }
  const raw = JSON.parse(`{ "running": true, "since": 5, "act": 2, "evil": 1,
    "acts": { "0": 5, "1": 1234.6, "2": -8, "3": 1e15, "4": "7", "5": null, "6": 1e999, "10": 9, "11": 5, "__proto__": { "7": 3 } } }`);
  assert.deepEqual(restoreTimer(raw), { running: false, since: null, act: 2, acts: { 1: 1235, 2: 0, 3: 1000 * HOUR, 10: 9 } });
  assert.equal(elapsed(restoreTimer(raw), 7, 0), 0);
});

test('chronomètre : affichage', () => {
  const cases = [[0, '0:00'], [999, '0:00'], [7000, '0:07'], [754000, '12:34'], [3599999, '59:59'], [HOUR, '1:00:00'],
    [3723000, '1:02:03'], [1000 * HOUR, '1000:00:00'], [NaN, '0:00'], [-5000, '0:00'], [Infinity, '0:00'], [undefined, '0:00'], ['x', '0:00']];
  for (const [ms, text] of cases) assert.equal(formatTime(ms), text);
});
