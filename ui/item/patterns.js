// Vocabulaire du jeu, en français et en anglais : classes, libellés et formulations des effets.
//
// Une formulation est un modèle comparé à la ligne ENTIÈRE, nombres mis de côté :
//   #        un nombre sans signe        +#   un nombre signé (+20 ou -20)
//   [a|b]    l'un ou l'autre             [a|] facultatif
// Les modèles sont développés au chargement dans une table : reconnaître une ligne est une simple recherche,
// sans expression régulière qui pourrait s'emballer, et une condition en plus (« si… ») empêche toute reconnaissance.
// « formulation non vérifiée » : phrase plausible, jamais comparée au texte du jeu.

/** Forme commune : sans accents, majuscules, espaces spéciaux ni apostrophes courbes ; point décimal. */
export function normalize(text, lang) {
  return text.normalize('NFD').replace(/[\p{M}\u200b-\u200d\ufeff]/gu, '').toLowerCase()
    .replace(/[’‘ʼ]/g, "'").replace(/[−–‑]/g, '-')
    .replace(/(\d)[\u00a0\u202f](?=\d{3}(?!\d))/g, '$1')
    .replace(/\s+/g, ' ').replace(/ (?=[:%])/g, '')
    .replace(/(\d),(?=(\d+))/g, (all, digit, next) => (lang === 'en' && next.length === 3 ? digit : `${digit}.`))
    .trim();
}

const table = (entries) => {
  const map = new Map();
  for (const [id, labels] of Object.entries(entries)) for (const label of labels) map.set(normalize(label), id);
  return map;
};

export const RARITIES = {
  en: table({ normal: ['Normal'], magic: ['Magic'], rare: ['Rare'], unique: ['Unique'], gem: ['Gem'], currency: ['Currency'] }),
  fr: table({
    normal: ['Normal', 'Normale'], magic: ['Magique'], rare: ['Rare'], unique: ['Unique'],
    gem: ['Gemme'], currency: ['Objet monétaire', 'Monnaie'], // formulation non vérifiée
  }),
};

export const CLASSES = {
  en: table({
    ring: ['Rings'], amulet: ['Amulets'], belt: ['Belts'], gloves: ['Gloves'], boots: ['Boots'], body: ['Body Armours'],
    helmet: ['Helmets'], shield: ['Shields'], buckler: ['Bucklers'], focus: ['Foci', 'Focus', 'Focuses'], quiver: ['Quivers'],
    mace1: ['One Hand Maces'], mace2: ['Two Hand Maces'], sword1: ['One Hand Swords'], sword2: ['Two Hand Swords'],
    axe1: ['One Hand Axes'], axe2: ['Two Hand Axes'], quarterstaff: ['Quarterstaves'], spear: ['Spears'], bow: ['Bows'],
    crossbow: ['Crossbows'], wand: ['Wands'], sceptre: ['Sceptres'], staff: ['Staves'], talisman: ['Talismans'],
    dagger: ['Daggers'], claw: ['Claws'], flail: ['Flails'], charm: ['Charms'], life_flask: ['Life Flasks'],
    mana_flask: ['Mana Flasks'], jewel: ['Jewels'], skill_gem: ['Skill Gems'], support_gem: ['Support Gems'],
    spirit_gem: ['Spirit Gems'], currency: ['Stackable Currency', 'Currency'], waystone: ['Waystones'],
  }),
  fr: table({
    ring: ['Bagues'], amulet: ['Amulettes'], belt: ['Ceintures'], gloves: ['Gants'], boots: ['Bottes'], body: ['Armures'],
    helmet: ['Casques'], shield: ['Boucliers', 'Pavois', 'Targes', 'Écus'], buckler: ['Bocles'], focus: ['Focus'],
    quiver: ['Carquois'], mace1: ['Masses à une main'], mace2: ['Masses à deux mains'], sword1: ['Épées à une main'],
    sword2: ['Épées à deux mains'], axe1: ['Haches à une main'], axe2: ['Haches à deux mains'],
    quarterstaff: ['Bâtons de combat'], spear: ['Lances'], bow: ['Arcs'], crossbow: ['Arbalètes'], wand: ['Baguettes'],
    sceptre: ['Sceptres'], staff: ['Bâtons'], talisman: ['Talismans'], dagger: ['Dagues'], claw: ['Griffes'],
    flail: ["Fléaux d'armes"], charm: ['Charmes'], life_flask: ['Flacons de Vie'], mana_flask: ['Flacons de Mana'],
    jewel: ['Joyaux'], skill_gem: ["Gemmes d'aptitude"], support_gem: ['Gemmes de soutien'],
    currency: ['Objets monétaires', 'Objets monétaires empilables'],
    spirit_gem: ["Gemmes d'Esprit"], waystone: ['Pierres de passage'], // formulation non vérifiée
  }),
};

/** Libellés devant « : ». Les noms en majuscules sont des champs de l'objet, les autres des propriétés. */
export const LABELS = {
  en: table({
    CLASS: ['Item Class'], RARITY: ['Rarity'], QUALITY: ['Quality'], ITEM_LEVEL: ['Item Level'],
    REQUIRES: ['Requires', 'Requirements'], NOTE: ['Note'],
    armour: ['Armour'], evasion: ['Evasion Rating', 'Evasion'], energy_shield: ['Energy Shield'], ward: ['Runic Ward', 'Ward'],
    block: ['Block chance', 'Chance to Block'], spirit: ['Spirit'], phys_damage: ['Physical Damage'], fire_damage: ['Fire Damage'],
    cold_damage: ['Cold Damage'], lightning_damage: ['Lightning Damage'], chaos_damage: ['Chaos Damage'],
    elemental_damage: ['Elemental Damage'], crit_chance: ['Critical Hit Chance'], attacks_per_second: ['Attacks per Second'],
    reload_time: ['Reload Time'], sockets: ['Sockets'], stack: ['Stack Size'], gem_level: ['Level'],
  }),
  fr: table({
    CLASS: ["Classe d'objet"], RARITY: ['Rareté'], QUALITY: ['Qualité'], ITEM_LEVEL: ["Niveau de l'objet", "Niveau d'objet"],
    REQUIRES: ['Prérequis'],
    armour: ['Armure'], evasion: ["Score d'Évasion", 'Évasion'], energy_shield: ["Bouclier d'énergie"], ward: ['Sauvegarde runique'],
    phys_damage: ['Dégâts Physiques'], crit_chance: ['Chances de Touche critique'], attacks_per_second: ['Attaques par seconde'],
    // Suite : formulation non vérifiée
    NOTE: ['Note', 'Remarque'], block: ['Chances de Blocage', 'Chances de bloquer'], spirit: ['Esprit'],
    fire_damage: ['Dégâts de Feu'], cold_damage: ['Dégâts de Froid'], lightning_damage: ['Dégâts de Foudre'],
    chaos_damage: ['Dégâts de Chaos'], elemental_damage: ['Dégâts Élémentaires'],
    reload_time: ['Temps de Rechargement', 'Durée de Rechargement'], sockets: ['Châsses'],
    stack: ['Taille de la pile', 'Taille de pile'], gem_level: ['Niveau'],
  }),
};

export const REQUIREMENTS = table({
  level: ['Level', 'Niveau'], str: ['Str', 'Strength', 'For', 'Force'],
  dex: ['Dex', 'Dexterity', 'Dextérité'], int: ['Int', 'Intelligence'],
});

/** Lignes seules sur l'état de l'objet. `note` : gardée telle quelle dans les notes. */
export const STATES = table({
  corrupted: ['Corrupted', 'Corrompu', 'Corrompue'],
  unidentified: ['Unidentified', 'Non identifié', 'Non identifiée'],
  locked: ['Mirrored', 'Sanctified', 'Reflété', 'Sanctifié'], // ne se modifie plus
  note: ['Split', 'Divisé'], // français : formulation non vérifiée
});

/** Suffixes entre parenthèses à la fin d'une ligne d'effet ; ceux qui donnent l'origine de la ligne ont un `kind`. */
export const SUFFIXES = table({
  implicit: ['implicit', 'implicite'], rune: ['rune', 'runique'], enchant: ['enchant', 'enchantement'],
  other: ['crafted', 'desecrated', 'fractured', 'augmented', 'unmet',
    'fabriqué', 'profané', 'fracturé', 'augmenté'], // français : formulation non vérifiée
});

/** Début d'un mode d'emploi. Français : formulation non vérifiée. */
export const HELP = /^(?:right click|shift click|place into|can only be equipped|clic droit|faites un clic|placez|ne peut etre equipe)/;
export const UNUSABLE = /^(?:you cannot use this item|vous ne pouvez pas utiliser cet objet)/;

// ---- Effets ----

const RES = [['fire', 'Fire', 'au feu'], ['cold', 'Cold', 'au froid'], ['lightning', 'Lightning', 'à la foudre'], ['chaos', 'Chaos', 'au chaos']];
const DAMAGE = [['phys', 'Physical', 'Physiques'], ['fire', 'Fire', 'de Feu'], ['cold', 'Cold', 'de Froid'],
  ['lightning', 'Lightning', 'de Foudre'], ['chaos', 'Chaos', 'de Chaos']];
const ATTRIBUTES = [['str', 'Strength', 'de Force'], ['dex', 'Dexterity', 'de Dextérité'], ['int', 'Intelligence', "d'Intelligence"]];
const pairs = (list) => list.flatMap((a, i) => list.slice(i + 1).map((b) => [a, b]));

// [statistiques, modèle, option]
// Options : 'global' = jamais compté dans les propriétés de l'objet ; 'local' = compris seulement s'il y est compté ;
// 'opposite' = la valeur change de signe.
// « increased » et « d'Augmentation » couvrent aussi « reduced » et « de Réduction », en négatif.
const EFFECTS = {
  en: [
    ['life', '+# to maximum Life'],
    ['life_inc', '#% increased maximum Life'],
    ['life_regen', '[# Life Regeneration|Regenerate # Life] per second'],
    ['life_on_kill', 'Gain # Life per [enemy|enemies] killed'],
    ['life_leech', '[Leech|Leeches] #% of Physical [Attack|] Damage as Life'],
    ['mana', '+# to maximum Mana'],
    ['mana_inc', '#% increased maximum Mana'],
    ['mana_regen_inc', '#% increased Mana Regeneration Rate'],
    ['mana_on_kill', 'Gain # Mana per [enemy|enemies] killed'],
    ['mana_leech', '[Leech|Leeches] #% of Physical [Attack|] Damage as Mana'],
    ['spirit', '+# to Spirit'],
    ...RES.map(([id, name]) => [`res_${id}`, `+#% to ${name} Resistance`]),
    ...pairs(RES).map(([a, b]) => [`res_${a[0]} res_${b[0]}`, `+#% to ${a[1]} and ${b[1]} [Resistance|Resistances]`]),
    ['res_all', '+#% to all Elemental Resistances'],
    ...RES.map(([, name]) => ['max_res', `+#% to Maximum ${name} Resistance`]),
    ['armour', '+# to Armour'],
    ['evasion', '+# to Evasion Rating'],
    ['energy_shield', '+# to [maximum|] Energy Shield'],
    ['armour_inc', '#% increased Armour'],
    ['evasion_inc', '#% increased Evasion [Rating|]'],
    ['energy_shield_inc', '#% increased Energy Shield'],
    ['energy_shield_inc', '#% increased maximum Energy Shield', 'global'],
    ['armour_inc evasion_inc', '#% increased Armour and Evasion [Rating|]'],
    ['armour_inc energy_shield_inc', '#% increased Armour and Energy Shield'],
    ['evasion_inc energy_shield_inc', '#% increased Evasion [Rating|] and Energy Shield'],
    ['armour_inc evasion_inc energy_shield_inc', '#% increased Armour, Evasion [Rating|] and Energy Shield'],
    ['armour_inc evasion_inc energy_shield_inc', '#% increased Global Armour, Evasion and Energy Shield', 'global'],
    ['energy_shield_recharge', '#% faster start of Energy Shield Recharge'],
    ['block', '+#% to Block chance'],
    ['block', '#% increased Block chance', 'local'],
    ['stun_threshold', '+# to Stun Threshold'],
    ...DAMAGE.map(([, name]) => ['thorns', `# to # ${name} Thorns damage`]),
    ...ATTRIBUTES.map(([id, name]) => [id, `+# to ${name}`]),
    ...pairs(ATTRIBUTES).map(([a, b]) => [`${a[0]} ${b[0]}`, `+# to ${a[1]} and ${b[1]}`]),
    ['all_attributes', '+# to all Attributes'],
    ['less_requirements', '#% increased Attribute Requirements', 'opposite'],
    ['move_speed', '#% increased Movement Speed'],
    ['attack_speed', '#% increased Attack Speed'],
    ['cast_speed', '#% increased Cast Speed'],
    ...DAMAGE.flatMap(([id, name]) => [
      [`add_${id}`, `Adds # to # ${name} Damage`],
      [`add_${id}`, `Adds # to # ${name} Damage to Attacks`, 'global'],
      [`${id}_inc`, `#% increased ${name} Damage`],
    ]),
    ['phys_inc', '#% increased Global Physical Damage', 'global'],
    ['elemental_attack_inc', '#% increased Elemental Damage with Attacks'],
    ['spell_inc', '#% increased Spell Damage'],
    ['crit_chance_inc', '#% increased Critical Hit Chance'],
    ['crit_chance_add', '+#% to Critical Hit Chance'],
    ['crit_damage', '#% increased Critical Damage Bonus'],
    ['crit_damage', '+#% to Critical Damage Bonus'],
    ['accuracy', '+# to Accuracy Rating'],
    ['level_spell', '+# to Level of all Spell Skills'],
    ['level_melee', '+# to Level of all Melee Skills'],
    ['level_projectile', '+# to Level of all Projectile Skills'],
    ['level_minion', '+# to Level of all Minion Skills'],
    ['minion_damage', 'Minions deal #% increased Damage'],
    ['minion_life', 'Minions have #% increased maximum Life'],
    ['rarity', '#% increased Rarity of Items found'],
    ['light_radius', '#% increased Light Radius'],
  ],
  fr: [
    ['life', '+# de Vie maximale'],
    ['life_inc', "#% d'Augmentation de [la|] Vie maximale"], // formulation non vérifiée
    ['life_regen', '# de Vie Régénérée par seconde'],
    ['life_on_kill', 'Vous gagnez # de Vie par Ennemi Tué'],
    // formulation non vérifiée
    ['life_leech', "[Drain de|Draine|Vous drainez] #% des Dégâts [Physiques|Physiques d'Attaque|d'Attaque Physiques|des Attaques Physiques] en Vie"],
    ['mana', '+# de Mana maximal'],
    ['mana_inc', "#% d'Augmentation [de|du] Mana maximal"], // formulation non vérifiée
    ['mana_regen_inc', "#% d'Augmentation [de|du] Taux de Régénération de Mana"],
    ['mana_on_kill', 'Vous gagnez # de Mana par Ennemi Tué'],
    // formulation non vérifiée
    ['mana_leech', "[Drain de|Draine|Vous drainez] #% des Dégâts [Physiques|Physiques d'Attaque|d'Attaque Physiques|des Attaques Physiques] en Mana"],
    ['spirit', "+# d'Esprit"],
    ...RES.map(([id, , name]) => [`res_${id}`, `+#% à la Résistance ${name}`]),
    // formulation non vérifiée
    ...pairs(RES).map(([a, b]) => [`res_${a[0]} res_${b[0]}`, `+#% [aux Résistances|à la Résistance] ${a[2]} et ${b[2]}`]),
    ['res_all', '+#% à toutes les Résistances Élémentaires'],
    ...RES.map(([, , name]) => ['max_res', `+#% à la Résistance maximale ${name}`]), // formulation non vérifiée
    ['armour', "+# à l'Armure"],
    ['evasion', "+# au Score d'Évasion"],
    ['energy_shield', "+# de Bouclier d'énergie [maximal|]"],
    ['armour_inc', "#% d'Augmentation de l'Armure"],
    ['evasion_inc', "#% d'Augmentation [du Score d'|de l']Évasion"],
    ['energy_shield_inc', "#% d'Augmentation [de|du] Bouclier d'énergie"],
    ['energy_shield_inc', "#% d'Augmentation [de|du] Bouclier d'énergie maximal", 'global'], // formulation non vérifiée
    ['armour_inc evasion_inc', "#% d'Augmentation de l'Armure et [du Score d'|de l']Évasion"],
    ['armour_inc energy_shield_inc', "#% d'Augmentation de l'Armure et du Bouclier d'énergie"],
    ['evasion_inc energy_shield_inc', "#% d'Augmentation [du Score d'|de l']Évasion et du Bouclier d'énergie"],
    ['armour_inc evasion_inc energy_shield_inc', "#% d'Augmentation de l'Armure, [du Score d'|de l']Évasion et du Bouclier d'énergie"],
    // formulation non vérifiée
    ['energy_shield_recharge', "[#% de Démarrage plus rapide|Démarrage #% plus rapide] de la Recharge [de|du] Bouclier d'énergie"],
    ['energy_shield_recharge', "La Recharge [de|du] Bouclier d'énergie [commence|démarre] #% plus [rapidement|vite]"],
    ['block', '+#% [aux|de] Chances de [Blocage|bloquer]'],
    ['block', "#% d'Augmentation des Chances de [Blocage|bloquer]", 'local'],
    ['stun_threshold', "+# au Seuil d'Étourdissement"],
    ...DAMAGE.map(([, , name]) => ['thorns', `Les Épines ont # à # Dégâts ${name}`]),
    ...ATTRIBUTES.map(([id, , name]) => [id, `+# ${name}`]),
    ...pairs(ATTRIBUTES).map(([a, b]) => [`${a[0]} ${b[0]}`, `+# ${a[2]} et ${b[2]}`]), // formulation non vérifiée
    ['all_attributes', '+# à tous les Attributs'],
    // formulation non vérifiée
    ['less_requirements', "#% d'Augmentation des Prérequis [d'Attributs|d'Attribut|en Attributs]", 'opposite'],
    ['move_speed', "#% d'Augmentation de la Vitesse de déplacement"],
    ['attack_speed', "#% d'Augmentation de la Vitesse d'Attaque"],
    ['cast_speed', "#% d'Augmentation de la Vitesse d'incantation"],
    ...DAMAGE.flatMap(([id, , name]) => [
      [`add_${id}`, `Ajoute # à # Dégâts ${name}`],
      [`add_${id}`, `Ajoute # à # Dégâts ${name} aux Attaques`, 'global'],
      [`${id}_inc`, `#% d'Augmentation des Dégâts ${name}`],
    ]),
    // Suite : formulation non vérifiée, sauf mention contraire
    ['phys_inc', "#% d'Augmentation des Dégâts Physiques globaux", 'global'],
    ['elemental_attack_inc', "#% d'Augmentation des Dégâts Élémentaires [des Attaques|d'Attaque|avec les Attaques]"],
    ['spell_inc', "#% d'Augmentation des Dégâts [des Sorts|de Sort|de Sorts]"],
    ['crit_chance_inc', "#% d'Augmentation des Chances de Touche critique"], // vérifiée
    ['crit_chance_add', '+#% [aux|de] Chances de Touche critique'],
    ['crit_damage', "#% d'Augmentation [du|de] Bonus [de|aux] Dégâts critiques"],
    ['crit_damage', '+#% [au|de] Bonus [de|aux] Dégâts critiques'],
    ['accuracy', '+# au Score de Précision'], // vérifiée
    ['level_spell', '+# au Niveau de toutes les Aptitudes de [Sort|Sorts]'],
    ['level_melee', '+# au Niveau de toutes les Aptitudes de Mêlée'],
    ['level_projectile', '+# au Niveau de toutes les Aptitudes de [Projectile|Projectiles]'],
    ['level_minion', '+# au Niveau de toutes les Aptitudes de [Créature|Créatures|Sbire|Sbires]'],
    ['minion_damage', "[Les|Vos] [Créatures|Sbires] infligent #% d'Augmentation des Dégâts"],
    ['minion_life', "[Les|Vos] [Créatures|Sbires] ont #% d'Augmentation de [la|] Vie maximale"],
    ['rarity', "#% d'Augmentation de la Rareté des Objets trouvés"], // vérifiée
    ['light_radius', "#% d'Augmentation [du Rayonnement lumineux|du Rayon lumineux|de la Portée lumineuse]"],
  ],
};

function expand(model) {
  const open = model.indexOf('[');
  if (open === -1) return [model];
  const close = model.indexOf(']', open);
  return model.slice(open + 1, close).split('|')
    .flatMap((choice) => expand(model.slice(0, open) + choice + model.slice(close + 1)));
}

const REDUCED = { en: ['increased', 'reduced'], fr: ["d'augmentation", 'de reduction'] };

function compile(lang) {
  const map = new Map();
  const [more, less] = REDUCED[lang];
  for (const [ids, model, option] of EFFECTS[lang]) {
    const sign = option === 'opposite' ? -1 : 1;
    for (const one of expand(model)) {
      const key = normalize(one, lang);
      map.set(key, { ids: ids.split(' '), sign, option });
      if (key.includes(more)) map.set(key.replace(more, less), { ids: ids.split(' '), sign: -sign, option });
    }
  }
  return map;
}

const MODELS = { en: compile('en'), fr: compile('fr') };
const NUMBER = /([+-]?)(\d{1,9}(?:\.\d{1,4})?)(?:\([-+\d.]{1,30}\))?/g;

/** Identifiants reconnus dans une langue. */
export const patternStats = (lang) => new Set([...MODELS[lang].values()].flatMap((m) => m.ids));

/** Reconnaît une ligne normalisée, sans suffixe. Rend { stats, option } ou null. `+77(65-79)` vaut 77. */
export function matchEffect(line, lang) {
  const values = [];
  const model = MODELS[lang].get(line.replace(NUMBER, (all, sign, digits) => {
    values.push(Number(sign + digits));
    return sign ? '+#' : '#';
  }));
  if (!model) return null;
  const value = values.reduce((a, b) => a + b, 0) / values.length;
  const amount = { value: model.sign * value || 0, ...(values.length === 2 && { range: values }) };
  return { stats: model.ids.map((id) => ({ id, ...amount })), option: model.option };
}
