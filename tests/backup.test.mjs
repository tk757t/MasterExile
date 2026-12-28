import test from 'node:test';
import assert from 'node:assert/strict';
import { exportProfile, importProfile, exportAll, importAll } from '../ui/backup.js';
import { restoreGear } from '../ui/item/gear.js';
import { restoreProfiles, restorePlayer } from '../ui/profile.js';
import { DEFAULT_KEYS } from '../ui/keys.js';
import { restoreTimer } from '../ui/timer.js';

const known = ['life', 'mana', 'dps_phys'];
const file = (kind, rest, version = 1) => JSON.stringify({ app: 'masterexile', kind, version, ...rest });
const MEGA = 1024 * 1024;

const settings = {
  lang: 'fr', theme: 'forest', opacity: 75, size: 15, showOptional: false, tracking: true,
  logPath: 'D:\\Jeux\\DossierPrive\\Client.txt', welcomed: true, autoHide: false, keys: { ...DEFAULT_KEYS, item: 'Alt+KeyE' },
};
const helmet = {
  itemClass: 'helmet', identified: true, name: 'Heaume « Écho » <b>',
  lines: [{ raw: '+42 au maximum de Vie', stats: [{ id: 'life', value: 42 }] }], properties: [{ id: 'armour', values: [120] }],
};
const state = () => ({
  settings,
  progress: { stage: 3, done: { 'a1-01/boss': true, 'a1-02/skill': true } },
  gear: { helmet },
  profiles: { current: 'c1', custom: [{ id: 'c1', name: 'Mon épée', weights: { life: 5, mana: 2 } }] },
  player: { level: 23, str: 40, dex: 12, int: 9, resistances: { fire: 30, cold: -10, lightning: 0, chaos: null } },
  seen: ['bonus:a1-01', 'card:x'],
  timer: { running: false, since: null, act: 1, acts: { 1: 754000 } },
  build: { name: 'Séisme', author: 'x', description: '', ascendancy: null, passives: 2, skills: [], slots: [] },
});

test('profil : aller-retour lisible', () => {
  const text = exportProfile({ name: 'Mon épée', weights: { life: 5, mana: 2 } });
  assert.match(text, /\n {2}"app": "masterexile"/);
  assert.deepEqual(JSON.parse(text), { app: 'masterexile', kind: 'profile', version: 1, name: 'Mon épée', weights: { life: 5, mana: 2 } });
  assert.deepEqual(importProfile(text, known), { ok: true, name: 'Mon épée', weights: { life: 5, mana: 2 } });
  assert.deepEqual(importProfile(`\uFEFF${text}`, known).ok, true);
});

test('profil : nom et priorités nettoyés', () => {
  const read = (name) => importProfile(file('profile', { name, weights: {} }), known).name;
  assert.equal(read('  a\r\n\tb\u2028c\u0000 '), 'a b c');
  assert.equal(read('x\u202Egnp'), 'x gnp');
  assert.equal(read('n'.repeat(500)).length, 40);
  assert.equal(read(`${'n'.repeat(39)}😀`), 'n'.repeat(39));
  for (const bad of [undefined, null, 5, {}, '\n']) assert.equal(read(bad), '');
  const weights = { life: 3, evil: 5, mana: 99, dps_phys: 1.5 };
  assert.deepEqual(importProfile(file('profile', { name: 'a', weights }), known).weights, { life: 3 });
  assert.deepEqual(JSON.parse(exportProfile({ name: 'a\nb', weights })).weights, { life: 3, evil: 5 });
  assert.equal(JSON.parse(exportProfile({ name: 'a\nb', weights })).name, 'a b');
});

test('sauvegarde : aller-retour avec des données réalistes', () => {
  const text = exportAll(state());
  assert.match(text, /\n {2}"kind": "backup"/);
  const { logPath, ...kept } = settings;
  const { ok, data } = importAll(text);
  assert.equal(ok, true);
  assert.deepEqual(data, { ...state(), settings: { ...kept, tracking: false } });
  assert.deepEqual(restoreGear(data.gear), { helmet });
  assert.deepEqual(restoreProfiles(data.profiles, [{ id: 'survival', weights: {} }], known), state().profiles);
  assert.deepEqual(restorePlayer(data.player), state().player);
  assert.deepEqual(restoreTimer(data.timer), state().timer);
});

test('sauvegarde : ni emplacement du journal, ni clé inconnue, ni suivi actif', () => {
  const all = { ...state(), logPath: settings.logPath, secret: 'MARQUE', zone: 'MARQUE' };
  all.settings = { ...settings, account: 'MARQUE', theme: { logPath: 'MARQUE' }, keys: { ...DEFAULT_KEYS, other: 'MARQUE' } };
  all.progress = { ...all.progress, logPath: settings.logPath };
  const text = exportAll(all);
  for (const word of ['logPath', 'DossierPrive', 'Client.txt', 'MARQUE']) assert.ok(!text.includes(word), word);
  assert.equal(JSON.parse(text).data.settings.tracking, false);
  assert.equal(all.settings.tracking, true, 'les réglages en cours ne changent pas');
});

test('sauvegarde : un fichier ne peut ni rendre logPath ni activer le suivi', () => {
  const { data } = importAll(file('backup', { data: { settings, logPath: 'x', evil: 1, progress: { logPath: 'x', stage: 1 } } }));
  assert.deepEqual(Object.keys(data), ['settings', 'progress']);
  assert.ok(!JSON.stringify(data).includes('logPath'));
  assert.equal(data.settings.tracking, false);
});

test('sauvegarde : une clé absente ou de mauvais type est laissée de côté', () => {
  const data = { settings: [], progress: 3, gear: 'x', profiles: null, player: [], seen: {}, timer: true, build: null };
  // Rien d'utilisable : refusé, pour ne pas annoncer une restauration qui n'a rien restauré.
  assert.deepEqual(importAll(file('backup', { data })), { ok: false, reason: 'not_backup' });
  assert.deepEqual(importAll(file('backup', { data: { seen: ['a'], settings: { lang: 3, size: 12, keys: 'x' } } })).data,
    { seen: ['a'], settings: { size: 12, tracking: false } });
  assert.deepEqual(importAll(exportAll({ gear: {}, build: null })), { ok: true, data: { gear: {} } });
});

test('clés hostiles sans effet, à toute profondeur', () => {
  const evil = '"__proto__": { "polluted": 1, "life": 5 }, "constructor": { "prototype": { "polluted": 1 } }';
  const backup = importAll(`{ "app": "masterexile", "kind": "backup", "version": 1, ${evil},
    "data": { ${evil}, "gear": { ${evil}, "helmet": { ${evil}, "a": 1 } }, "settings": { ${evil}, "size": 12 } } }`);
  assert.deepEqual(backup, { ok: true, data: { settings: { size: 12, tracking: false }, gear: { helmet: { a: 1 } } } });
  for (const x of [backup.data, backup.data.gear, backup.data.gear.helmet, backup.data.settings]) {
    assert.equal(Object.getPrototypeOf(x), Object.prototype);
    assert.ok(!Object.hasOwn(x, 'constructor') && !Object.hasOwn(x, '__proto__'));
  }
  const profile = importProfile(`{ "app": "masterexile", "kind": "profile", "version": 1, "name": "a", "weights": { ${evil}, "mana": 2 } }`, known);
  assert.deepEqual(profile.weights, { mana: 2 });
  assert.equal({}.polluted, undefined);
  // L'enveloppe elle-même ne peut pas venir d'un prototype.
  assert.equal(importAll('{ "__proto__": { "app": "masterexile", "kind": "backup", "version": 1, "data": {} } }').reason, 'not_backup');
});

const importers = [
  ['profile', (text) => importProfile(text, known), exportProfile({ name: 'a', weights: { life: 1 } })],
  ['backup', importAll, exportAll(state())],
];
for (const [kind, read, good] of importers) {
  const refused = (text, reason) => assert.deepEqual(read(text), { ok: false, reason });

  test(`${kind} : fichiers abîmés, tronqués ou étrangers`, () => {
    for (const bad of ['', '  ', 'bonjour', '\u0000\u0001', null, undefined, 3, {}]) refused(bad, 'not_json');
    for (let i = 0; i < good.length; i += 7) refused(good.slice(0, i), 'not_json');
    for (const bad of ['null', '3', '"x"', '[]', '{}', '{"app":"autre"}', file('build', {}), file(kind, {}), file(kind, { data: [], weights: [] })]) {
      refused(bad, `not_${kind}`);
    }
    for (const version of ['2', null, 0, -1, 1.5]) refused(JSON.stringify({ ...JSON.parse(good), version }), `not_${kind}`);
    refused(importers.find(([k]) => k !== kind)[2], `not_${kind}`);
  });

  test(`${kind} : version future`, () => {
    refused(file(kind, {}, 2), 'newer');
    refused(JSON.stringify({ ...JSON.parse(good), version: 99 }), 'newer');
  });

  test(`${kind} : 1 Mo au plus, compté en octets`, () => {
    assert.equal(read(good + ' '.repeat(MEGA - Buffer.byteLength(good))).ok, true);
    refused(good + ' '.repeat(MEGA - Buffer.byteLength(good) + 1), 'too_big');
    refused('é'.repeat(MEGA / 2 + 1), 'too_big');
    refused('x'.repeat(5 * MEGA), 'too_big');
  });

  test(`${kind} : une imbrication extrême ne fait pas d'exception`, () => {
    const deep = '['.repeat(400_000) + ']'.repeat(400_000);
    assert.equal(read(good.replace(/}$/, `, "x": ${deep} }`)).ok, false);
  });
}

test('exporter des données absentes ou abîmées ne fait pas d’exception', () => {
  for (const raw of [undefined, null, 3, {}, []]) {
    assert.deepEqual(importAll(exportAll(raw)), { ok: false, reason: 'not_backup' });
    assert.deepEqual(importProfile(exportProfile(raw), known), { ok: true, name: '', weights: {} });
  }
});

test('raccourcis : une sauvegarde ne peut pas prendre Ctrl+C ou Alt+F4', async () => {
  const { restoreKeys, fromEvent, DEFAULT_KEYS } = await import('../ui/keys.js');
  const keys = restoreKeys({ item: 'Control+KeyC', toggle: 'Control+KeyV', lock: 'Alt+F4', check: 'Control+Alt+KeyK' });
  assert.deepEqual(keys, { ...DEFAULT_KEYS, check: 'Control+Alt+KeyK' });
  assert.equal(fromEvent({ key: 'c', code: 'KeyC', ctrlKey: true }), 'invalid');
  assert.equal(fromEvent({ key: 'C', code: 'KeyC', ctrlKey: true, shiftKey: true }), 'Control+Shift+KeyC');
});
