// Explication d'une gemme copiée depuis le jeu : ses inconvénients d'abord. Fonctions pures, sans exception.
// Règle : aucun texte ne disparaît ; chaque ligne est dans `drawbacks`, `effects` ou `rest`. Contrat : docs/CONTRAT-PHASE-2.md.
// Les mots sont cherchés dans le texte de la gemme, sans accents ni majuscules. Dans le doute, une baisse est signalée.
// Français : formulations non vérifiées en jeu.
import { HELP, UNUSABLE, normalize } from './patterns.js';

const TYPES = new Map([['skill_gem', 'skill'], ['support_gem', 'support'], ['spirit_gem', 'spirit']]);
const MAX_LINE = 1000; // aucune ligne utile n'est plus longue ; au-delà, elle est gardée sans être analysée

const ABOUT = /^(?:this is a support gem|ceci est une gemme de soutien|cette gemme est une gemme de soutien|skills can be managed|note:|commentaire:)/;
const MULTIPLIER = /^(?:.*\bcost\b.*\bmultiplier|multiplicateur de cout.*): ?(\d{1,9}(?:\.\d{1,4})?) ?%/;
const RESERVATION = /\badditional (?:spirit )?reservation\b|\breserves? .*\badditional\b|\breservation supplementaire\b|\breservent? .*\bsupplementaire/;

// Une phrase peut contenir un avantage et un inconvénient : chaque partie est jugée seule.
const CLAUSES = /[.;] |, | but | mais | and (?=\d|less |reduced |cannot |can't )| et (?=\d|moins |ne )/;

// Hausses qui gênent le joueur : coût, réservation, recharge, durée, dégâts qu'il subit.
const PAINS = '(?:costs?|couts?|reservation|cooldowns?|temps de recharge(?:ment)?|(?:cast|use|reload) times?|temps d\'(?:incantation|utilisation)|damage taken|degats subis)';
const UP = '(?:increased|more|longer|higher|additional|augmentation|davantage|plus)';
const MORE_COST = new RegExp(`\\b${UP} (?:\\S+ ){0,3}${PAINS}\\b(?! (?:efficiency|recovery))`
  + `|\\b(?:costs?|coutent?|takes?|subi(?:t|ssez|ssent)) (?:\\S+ ){0,4}(?:d')?${UP}\\b|\\breserves? (?:\\S+ ){0,3}more\\b`);

const WORDS = [
  ['cannot', /\bcannot\b|\bcan't\b|\bunable to\b|\bpreventing\b|\bne (?:peut|peuvent) (?!que\b)|\bempechant\b|\bincapables?\b/],
  ['loses', /\bloses?\b|\bsacrifices?\b|\bno longer\b|\b(?:deals?|dealing) no\b|\bperd(?:ez|ent)?\b|\bsacrifi(?:e|ez|ent)\b|\baucune?\b/],
  ['more', MORE_COST],
  // « au moins » et « à moins que » ne sont pas des baisses.
  ['less', /\bless\b|(?<!\bau )(?<!\ba )\bmoins\b|\bperte de\b|\bat the expense of\b/],
  ['reduced', /\breduced\b|\blowers?\b|\bsmaller\b|\breduction\b|\breduite?s?\b|\bdiminue(?:nt)?\b|\bplus petite?s?\b/],
  ['instead', /\binstead\b|\ba la place\b|\bau lieu d/],
  ['only', /\bonly\b|\buniquement\b|\bseulement\b/],
];

// Baisser ceci aide le joueur. « Cost Efficiency » et « Cooldown Recovery Rate » sont l'inverse : les baisser le gêne.
const GOOD_LOSS = [
  /\b(?:less|reduced|lowers?|moins|reduction|reduite?s?|diminue(?:nt)?) (?:(?!damage|speed|degats|vitesse)\S+ ){0,4}(?:costs?|couts?|reservation|cooldowns?|temps de recharge(?:ment)?|requirements?|prerequis|(?:cast|use|reload) time|temps d'(?:incantation|utilisation))\b/,
  /\bdamage taken\b|\bdegats subis\b|\b(?:you|vous) (?:take|subissez)\b/,
];
const REVERSED = /\befficiency\b|\befficacite\b|\brecovery\b|\brecuperation\b/;
const ENEMIES = /^(?:(?:les|nearby|causing|makes?) )?(?:enemies|ennemis)\b(?!.*\b(?:take|subissent)\b)/;
const GOOD_CANNOT = /\b(?:cannot|can't) be (?:evaded|blocked|dodged|parried|deflected|interrupted|stunned)\b|\bne (?:peut|peuvent) pas etre (?:evitee?s?|bloquee?s?|interrompue?s?|etourdie?s?)\b/;
// Dit seulement quelles aptitudes la gemme accepte.
const ACCEPTS = /^(?:cannot support|can only support|only supports?|supports only|ne peut (?:pas )?(?:soutenir|modifier))\b/;

function helpsPlayer(clause, code) {
  if (ENEMIES.test(clause) || ACCEPTS.test(clause)) return true;
  if (code === 'cannot') return GOOD_CANNOT.test(clause);
  return (code === 'less' || code === 'reduced') && !REVERSED.test(clause) && GOOD_LOSS.some((good) => good.test(clause));
}

/** Code d'inconvénient d'une ligne normalisée, ou null. */
function drawbackOf(norm) {
  const multiplier = norm.match(MULTIPLIER);
  if (multiplier) return Number(multiplier[1]) > 100 ? 'cost' : null;
  if (RESERVATION.test(norm)) return 'reservation';
  const clauses = norm.split(CLAUSES);
  for (const [code, word] of WORDS) {
    if (clauses.some((clause) => word.test(clause) && !helpsPlayer(clause, code))) return code;
  }
  return null;
}

const list = (value) => (Array.isArray(value) ? value : []);
const text = (value) => (typeof value === 'string' && value.trim() ? value : null);
const textsOf = (rows) => list(rows).map((row) => text(row?.raw)).filter(Boolean);

/** Lignes d'un rappel entre parenthèses, sur une ou plusieurs lignes. Une parenthèse jamais fermée n'en est pas un. */
function reminders(norms) {
  const found = new Set();
  let open = -1;
  norms.forEach((norm, i) => {
    if (norm.startsWith('(')) open = i;
    if (open === -1 || !norm.endsWith(')')) return;
    for (let k = open; k <= i; k += 1) found.add(k);
    open = -1;
  });
  return found;
}

/** Ligne de mots-clés (« Spell, Fire ») : courte, sans nombre ni point. */
const isTags = (norm) => !/[\d.:%]/.test(norm) && norm.split(',').every((tag) => tag.trim().split(' ').length <= 3);

function findCard(gems, name, lang) {
  if (!name) return null;
  const wanted = normalize(name, lang);
  return list(gems).find((card) => ['fr', 'en'].some((l) => text(card?.names?.[l]) && normalize(card.names[l], l) === wanted)) ?? null;
}

/** Forme du résultat : docs/CONTRAT-PHASE-2.md. */
export function explainGem(item, data) {
  const lang = item?.lang === 'fr' ? 'fr' : 'en';
  const name = text(item?.base) ?? text(item?.name);
  const type = TYPES.get(item?.itemClass) ?? null;
  const result = { name, type, known: findCard(data?.gems, name, lang), drawbacks: [], effects: [], rest: [], pitfalls: [] };

  const clean = (raw) => (raw.length > MAX_LINE ? '' : normalize(raw, lang));
  const add = (raw, norm, otherwise) => {
    const code = drawbackOf(norm);
    if (code) result.drawbacks.push({ raw, code });
    else otherwise.push(raw);
  };

  // Une propriété sans inconvénient (niveau, coût de base…) n'est pas un effet.
  for (const raw of textsOf(item?.properties)) add(raw, clean(raw), result.rest);
  for (const raw of textsOf(item?.lines)) add(raw, clean(raw), result.effects);

  const notes = list(item?.notes).filter(text);
  const norms = notes.map(clean);
  const aside = reminders(norms);
  const isHelp = (norm) => !norm || HELP.test(norm) || UNUSABLE.test(norm) || ABOUT.test(norm);
  const first = norms.findIndex((norm) => !isHelp(norm));
  notes.forEach((raw, i) => {
    const norm = norms[i];
    if (isHelp(norm) || aside.has(i)) result.rest.push(raw);
    else if (i === first && isTags(norm) && !drawbackOf(norm)) result.rest.push(raw);
    else if (MULTIPLIER.test(norm) || /^(?:cost|cout|reservation|level|niveau)\b[^:]{0,20}:/.test(norm)) add(raw, norm, result.rest);
    else add(raw, norm, result.effects);
  });

  const has = (code) => result.drawbacks.some((d) => d.code === code);
  const useful = { same_family: type === 'support', attributes: type === 'support', cost: has('cost'), spirit: type === 'spirit' || has('reservation') };
  result.pitfalls = Object.keys(useful).filter((code) => useful[code] && data?.rules && Object.hasOwn(data.rules, code));
  return result;
}
