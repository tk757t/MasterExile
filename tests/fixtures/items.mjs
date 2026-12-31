// Textes FABRIQUÉS pour les tests : aucun ne vient d'une vraie copie faite en jeu.
// Structure anglaise : exemples publiés (voir docs/SOURCES.md). Structure française : libellés des fichiers du jeu, ordre et suffixes non vérifiés en jeu.
const lines = (...parts) => parts.join('\r\n');
const SEP = '--------';

export const en = {
  normal: lines('Item Class: Boots', 'Rarity: Normal', 'Rawhide Boots', SEP, 'Evasion Rating: 14', SEP, 'Item Level: 3'),
  magic: lines('Item Class: One Hand Maces', 'Rarity: Magic', 'Heavy Wooden Club of Ease', SEP,
    'Physical Damage: 7-13 (augmented)', 'Critical Hit Chance: 5.00%', 'Attacks per Second: 1.52 (augmented)', SEP,
    'Requires: Level 4, 10 Str', SEP, 'Item Level: 6', SEP, 'Adds 1 to 3 Physical Damage', '5% increased Attack Speed'),
  rare: lines('Item Class: Rings', 'Rarity: Rare', 'Grim Loop', 'Ruby Ring', SEP, 'Requires: Level 12', SEP,
    'Item Level: 14', SEP, '+22% to Fire Resistance (implicit)', SEP, '+18 to maximum Life', '+9% to Cold Resistance',
    'Adds 1 to 4 Fire damage to Attacks', '+7 to Strength'),
  unique: lines('Item Class: Helmets', 'Rarity: Unique', 'Test Crown', 'Rusted Greathelm', SEP,
    'Quality: +17% (augmented)', 'Armour: 34 (augmented)', SEP, 'Item Level: 65', SEP, '+21 to Dexterity',
    'Your steps remember every stone', SEP, 'A made-up line of flavour text.', SEP, 'Corrupted'),
  detailed: lines('Item Class: Boots', 'Rarity: Rare', 'Dusk Trail', 'Charmed Shoes', SEP, 'Quality: +20% (augmented)',
    'Evasion Rating: 245 (augmented)', 'Energy Shield: 76 (augmented)', SEP, 'Requires: Level 70, 51 Dex, 51 Int', SEP,
    'Sockets: S ', SEP, 'Item Level: 71', SEP, '+18% to Fire Resistance (rune)', SEP,
    '{ Prefix Modifier "Aqua" (Tier: 4) — Mana }', '+77(65-79) to maximum Mana',
    '{ Suffix Modifier "of Exile" (Tier: 2) — Chaos, Resistance }', '+20(20-23)% to Chaos Resistance'),
  unidentified: lines('Item Class: Belts', 'Rarity: Rare', 'Rawhide Belt', SEP, 'Item Level: 9', SEP, 'Unidentified'),
};

export const fr = {
  normal: lines("Classe d'objet: Bottes", 'Rareté: Normal', 'Bottes en cuir brut', SEP, "Score d'Évasion: 14", SEP, "Niveau de l'objet: 3"),
  magic: lines("Classe d'objet: Masses à une main", 'Rareté: Magique', "Gourdin lourd de l'aisance", SEP,
    'Dégâts Physiques: 7-13 (augmented)', 'Chances de Touche critique: 5,00%', 'Attaques par seconde: 1,52 (augmented)', SEP,
    'Prérequis : Niveau 4, 10 For', SEP, "Niveau de l'objet: 6", SEP, 'Ajoute 1 à 3 Dégâts Physiques',
    "5% d'Augmentation de la Vitesse d'Attaque"),
  rare: lines("Classe d'objet: Bagues", 'Rareté: Rare', 'Boucle sinistre', 'Bague en rubis', SEP, 'Prérequis : Niveau 12', SEP,
    "Niveau de l'objet: 14", SEP, '+22% à la Résistance au feu (implicit)', SEP, '+18 de Vie maximale',
    '+9% à la Résistance au froid', 'Ajoute 1 à 4 Dégâts de Feu aux Attaques', '+7 de Force'),
  unique: lines("Classe d'objet: Casques", 'Rareté: Unique', 'Couronne de test', 'Grand heaume rouillé', SEP,
    'Qualité: +17% (augmented)', 'Armure: 34 (augmented)', SEP, "Niveau de l'objet: 65", SEP, '+21 de Dextérité',
    'Vos pas se souviennent de chaque pierre', SEP, "Une phrase d'ambiance inventée.", SEP, 'Corrompu'),
  detailed: lines("Classe d'objet: Bottes", 'Rareté: Rare', 'Piste du crépuscule', 'Souliers charmés', SEP, 'Qualité: +20% (augmented)',
    "Score d'Évasion: 245 (augmented)", "Bouclier d'énergie: 76 (augmented)", SEP, 'Prérequis : Niveau 70, 51 Dex, 51 Int', SEP,
    'Châsses: S ', SEP, "Niveau de l'objet: 71", SEP, '+18% à la Résistance au feu (rune)', SEP,
    '{ Préfixe : « Aqua » (Palier : 4) — Mana }', '+77(65-79) de Mana maximal',
    "{ Suffixe : « de l'exil » (Palier : 2) — Chaos, Résistance }", '+20(20-23)% à la Résistance au chaos'),
  unidentified: lines("Classe d'objet: Ceintures", 'Rareté: Rare', 'Ceinture en cuir brut', SEP, "Niveau de l'objet: 9", SEP, 'Non identifié'),
};

export const others = {
  foreign: 'Bonjour, on se retrouve à 20 h ?\nApporte le dessert.',
  separatorOnly: 'Note: penser au pain\n--------\nEt au lait',
  empty: '',
  blank: ' \r\n\t\r\n',
  huge: `Item Class: Rings\r\nRarity: Rare\r\n${'x'.repeat(200000)}`,
};
