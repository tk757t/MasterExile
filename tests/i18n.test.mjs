import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { strings, translator } from '../ui/i18n.js';

const ui = new URL('../ui/', import.meta.url);
const files = ['main.js', 'store.js', ...readdirSync(new URL('views/', ui)).map((f) => `views/${f}`)];
const code = files.map((f) => readFileSync(new URL(f, ui), 'utf8')).join('\n');

test('interface : les deux langues ont les mêmes textes, avec les mêmes variables', () => {
  assert.deepEqual(Object.keys(strings.fr).sort(), Object.keys(strings.en).sort());
  const vars = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  for (const id of Object.keys(strings.fr)) assert.deepEqual(vars(strings.fr[id]), vars(strings.en[id]), id);
});

test('interface : chaque texte demandé existe', () => {
  for (const [, id] of code.matchAll(/\bt\('([^']+)'/g)) assert.ok(id in strings.fr, id);
  for (const [, prefix] of code.matchAll(/\bt\(`([^`$]+)\$/g)) {
    assert.ok(Object.keys(strings.fr).some((id) => id.startsWith(prefix)), prefix);
  }
});

test('interface : aucun identifiant défini deux fois', () => {
  const source = readFileSync(new URL('i18n.js', ui), 'utf8');
  for (const block of source.split(/^ {2}(?:fr|en): \{$/m).slice(1)) {
    const ids = [...block.split(/^ {2}\},$/m)[0].replace(/'(?:[^'\\]|\\.)*'|"[^"]*"/g, '""').matchAll(/(\w+):/g)].map((m) => m[1]);
    assert.equal(ids.length, Object.keys(strings.fr).length);
    assert.equal(new Set(ids).size, ids.length, ids.filter((x, i) => ids.indexOf(x) !== i).join());
  }
});

test('interface : espaces insécables en français', () => {
  assert.equal(translator('fr')('colon'), '\u00a0: ');
  assert.equal(translator('en')('colon'), ': ');
});
