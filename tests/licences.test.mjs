import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { acceptee } from '../scripts/licences.mjs';

test('les licences compatibles avec MIT sont acceptées', () => {
  for (const l of ['MIT', 'MIT OR Apache-2.0', 'Unlicense/MIT', '(MIT OR Apache-2.0) AND Unicode-3.0', 'GPL-3.0-only OR MIT', 'MPL-2.0']) assert.ok(acceptee(l), l);
});

test('une licence incompatible, inconnue ou absente est refusée', () => {
  for (const l of ['GPL-3.0-only', 'MIT AND GPL-3.0-only', 'MIT AND (GPL-2.0-only OR LGPL-2.1-only)', 'Apache-2.0 WITH Inconnue', '', null]) assert.ok(!acceptee(l), String(l));
});

test("l'installateur contient la licence de MasterExile et celles des bibliothèques", () => {
  const conf = JSON.parse(readFileSync(new URL('../src-tauri/tauri.conf.json', import.meta.url), 'utf8'));
  assert.deepEqual(conf.bundle.resources, { '../LICENSE': 'LICENCE.txt', '../LICENCES-TIERCES.txt': 'LICENCES-TIERCES.txt' });
});
