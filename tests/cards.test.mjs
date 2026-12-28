import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../ui/data/cards.json', import.meta.url), 'utf8'));
const { cards, sources } = data;
const ids = cards.map((card) => card.id);
const CATEGORIES = ['stat', 'currency', 'item', 'mechanic', 'gem'];
const REQUIRED = ['title', 'what', 'when', 'mistake'];
const FIELDS = ['id', 'category', 'sources', ...REQUIRED, 'steps', 'details', 'see', 'confirm', 'keywords'];

const checkText = (text, max, where) => {
  assert.deepEqual(Object.keys(text ?? {}).sort(), ['en', 'fr'], `${where} : français et anglais`);
  for (const lang of ['fr', 'en']) {
    const value = text[lang];
    assert.ok(typeof value === 'string' && value !== '' && value === value.trim(), `${where}.${lang} : vide ou mal rogné`);
    assert.ok(value.length <= max, `${where}.${lang} : ${value.length} caractères`);
    assert.doesNotMatch(value, /[\u00a0\u202f]/, `${where}.${lang} : espace insécable`);
  }
};

test('fiches : version du jeu et date de vérification', () => {
  assert.match(data.gameVersion, /^\d+\.\d+\.\d+$/);
  assert.match(data.checked, /^\d{4}-\d{2}-\d{2}$/);
});

test('fiches : identifiants uniques, les quatre premières présentes', () => {
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ['death', 'resistances', 'item-rarity', 'permanent-bonuses']) assert.ok(ids.includes(id), id);
});

test('fiches : catégories et champs du contrat', () => {
  for (const card of cards) {
    assert.ok(CATEGORIES.includes(card.category), `${card.id} : ${card.category}`);
    for (const field of Object.keys(card)) assert.ok(FIELDS.includes(field), `${card.id} : champ inconnu ${field}`);
    if ('confirm' in card) assert.equal(card.confirm, true, card.id);
  }
});

test('fiches : textes dans les deux langues, 220 caractères au plus, 160 par étape', () => {
  for (const card of cards) {
    for (const field of REQUIRED) checkText(card[field], 220, `${card.id}.${field}`);
    if ('details' in card) checkText(card.details, 220, `${card.id}.details`);
    if ('steps' in card) {
      assert.ok(Array.isArray(card.steps) && card.steps.length > 0, `${card.id}.steps`);
      card.steps.forEach((step, i) => checkText(step, 160, `${card.id}.steps[${i}]`));
    }
  }
});

test('fiches : sources en https, toutes connues et toutes utilisées', () => {
  for (const [id, url] of Object.entries(sources)) assert.equal(new URL(url).protocol, 'https:', id);
  for (const card of cards) {
    assert.ok(Array.isArray(card.sources) && card.sources.length > 0, `${card.id} : sans source`);
    for (const id of card.sources) assert.ok(Object.hasOwn(sources, id), `${card.id} : source inconnue ${id}`);
  }
  assert.deepEqual([...new Set(cards.flatMap((card) => card.sources))].sort(), Object.keys(sources).sort());
});

test('fiches : « voir aussi » mène à une autre fiche existante', () => {
  for (const card of cards) {
    for (const id of card.see ?? []) {
      assert.ok(ids.includes(id), `${card.id} : fiche inconnue ${id}`);
      assert.notEqual(id, card.id, `${card.id} renvoie à elle-même`);
    }
  }
});

test('fiche « death » : à confirmer en jeu, renvoie aux résistances', () => {
  const death = cards.find((card) => card.id === 'death');
  assert.equal(death.confirm, true);
  assert.deepEqual(death.see, ['resistances']);
});
