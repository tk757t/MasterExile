import test from 'node:test';
import assert from 'node:assert/strict';
import { searchEntries } from '../ui/search.js';

const entries = [
  { title: 'Les résistances', text: 'Le feu, le froid et la foudre.' },
  { title: 'Vitesse de déplacement', text: 'Surtout sur les bottes.' },
  { title: 'Orbe d’augmentation', text: 'Ajoute un effet. Ne donne pas de résistance à coup sûr.' },
];
const found = (q) => searchEntries(entries, q).map((e) => e.title);

test('recherche : accents, majuscules, début de mot, ordre', () => {
  assert.deepEqual(found('RESIST'), ['Les résistances', 'Orbe d’augmentation']);
  assert.deepEqual(found('vitesse bot'), ['Vitesse de déplacement']);
  assert.deepEqual(found('augmentation'), ['Orbe d’augmentation']);
  assert.deepEqual(found('zzz'), []);
  assert.equal(found('  ').length, 3);
  assert.equal(found('.*(').length, 3);
});

test('recherche : le pluriel ne change rien', () => {
  assert.deepEqual(found('orbes'), ['Orbe d’augmentation']);
  assert.deepEqual(found('résistance'), found('résistances'));
});
