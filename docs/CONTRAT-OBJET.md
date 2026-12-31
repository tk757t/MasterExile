# Contrat : un objet analysé

Forme commune à l'analyseur, aux explications, au verdict et à l'interface. Le coordinateur est seul à la modifier.

## Du presse-papiers à la page

Le code Rust lit le presse-papiers une fois par appui et n'envoie le texte à la page que s'il ressemble à une copie d'objet : première ligne non vide de la forme `libellé: valeur` et au moins une ligne `--------`. Sinon, la page ne reçoit qu'un motif (`empty`, `not_item`, `too_big`, `busy`), jamais le texte.

## Analyse : `ui/item/parser.js`

```js
parseItem(text) // -> { ok: true, item } ou { ok: false, reason }
// reason : 'empty' | 'too_big' (plus de 32 768 caractères) | 'not_item'
```

Fonction pure, sans exception quel que soit le texte. L'objet :

```js
{
  lang: 'fr' | 'en',
  rarity: 'normal' | 'magic' | 'rare' | 'unique' | 'gem' | 'currency' | null,
  itemClass: 'ring',            // identifiant ci-dessous, ou null si la classe est inconnue
  classText: 'Bagues',          // texte d'origine
  name: 'Serre du Néant',       // null si l'objet n'a pas de nom propre
  base: 'Anneau en rubis',      // magique : ligne entière, affixes compris
  identified: true, corrupted: false,
  locked: false,                // reflété ou sanctifié : ne se modifie plus
  quality: 20, itemLevel: 71,   // null si absents
  requires: { level: 37, str: null, dex: null, int: null },
  properties: [ { id: 'armour', values: [715], raw: 'Armure: 715 (augmented)' } ],
  lines: [
    { raw: '+25% à la Résistance au feu', kind: 'explicit', known: true, local: false,
      stats: [ { id: 'res_fire', value: 25 } ] },
    { raw: 'Texte jamais vu', kind: 'explicit', known: false, local: false, stats: [] },
  ],
  modifiers: 2,                 // nombre de préfixes et suffixes, seulement dans la copie détaillée ; sinon null
  notes: [ 'Texte d’ambiance ou mode d’emploi' ],
}
```

Règles :

- **Rien ne disparaît.** Toute ligne du texte se retrouve dans l'en-tête, une propriété, `lines` ou `notes`, ou est entièrement traduite en champ (qualité, niveau, prérequis, corrompu). Une ligne d'effet non reconnue reste dans `lines` avec `known: false`. Une ligne conditionnelle (« si… », « tant que… ») n'est pas reconnue comme son équivalent sans condition.
- `kind` : `implicit`, `explicit`, `rune`, `enchant`. Les suffixes `(implicit)`, `(rune)`, `(crafted)`, `(desecrated)`, `(fractured)`, `(augmented)`… sont retirés avant la reconnaissance, mais `raw` garde la ligne d'origine.
- Copie détaillée du jeu : un en-tête `{ Prefix Modifier "…" (Tier: 4) — Mana }` donne le `kind` et n'est pas une ligne d'effet. `+77(65-79)` vaut 77.
- « Ajoute A à B dégâts » : `value` est la moyenne de A et B, et `range: [A, B]`.
- Une ligne qui donne deux statistiques a deux entrées dans `stats`. Une réduction a une valeur négative, sauf `less_requirements` : « 35 % de Réduction » vaut +35, car la statistique désigne déjà une réduction.
- `local: true` quand l'effet est déjà compté dans les propriétés de l'objet. Armes : `add_*`, `phys_inc`, `attack_speed`, `crit_chance_add`, `crit_chance_inc` (mais pas `accuracy`). Armures et boucliers : `armour`, `armour_inc`, `evasion`, `evasion_inc`, `energy_shield`, `energy_shield_inc`, `block`. Sceptres : `spirit`. Une ligne qui précise « aux Attaques » / « to Attacks » n'est jamais locale.
- Tolérance d'écriture : espaces insécables, espace avant `:` et `%`, accents et majuscules, apostrophes courbes, virgule décimale, fins de ligne Windows.
- Gemmes, monnaies et classes non équipables : analysées sans erreur ; leurs textes vont dans `notes` s'ils ne sont pas des effets reconnus.

### Classes

`ring`, `amulet`, `belt`, `gloves`, `boots`, `body`, `helmet`, `shield`, `buckler`, `focus`, `quiver`, `mace1`, `mace2`, `sword1`, `sword2`, `axe1`, `axe2`, `quarterstaff`, `spear`, `bow`, `crossbow`, `wand`, `sceptre`, `staff`, `talisman`, `dagger`, `claw`, `flail`, `charm`, `life_flask`, `mana_flask`, `jewel`, `skill_gem`, `support_gem`, `spirit_gem`, `currency`, `waystone`.

### Propriétés

`armour`, `evasion`, `energy_shield`, `ward`, `block`, `spirit`, `phys_damage`, `fire_damage`, `cold_damage`, `lightning_damage`, `chaos_damage`, `elemental_damage`, `crit_chance`, `attacks_per_second`, `reload_time`, `sockets`, `stack`, `gem_level`, et `other` pour toute propriété au libellé inconnu ou à la valeur illisible (le verdict en doute). Sur un équipement, un texte sans deux-points avant le niveau d'objet est une ligne non comprise. Dégâts : `values: [min, max]` ; `elemental_damage` peut avoir plusieurs paires à la suite. `sockets` : nombre de châsses.

### Statistiques

La liste, les libellés et les unités sont dans `ui/data/stats.json`. Ajouter un identifiant demande aussi une explication dans `ui/data/explain.json`.

## Explications : `ui/data/explain.json`

```json
{ "gameVersion": "1.0.1", "checked": "2026-12-28",
  "sources": { "poe2db-keywords": "https://…" },
  "stats": { "life": { "source": "poe2db-keywords",
    "what": { "fr": "…", "en": "…" }, "who": { "fr": "…", "en": "…" } } } }
```

`what` : à quoi ça sert. `who` : à qui c'est utile. Une phrase simple chacun, 160 caractères au plus.

## Comparaison : `ui/item/gear.js` et `ui/item/verdict.js`

```js
// gear : { helmet: item, ring1: item, ring2: item, main: item, off: item, … } ; seuls les emplacements enregistrés existent
slotsFor(item)            // -> ['ring1','ring2'], ['main'], ['off'], ['main','off'], [] si non équipable
wear(gear, slot, item)    // -> nouveau gear ; une arme à deux mains vide 'off' (sauf arc et carquois)
restoreGear(raw)          // -> gear valide, même depuis un stockage abîmé

judge({ item, gear, profile, player })
// profile : { id, weights: { res_fire: 3, dps_phys: 0, … } }  (0 à 5)
// player  : { level, str, dex, int, resistances: { fire, cold, lightning, chaos } }, tout facultatif (null)
// -> { verdict: 'better' | 'equal' | 'worse' | 'unknown', slot, reasons, unknown, warnings, details, others }
```

- `reasons` : `[{ id, delta, impact }]`, trois au plus, triées par importance ; `impact` positif = avantage du nouvel objet.
- `unknown` : `[{ code, … }]`, vide sauf si le verdict est `unknown`. Codes : `not_equipment`, `not_worn` (avec `slot`), `unique`, `worn_unique`, `unknown_line` (avec `raw`), `worn_unknown_line` (avec `raw`), `unidentified`, `unknown_rarity`, `weapon_type`, `hands`, `no_priorities`, `unknown_class` (équipement probable de classe inconnue), `off_type` (carquois face à autre chose), `reload` (temps de rechargement différents). Une ligne non comprise présente à l'identique sur les deux objets n'est pas un doute.
- `changed: slot` : l'objet est sans doute celui enregistré à `slot`, modifié depuis (même nom et même base, ou même classe et même niveau d'objet si l'un des deux n'a pas de nom propre). Aucun conseil destructeur dans ce cas.
- `already: true` : l'objet est celui déjà enregistré à `slot`. `ignored` : `[{ id, delta }]`, écarts que les priorités ne comptent pas.
- `warnings` : `[{ code: 'level' | 'str' | 'dex' | 'int', need, have }]`, seulement si le joueur a donné la valeur.
- `details` : `[{ id, before, after, delta, weight, impact }]`, toutes les statistiques des deux objets, et `ward` (affiché, jamais compté). `capped: true` si une partie du gain dépasse 75 %. `idle: true` : `max_res` ne compte pas tant que les trois résistances élémentaires du joueur ne sont pas connues et à 75 %.
- Chaque point d'une résistance connue sous 0 compte double (choix du projet).
- `others` : pour un anneau, ou une arme portée en double, le résultat de l'autre emplacement, sans son propre `others`.
- Aux statistiques s'ajoutent `dps_phys` et `dps_elemental` (dégâts par seconde de l'arme, calculés depuis ses propriétés). Les lignes `local` ne sont jamais comptées une deuxième fois. `res_all` est réparti sur `res_fire`, `res_cold`, `res_lightning` ; `all_attributes` sur `str`, `dex`, `int`.
- `resistances` est ce que montre la fiche de personnage, objet actuel porté. Une résistance qui dépasse 75 % ne vaut rien de plus. Les dégâts de chaos d'une arme comptent comme `add_chaos`.

## Exemples

`tests/fixtures/items.mjs` contient les textes de test. Ils sont **fabriqués** : la structure anglaise suit des copies publiées, la structure française reprend les libellés des fichiers du jeu, sans vraie copie pour la confirmer.
