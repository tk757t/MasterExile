// Filtre d'objets du jeu : fonctions pures. Écrit pour MasterExile, sans rien reprendre d'un filtre existant.
// Syntaxe : https://pathofexile.com/item-filter/about (lue le 28 décembre 2026).
// Non documenté sur cette page : les commentaires « # » (vus dans des exemples de joueurs), et le sort d'un objet
// qu'aucun bloc ne retient. D'où le dernier bloc Show sans condition. Jamais de bloc qui cache ou réduit un objet.
import { cleanWeights } from './profile.js';

const NAME_MAX = 40;

/** Armes proposées : seulement les classes dont le nom anglais est confirmé. */
export const WEAPONS = Object.freeze([
  { id: 'mace1', name: 'One Hand Maces' },
  { id: 'mace2', name: 'Two Hand Maces' },
  { id: 'quarterstaff', name: 'Quarterstaves' },
  { id: 'spear', name: 'Spears' },
  { id: 'bow', name: 'Bows' },
  { id: 'crossbow', name: 'Crossbows' },
  { id: 'wand', name: 'Wands' },
  { id: 'sceptre', name: 'Sceptres' },
  { id: 'staff', name: 'Staves' },
].map(Object.freeze));

const ARMOUR = ['Body Armours', 'Helmets', 'Gloves', 'Boots', 'Shields', 'Bucklers', 'Foci'];
const DEFENCES = { armour: 'BaseArmour', evasion: 'BaseEvasion', energy_shield: 'BaseEnergyShield' };

const list = (names) => names.map((n) => `"${n}"`).join(' ');
// « == » : nom exact. Sinon « Staves » pourrait aussi retenir « Quarterstaves ».
const classes = (names) => `Class == ${list(names)}`;
// Sans opérateur : le nom peut être complété par le jeu, comme le niveau d'une gemme brute.
const bases = (names) => `BaseType ${list(names)}`;

// Fonds opaques, pour rester lisible sur tout décor. Taille et icône distinguent aussi les catégories.
const look = (size, text, back, border, icon, effect) => [
  `SetFontSize ${size}`, `SetTextColor ${text}`, `SetBackgroundColor ${back}`, `SetBorderColor ${border}`, `MinimapIcon ${icon}`,
  ...(effect ? [`PlayEffect ${effect}`] : []),
];
const LOOKS = {
  currency_top: look(45, '0 0 0', '255 255 255', '200 0 0', '0 Red Star', 'Red'),
  currency: look(42, '255 230 150', '60 40 0', '255 200 60', '1 Yellow Circle'),
  gems: look(41, '170 255 255', '0 50 60', '0 220 220', '0 Cyan Triangle', 'Cyan'),
  uniques: look(40, '255 255 255', '120 45 10', '255 160 90', '0 Orange Diamond', 'Orange'),
  jewellery: look(39, '20 20 20', '255 220 60', '120 60 0', '1 Yellow Hexagon'),
  weapons: look(38, '255 255 255', '120 20 40', '255 150 160', '1 Pink Cross'),
  base: look(37, '255 255 255', '20 60 120', '130 190 255', '1 Blue Pentagon'),
  boots: look(36, '255 255 255', '10 75 40', '120 230 150', '1 Green UpsideDownHouse'),
  weapons_plain: look(35, '230 230 230', '50 50 50', '170 170 170', '2 White Cross'),
  rares: look(33, '255 255 160', '40 40 20', '160 160 80', '2 Grey Square'),
};

/** Blocs du plus au moins important. Le jeu s'arrête au premier bloc qui correspond. */
function blocksFor(input) {
  const { profile, weapons } = input ?? {};
  const chosen = WEAPONS.filter((w) => Array.isArray(weapons) && weapons.includes(w.id)).map((w) => w.name);
  const weights = cleanWeights(profile?.weights, Object.keys(DEFENCES));
  const best = Math.max(...Object.values(weights)); // -Infinity sans défense choisie : aucun bloc
  const block = (code, title, conditions, style = LOOKS[code]) => ({ code, title, lines: [...conditions, ...style] });
  return [
    block('currency_top', 'Monnaies précieuses / Valuable currency',
      [bases(['Exalted Orb', 'Divine Orb', 'Chaos Orb', 'Orb of Annulment', 'Vaal Orb'])]),
    block('currency', 'Monnaies utiles / Useful currency',
      [bases(['Orb of Transmutation', 'Orb of Augmentation', 'Regal Orb', 'Orb of Alchemy', "Artificer's Orb", 'Scroll of Wisdom',
        "Blacksmith's Whetstone", "Armourer's Scrap"])]),
    block('gems', 'Gemmes brutes / Uncut gems', [bases(['Uncut Skill Gem', 'Uncut Support Gem', 'Uncut Spirit Gem'])]),
    block('uniques', 'Objets uniques / Unique items', ['Rarity Unique']),
    block('jewellery', 'Bijoux rares / Rare jewellery', [classes(['Rings', 'Amulets', 'Belts']), 'Rarity Rare']),
    ...(chosen.length ? [block('weapons', 'Vos armes, rares / Your weapons, rare', [classes(chosen), 'Rarity Rare'])] : []),
    ...Object.entries(DEFENCES).filter(([id]) => weights[id] === best).map(([id, word]) => block(`base_${id}`,
      'Armures rares pour votre profil / Rare armour for your profile', [classes(ARMOUR), 'Rarity Rare', `${word} > 0`], LOOKS.base)),
    block('boots', 'Autres bottes rares / Other rare boots', [classes(['Boots']), 'Rarity Rare']),
    ...(chosen.length ? [block('weapons_plain', 'Vos armes, normales et magiques / Your weapons, normal and magic',
      [classes(chosen), 'Rarity <= Magic'])] : []),
    block('rares', 'Autres objets rares / Other rare items', ['Rarity Rare']),
  ];
}

/** Texte sur une seule ligne, sans caractère de contrôle ni de mise en forme invisible. */
const oneLine = (x) => (typeof x === 'string'
  ? [...x.replace(/[\p{C}\p{Z}]+/gu, ' ').trim()].slice(0, NAME_MAX).join('').trim() : '');

export function makeFilter(input) {
  const name = oneLine(input?.name);
  const date = oneLine(input?.date);
  const lines = [
    "# Généré par MasterExile, rien n'est caché.",
    '# Generated by MasterExile, nothing is hidden.',
    ...(name ? [`# Profil / Profile: ${name}`] : []),
    ...(date ? [`# Date: ${date}`] : []),
    '#',
    "# Les noms d'objets sont en anglais. Leur fonctionnement dans un client français n'est pas confirmé.",
    '# Item names are in English. Whether they work in a French client is not confirmed.',
    '#',
    "# This product isn't affiliated with or endorsed by Grinding Gear Games in any way.",
    '',
  ];
  for (const { title, lines: body } of blocksFor(input)) lines.push(`# ${title}`, 'Show', ...body.map((l) => `    ${l}`), '');
  lines.push('# Tout le reste, sans changement / Everything else, unchanged', 'Show', '');
  return lines.join('\r\n');
}

/** Codes de ce qui est mis en valeur, dans l'ordre du fichier. */
export const filterSummary = (input) => blocksFor(input).map((b) => b.code);
