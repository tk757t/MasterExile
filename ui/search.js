// Recherche dans les fiches : fonctions pures. Sans accents ni majuscules, chaque mot doit être trouvé.
import { normalize } from './item/patterns.js';

// Pluriel ignoré : « orbes » trouve « orbe », « résistances » trouve « résistance ».
const singular = (word) => (word.length > 3 ? word.replace(/[sx]$/, '') : word);
const words = (text) => normalize(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(singular);

/**
 * entries : [ { title, text } ] dans la langue affichée.
 * Rend les fiches qui contiennent tous les mots, titre d'abord ; le dernier mot peut être incomplet.
 */
export function searchEntries(entries, query) {
  const wanted = words(query);
  if (!wanted.length) return [...entries];
  const has = (list, word) => list.some((w) => w.startsWith(word));
  return entries.map((entry, index) => {
    const title = words(entry.title);
    const all = [...title, ...words(entry.text)];
    if (!wanted.every((w) => has(all, w))) return null;
    return { entry, index, score: wanted.filter((w) => has(title, w)).length };
  }).filter(Boolean).sort((a, b) => b.score - a.score || a.index - b.index).map((x) => x.entry);
}
