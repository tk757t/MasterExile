# Sources

## Guide de campagne

Les textes des étapes sont écrits pour MasterExile. Seuls des faits (noms, niveaux, liaisons, récompenses) viennent de ces pages, consultées le 28 décembre 2026.

| Source | Utilisée pour |
| --- | --- |
| [PoE2DB, acte 1 (anglais)](https://poe2db.tw/us/Act_1) et [(français)](https://poe2db.tw/fr/Act_1) | Identifiants et niveaux des zones, noms officiels, quêtes, récompenses |
| [PathofExile.gg, acte 1 en 1.0](https://pathofexile.gg/path-of-exile-2-act-1-walkthrough/) | Ordre de passage, changements de la version 1.0 |
| [Documentation développeur de GGG](https://www.pathofexile.com/developer/docs) | Règles sur les outils tiers |

Actes suivants, chacun avec ses sources, ses désaccords et ce qu'un deuxième agent a vérifié : [2](sources/acte2.md), [3](sources/acte3.md), [4](sources/acte4.md), [5](sources/acte5.md), [6](sources/acte6.md).

Fiches : [sources/fiches.md](sources/fiches.md).

## Texte d'un objet copié

Consultées le 28 décembre 2026, sauf mention contraire. Aucun texte n'est repris : les exemples de test sont fabriqués.

| Source | Ce qu'elle appuie |
| --- | --- |
| [poe2budget, vérificateur](https://poe2budget.com/poe2-price-checker) | Structure des copies en anglais : ordre, séparateurs, `Requires:`, `(rune)`, en-têtes `{ … }`, valeurs `77(65-79)`. Le site dit que ses exemples viennent du jeu |
| [Forum officiel, exemples de Ctrl+C](https://pathofexile.com/forum/view-thread/3361443) | Même famille de format dans Path of Exile 1 : `(implicit)`, `(augmented)`, `(unmet)` |
| [poe-item-parser](https://www.npmjs.com/package/poe-item-parser) | Exemple d'objet unique corrompu de PoE 2. Aucun code repris |
| PoE2DB en français : [raretés](https://poe2db.tw/fr/Rarity), [rareté des objets](https://poe2db.tw/fr/Item_Rarity), [modificateurs](https://poe2db.tw/fr/Modifiers), [Greed's Embrace](https://poe2db.tw/fr/Greeds_Embrace), [classes](https://poe2db.tw/fr/Items) | Formulations françaises des effets, des propriétés et des classes |
| [Sidekick, `data/poe2/fr`](https://github.com/Sidekick-Poe/sidekick/tree/43687217a31059adf127b0364c849af61951a457/data/poe2/fr) (MIT), version du 30 décembre 2026 | Textes français du jeu et du site d'échange officiel : libellés, classes, états, en-têtes détaillés, effets. Comparés un par un le 31 décembre 2026 |
| [Exiled Exchange 2, `renderer/public/data/fr`](https://github.com/Kvan7/Exiled-Exchange-2/tree/7c24537776533fa5a3af2afd9916cdb060f73c00/renderer/public/data/fr) (MIT), version du 29 décembre 2026 | Deuxième extraction des fichiers du jeu, faite séparément : elle confirme la première, et donne « Taille de l'ensemble », « Commentaire » et « Non modifiable » |

Sur 145 formes françaises d'effets acceptées, 123 sont dans les deux extractions et 2 dans Sidekick seulement. Les 20 autres sont des variantes tolérées (« de » ou « du », « l'Évasion » ou « Score d'Évasion ») d'une forme attestée.

Restent des suppositions, faute d'objet copié en jeu :

- l'ordre des lignes et les séparateurs, repris de l'anglais ;
- les suffixes `(implicit)`, `(rune)`, `(augmented)`… en anglais dans le jeu en français. C'est le cas en coréen, d'après des objets de Path of Exile 1 dans les tests de Sidekick ;
- la classe « Gemmes d'Esprit » et les modes d'emploi autres que « Effectuez un clic droit… ».

## Résistances, bonus, gemmes, orbes et mort

Chaque fichier de `ui/data/` porte ses propres sources, la version du jeu et la date de vérification : `resistances.json`, `cards.json`, `gems.json`, `currencies.json`.

| Sujet | Ce que disent les sources |
| --- | --- |
| Malus de résistance | -10 par acte, -60 après la campagne : [Guides Factory](https://guides-factory.com/guides/poe2-beginner-mistakes) (vérifié en 1.0.1), [ConquestCapped](https://conquestcapped.com/guides/path-of-exile-2/poe-2-gearing-guide/), [MetaRoad](https://metaroad.gg/poe2/walkthroughs/poe2-defences-explained), [Mobalytics](https://mobalytics.gg/poe-2/profile/misoxshiru/guides/poe-2-beginner-s-guide-everything-you-need-for-your-first-hour). MetaRoad ajoute que GGG ne publie pas les paliers et que le malus suit le niveau de zone |
| Objectif pendant la campagne | Désaccord : jamais négatif (Mobalytics), plus de 30 à 40 % (ConquestCapped), au plus près de 75 % (Guides Factory). Choix de MasterExile : jamais négatif, viser 30 %, puis 75 % avant la fin |
| Résumé de mort | [GameRiv](https://gameriv.com/path-of-exile-2-death-recap-guide/), [Mobalytics](https://mobalytics.gg/poe-2/guides/death-summary), [GamerGuru](https://gamerguru.net/pc-games/path-of-exile-2-death-recap) |
| Orbes | Noms et effets : [PoE2DB](https://poe2db.tw/fr/Stackable_Currency), copie du 25 octobre 2026, avant la 1.0 ; recoupés avec [ConquestCapped](https://conquestcapped.com/guides/fr/path-of-exile-2/crafting/) (1.0) |
| Gemmes | [PoE2DB](https://poe2db.tw/fr/Support_Gems), [OutputLag](https://outputlag.com/guides/path-of-exile-2-1-0-support-gems/), [Guides Factory](https://guides-factory.com/guides/poe2-skill-gems-guide) |

## Builds et filtres

| Source | Ce qu'elle appuie |
| --- | --- |
| [Documentation développeur de GGG, formats de fichiers](https://www.pathofexile.com/developer/docs/game) | Format `.build`, « Version: 1 (Experimental) », et dossier `BuildPlanner` |
| [GGG, « About Item Filters »](https://pathofexile.com/item-filter/about) | Blocs, conditions et actions des filtres. Elle ne dit rien des commentaires, de la langue des noms, ni d'un objet qu'aucun bloc ne retient |
| [GGG, filtres de The Third Edict](https://www.pathofexile.com/forum/view-thread/3828542) | Noms anglais des classes d'objets |
| [ConquestCapped, filtres](https://conquestcapped.com/guides/path-of-exile-2/loot-filter/) (1.0) | Dossier et activation dans le jeu |
| [SignPath Foundation](https://signpath.org/terms) | Conditions de la signature gratuite : voir [SIGNATURE.md](SIGNATURE.md) |

Les explications des statistiques ont leurs propres sources : [sources/explications.md](sources/explications.md).

## À confirmer en jeu

- **Un objet entier copié avec le jeu en français.** Les mots viennent des fichiers du jeu, mais aucun exemple complet n'a été trouvé, ni pour les objets ni pour les gemmes. Les suppositions restantes sont signalées dans `ui/item/patterns.js`.

- Le moment exact où tombe le malus de résistance, et le nom français de l'icône du résumé de mort.
- « Elemental Confluence » (PoE2DB) ou « Elemental Conflux » (Guides Factory).
- Les noms français de l'orbe d'artificier, de la pierre à aiguiser et de la ferraille : ils varient selon les sources.
- Un filtre généré par MasterExile : noms anglais dans un jeu en français, lignes commençant par `#`, bloc `Show` sans condition.
- Le numéro d'emplacement de la main secondaire dans un fichier `.build`.
- Ervig est donné comme facultatif par PoE2DB, mais obligatoire par le guide 1.0. MasterExile suit le guide 1.0.
- Les deux sources décrivent un peu différemment la fin de « Sombres secrets » (passage ou non au campement). MasterExile suit la version 1.0.
- Le format de la ligne du journal qui annonce une zone vient d'outils de la communauté, pas de GGG.
