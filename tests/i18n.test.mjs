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

test('données : chaque texte existe dans les deux langues', () => {
  const data = new URL('data/', ui);
  let count = 0;
  const walk = (node, path) => {
    if (node === null || typeof node !== 'object') return;
    if (!Array.isArray(node) && ('fr' in node || 'en' in node)) {
      for (const lang of ['fr', 'en']) assert.ok(node[lang]?.length > 0, `${path} : ${lang} absent`);
      count += 1;
    } else for (const [k, v] of Object.entries(node)) walk(v, `${path}.${k}`);
  };
  for (const file of readdirSync(data)) walk(JSON.parse(readFileSync(new URL(file, data), 'utf8')), file);
  assert.ok(count > 900, `${count} textes trouvés`);
});

test('documents : les pages pour les joueurs existent dans les deux langues, avec les mêmes sections', () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  const titles = (text) => [...text.matchAll(/^(#+) /gm)].map((m) => m[1].length);
  for (const [fr, en] of [['README.md', 'README.en.md'], ['docs/PORTABLE.md', 'docs/en/PORTABLE.md'], ['docs/TEST-EN-JEU.md', 'docs/en/IN-GAME-TEST.md']]) {
    assert.deepEqual(titles(read(fr)), titles(read(en)), `${fr} et ${en}`);
  }
});
