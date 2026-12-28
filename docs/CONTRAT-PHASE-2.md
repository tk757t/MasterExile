# Contrats de la phase 2

Fonctions pures, sans DOM ni stockage. Les objets analysés suivent [`CONTRAT-OBJET.md`](CONTRAT-OBJET.md). Les textes affichés viennent de `ui/i18n.js` (codes ci-dessous) ou des données, en français et en anglais.

Au chargement, chaque étape reçoit `act` (numéro d'acte). `stages` contient les étapes de tous les actes, à la suite.

## Résistances : `ui/resistances.js`, `ui/data/resistances.json`

```js
penaltyIn(data, act)          // malus élémentaire total dans cet acte (négatif ou 0) ; après le dernier acte : le malus final
reviewResistances({ data, player, gear, act })
// -> { known: bool, act, penalty, nextPenalty,          // nextPenalty : écart à l'entrée de l'acte suivant, 0 s'il n'y en a pas
//      list: [ { id: 'res_fire', value, afterNext, state, missing, slots } ],  // la plus urgente d'abord ; valeurs inconnues : value null, state 'unknown', à la fin
//      first: 'res_fire' | null }                      // celle à corriger en premier, null si tout est au plafond ou inconnu
// state : 'negative' | 'low' (moins de `low`) | 'ok' | 'capped' ; `missing` : points jusqu'à 75
// slots : emplacements où chercher, les plus faciles d'abord ; ceux dont l'objet enregistré porte déjà cette résistance sont exclus
```

Acte inconnu : `act: null`, malus 0. `known` : au moins une valeur connue. Utiliser `first` pour savoir laquelle corriger, pas le début de `list`.

Le chaos ne subit pas de malus et passe après les trois élémentaires, sauf s'il est négatif et que les autres sont `ok` ou `capped`.
Dans `judge`, une résistance connue et négative compte davantage, une résistance au plafond ne compte pas.

## Bonus : `ui/bonuses.js`

```js
missedBonuses(progress, stages, seen)  // bonus permanents non cochés des étapes AVANT l'étape affichée, moins ceux déjà rappelés
// -> [ { key: 'étape/objectif', stage, step } ]
bonusRecap(progress, stages)           // -> [ { act, done, total, list: [ { key, stage, step, done } ] } ]
```

Un acte sans bonus n'apparaît pas dans le récapitulatif. Un objectif permanent sans récompense (préparation) n'est pas un bonus : il n'est ni rappelé ni compté, comme dans `permanentProgress`.

## Fiches : `ui/data/cards.json`

```json
{ "gameVersion": "1.0.1", "checked": "2026-12-28", "sources": { "id": "https://…" },
  "cards": [ { "id": "death", "category": "mechanic", "sources": ["id"],
    "title": { "fr": "", "en": "" }, "what": {}, "when": {}, "mistake": {},
    "steps": [ { "fr": "", "en": "" } ], "details": {}, "see": ["resistances"] } ] }
```

Obligatoires : `title`, `what`, `when` (quand s'en soucier), `mistake` (l'erreur fréquente), `sources`. Facultatifs : `steps`, `details` (chiffres), `see` (autres fiches), `confirm: true` (à confirmer en jeu), `keywords` (mots de recherche absents des textes). Catégories : `stat`, `currency`, `item`, `mechanic`, `gem`.

## Gemmes : `ui/item/gem.js`, `ui/data/gems.json`

```js
explainGem(item, data)
// -> { name, type: 'skill' | 'support' | 'spirit' | null, known: fiche | null,
//      drawbacks: [ { raw, code } ], effects: [ raw ], rest: [ raw ], pitfalls: [ code ] }
// code d'inconvénient : 'less' | 'cannot' | 'cost' | 'reservation' | 'reduced' | 'only' | 'instead' | 'more' (coût, durée ou dégâts subis en hausse) | 'loses'
// pitfalls : règles générales utiles ici, parmi les clés de data.rules
```

`gems.json` : `{ gameVersion, checked, sources, rules: { code: { fr, en, source } }, gems: [ { id, names: { fr, en }, what, drawback, mistake, source } ] }`. `properties` d'une gemme va aussi dans `drawbacks` ou `rest`. Une gemme absente n'a jamais d'effet inventé : seul son propre texte est montré.

## Prochaine étape : `ui/item/next.js`, `ui/data/currencies.json`

```js
nextStep({ item, result, level })   // result : sortie de judge ; level : niveau du joueur ou null
// -> { action, currency: 'transmutation' | … | null, reason: code, risk: code } ou null si l'objet ne s'y prête pas
// action : 'identify' | 'keep' | 'improve' | 'salvage' | 'sell' | 'leave'
```

`currencies.json` : `{ gameVersion, checked, sources, currencies: [ { id, names: { fr, en }, does: { fr, en }, source, confirm? } ] }`. `currency` est la monnaie à dépenser, jamais celle récupérée.
