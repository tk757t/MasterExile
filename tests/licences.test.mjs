import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptee, notices, shipped } from '../outils/licences.mjs';

const lib = (name, texts, version = '1.0.0') => ({ name, version, license: 'MIT', source: `https://exemple/${name}`, texts });

test('licences : un texte manquant arrête la construction', () => {
  assert.throws(() => notices([lib('a', ['MIT']), lib('b', [])]), /b 1\.0\.0/);
});

test('licences : un texte commun est écrit une fois, avec toutes ses bibliothèques', () => {
  const out = notices([lib('a', ['Texte commun\r\n']), lib('b', ['Texte  commun', 'Autre texte'])]);
  assert.equal(out.match(/Texte\s+commun/g).length, 1);
  assert.match(out, /^a 1\.0\.0, b 1\.0\.0$/m);
  assert.match(out, /Autre texte/);
  assert.match(out, /^- b 1\.0\.0 \| MIT \| https:\/\/exemple\/b$/m);
});

test('licences : ni le projet, ni les outils de construction ou de test', () => {
  const dep = (pkg, kind) => ({ pkg, dep_kinds: [{ kind }] });
  const metadata = {
    packages: ['projet', 'incluse', 'indirecte', 'construction', 'essai'].map((id) => ({ id, name: id, version: '1' })),
    resolve: {
      root: 'projet',
      nodes: [
        { id: 'projet', deps: [dep('incluse', null), dep('construction', 'build'), dep('essai', 'dev')] },
        { id: 'incluse', deps: [dep('indirecte', null)] },
        { id: 'indirecte', deps: [] },
        { id: 'construction', deps: [] },
        { id: 'essai', deps: [] },
      ],
    },
  };
  assert.deepEqual(shipped(metadata).map((p) => p.id), ['incluse', 'indirecte']);
});

test('licences : une licence non acceptée arrête la construction', () => {
  assert.throws(() => notices([{ ...lib('c', ['GPL']), license: 'GPL-3.0-only' }]), /Licence à examiner : c 1\.0\.0/);
  for (const oui of ['MIT OR GPL-3.0-only', 'MIT/Apache-2.0', '(MIT OR Apache-2.0) AND Unicode-3.0']) assert.ok(acceptee(oui), oui);
  for (const non of ['MIT AND GPL-3.0-only', 'Apache-2.0 WITH LLVM-exception', '', undefined]) assert.ok(!acceptee(non), String(non));
});
