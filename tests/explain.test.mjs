import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (name) => JSON.parse(readFileSync(new URL(`../ui/data/${name}`, import.meta.url), 'utf8'));
const { stats } = read('stats.json');
const explain = read('explain.json');
const filled = (text) => typeof text === 'string' && text.trim() !== '';

test('stats.json : identifiants uniques et deux libellés', () => {
  const ids = stats.map((stat) => stat.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const { id, label } of stats) {
    assert.ok(filled(label?.fr), `${id} : libellé français`);
    assert.ok(filled(label?.en), `${id} : libellé anglais`);
  }
});

test('explain.json : version du jeu et date de vérification', () => {
  assert.match(explain.gameVersion, /^\d+\.\d+\.\d+$/);
  assert.match(explain.checked, /^\d{4}-\d{2}-\d{2}$/);
});

test('une explication par statistique, et aucune en trop', () => {
  assert.deepEqual(Object.keys(explain.stats).sort(), stats.map((stat) => stat.id).sort());
});

test('chaque explication tient en 160 caractères, dans les deux langues', () => {
  for (const [id, entry] of Object.entries(explain.stats)) {
    for (const part of ['what', 'who']) {
      for (const lang of ['fr', 'en']) {
        const text = entry[part]?.[lang];
        assert.ok(filled(text), `${id}.${part}.${lang} est vide`);
        assert.ok(text.length <= 160, `${id}.${part}.${lang} : ${text.length} caractères`);
      }
    }
  }
});

test('chaque source citée existe, en https, et chaque source sert', () => {
  for (const [key, url] of Object.entries(explain.sources)) {
    assert.equal(new URL(url).protocol, 'https:', key);
  }
  const used = new Set();
  for (const [id, { source }] of Object.entries(explain.stats)) {
    assert.ok(Object.hasOwn(explain.sources, source), `${id} : source inconnue ${source}`);
    used.add(source);
  }
  assert.deepEqual([...used].sort(), Object.keys(explain.sources).sort());
});
