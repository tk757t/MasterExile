import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreProfiles, currentProfile, setWeight, addProfile, rename, removeProfile, restorePlayer } from '../ui/profile.js';
import { fromEvent, keyLabel, restoreKeys, DEFAULT_KEYS } from '../ui/keys.js';

const builtin = [{ id: 'survival', weights: { life: 5 } }, { id: 'spells', weights: { mana: 4 } }];
const known = ['life', 'mana', 'dps_phys'];

test('profils : un stockage abîmé est réparé', () => {
  for (const raw of [null, 3, 'x', [], { custom: 'x' }, { current: 'nope' }]) {
    assert.deepEqual(restoreProfiles(raw, builtin, known), { current: 'survival', custom: [] });
  }
  const raw = { current: 'c2', custom: [{ id: 'c2', name: ' Moi ', weights: { life: 3, evil: 5, mana: 99, dps_phys: 1.5 } }, { id: 'x' }, null] };
  assert.deepEqual(restoreProfiles(raw, builtin, known), { current: 'c2', custom: [{ id: 'c2', name: 'Moi', weights: { life: 3 } }] });
});

test('profils : régler une priorité copie le profil fourni, sans le modifier', () => {
  let p = restoreProfiles(null, builtin, known);
  p = setWeight(p, builtin, 'mana', 2, 'Mon profil');
  assert.deepEqual(currentProfile(p, builtin), { id: 'c1', name: 'Mon profil', weights: { life: 5, mana: 2 } });
  assert.deepEqual(builtin[0].weights, { life: 5 });
  p = setWeight(p, builtin, 'life', 0, 'Autre');
  assert.equal(p.custom.length, 1);
  assert.deepEqual(currentProfile(p, builtin).weights, { mana: 2 });
  assert.equal(currentProfile(rename(p, '  '), builtin).name, 'Mon profil');
  assert.equal(currentProfile(rename(p, 'Lance'), builtin).name, 'Lance');
  assert.deepEqual(removeProfile(p, builtin), { current: 'survival', custom: [] });
});

test('profils : nombre limité', () => {
  let p = restoreProfiles(null, builtin, known);
  for (let i = 0; i < 50; i += 1) p = addProfile(p, `n${i}`, {});
  assert.equal(p.custom.length, 20);
  assert.equal(new Set(p.custom.map((x) => x.id)).size, 20);
});

test('fiche du joueur : tout est facultatif', () => {
  const empty = { level: null, str: null, dex: null, int: null, resistances: { fire: null, cold: null, lightning: null, chaos: null } };
  for (const raw of [null, {}, { level: '12', str: NaN, resistances: 4 }, { level: 0 }]) assert.deepEqual(restorePlayer(raw), empty);
  const p = restorePlayer({ level: 12, str: 40, resistances: { fire: -10, cold: 75 } });
  assert.equal(p.level, 12);
  assert.equal(p.resistances.fire, -10);
});

const press = (key, code, mods = {}) => fromEvent({ key, code, ctrlKey: false, shiftKey: false, altKey: false, metaKey: false, ...mods });

test('raccourcis : la lettre affichée sur le clavier compte, même en AZERTY', () => {
  assert.equal(press('A', 'KeyQ', { ctrlKey: true, shiftKey: true }), 'Control+Shift+KeyA');
  assert.equal(press('d', 'KeyD', { ctrlKey: true }), 'Control+KeyD');
  assert.equal(press('1', 'Digit1', { altKey: true }), 'Alt+Digit1');
  assert.equal(press('F5', 'F5', { ctrlKey: true, altKey: true }), 'Control+Alt+F5');
});

test('raccourcis : incomplets ou gênants', () => {
  assert.equal(press('Control', 'ControlLeft', { ctrlKey: true }), null);
  assert.equal(press('d', 'KeyD'), 'invalid');
  assert.equal(press('D', 'KeyD', { shiftKey: true }), 'invalid');
  assert.equal(press('é', 'Digit2', { metaKey: true, ctrlKey: true }), 'invalid');
  assert.equal(press('Escape', 'Escape', { ctrlKey: true }), 'invalid');
});

test('raccourcis : affichage et réparation', () => {
  assert.equal(keyLabel('Control+Shift+KeyD', 'fr'), 'Ctrl+Maj+D');
  assert.equal(keyLabel('Control+Shift+KeyD', 'en'), 'Ctrl+Shift+D');
  assert.equal(keyLabel('Control+Shift+ArrowLeft', 'fr'), 'Ctrl+Maj+←');
  assert.deepEqual(restoreKeys(null), DEFAULT_KEYS);
  assert.deepEqual(restoreKeys({ item: 'KeyD', lock: 'Control+Alt+F4', check: 7, toggle: 'Control+Rm' }), { ...DEFAULT_KEYS, lock: 'Control+Alt+F4' });
  assert.deepEqual(restoreKeys(DEFAULT_KEYS), DEFAULT_KEYS);
});

test('profils : un numéro importé très grand ne fait pas perdre les suivants', () => {
  let p = restoreProfiles({ custom: [{ id: 'c999999999', name: 'a' }, { id: 'c999999999', name: 'double' }] }, builtin, known);
  assert.equal(p.custom.length, 1);
  p = addProfile(addProfile(p, 'b', {}), 'c', {});
  assert.equal(restoreProfiles(p, builtin, known).custom.length, 3);
});
