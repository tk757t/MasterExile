# Journal de parcours

## Phase 4, terminée

```
vague 1 : M acte 2 ─ N acte 3 ─ O acte 4 ─ P acte 5 ──────────── réunion
vague 2 : Q acte 6 ─ R fiches ─ S vérifie 2 et 3 ─ T vérifie 4 et 5 ── réunion
vague 3 : U vérifie 6 ─ W relit les identifiants ─ V relit la phase ── corrections
```

| Heure (UTC) | Agent | Lot | Fait | Fichiers | Tests | Résultat | Commit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 03:45 | M | 16. Acte 2 | 25 étapes, ordre libre dans le désert | `act2.json` | 280/280 | fini | `1ff9fd0` |
| 03:50 | N | 16. Acte 3 | 23 étapes | `act3.json` | 280/280 | fini | `d10bc9b` |
| 03:45 | O | 16. Acte 4 | 20 étapes, îles en ordre libre | `act4.json` | 280/280 | fini | `717b19b` |
| 03:44 | P | 16. Acte 5 | 18 étapes | `act5.json` | 280/280 | fini | `478132b` |
| 03:54 | Q | 16. Acte 6 | 10 étapes | `act6.json` | 292/292 | fini | `572cf1f` |
| 04:04 | R | 17. Encyclopédie | 35 fiches ajoutées, sources notées | `cards.json` | 291/291 | fini | `8c96e07` |
| 04:01 | S | 16. Vérification 2 et 3 | 96 objectifs comparés, 4 corrigés | `act2.json`, `act3.json` | 291/291 | fini | `e605111` |
| 04:00 | T | 16. Vérification 4 et 5 | 38 étapes comparées, route de la fin de l'acte 4 corrigée | `act4.json`, `act5.json` | 291/291 | fini | `d42259d` |
| 04:08 | U | 16. Vérification 6 | 10 étapes comparées, 3 textes corrigés | `act6.json` | 292/292 | fini | `1dc66df` |
| 04:08 | W | 16. Identifiants | 47 identifiants relus, aucune différence | `docs/sources/` | 292/292 | fini | `d7cfabf` |
| 04:15 | V, relecteur | Phase 4 | 2 problèmes critiques, 13 importants, 11 mineurs | aucun | Parcours réels simulés | fini | — |
| 04:30 | Coordinateur | 17 et 18 | Recherche, suivi des détours, corrections, `METTRE-A-JOUR.md` | `guide.js`, `ui/views/` | 295/295 | fini | `git log` |

## Phase 3, terminée

```
coordinateur ── contrats ──┬─ I fichiers .build ─┐
                           ├─ J filtre ──────────┤
                           ├─ K signature ───────┼── réunion dans dev ── écrans ── relecture
                           ├─ L sauvegarde ──────┤
                           └─ Rust, CI (coord.) ─┘
```

| Heure (UTC) | Agent | Lot | Fait | Fichiers | Tests | Résultat | Commit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 03:17 | I | 12. Builds | Lecture des fichiers .build, statistiques citées, conseils | `ui/build.js` | 240/240 | fini | `20253fe` |
| 03:13 | J | 13. Filtre | Filtre qui ne cache rien, vérificateur de syntaxe | `ui/filter.js` | 228/228 | fini | `05c13c5` |
| 03:13 | K | 15. Signature | Conditions, ce qui manque, politique ; limite NSIS trouvée | `docs/SIGNATURE.md` | — | fini | `3b3d627` |
| 03:13 | L | 12 et 14 | Export et import, chronomètre | `ui/backup.js`, `ui/timer.js` | 243/243 | fini | `363a9e0` |
| 03:35 | Relecteur | Phase 3 | 5 points importants ou plus, 14 mineurs | aucun | Interface pilotée, fichiers hostiles | fini | — |
| 03:50 | Coordinateur | Phase 3 | Points corrigés ; reste l'action SignPath à épingler, écrit dans `SIGNATURE.md` | voir le commit | 280/280 et 17/17 | fini | `git log` |

## Phase 2, terminée

```
coordinateur ── contrats ──┬─ E résistances ──┐
                           ├─ F bonus, mort ──┤
                           ├─ G gemmes ───────┼── réunion dans dev ── écrans ── relecture
                           ├─ H prochaine étape┤
                           └─ Rust (coord.) ──┘
```

| Heure (UTC) | Agent | Lot | Fait | Fichiers | Tests | Résultat | Commit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 02:43 | E | 6. Résistances | Bilan, malus par acte, poids des valeurs négatives | `ui/resistances.js`, `verdict.js` | 111/111 | fini | `a6f3696` |
| 02:43 | F | 7 et 11 | Rappel et récapitulatif des bonus, 4 fiches dont la mort | `ui/bonuses.js`, `cards.json` | 113/113 | fini | `6037b6c` |
| 02:45 | G | 9. Gemmes | Repérage des inconvénients, 11 fiches de gemmes | `ui/item/gem.js`, `gems.json` | 149/149 | fini | `b086046` |
| 02:44 | H | 10. Prochaine étape | Un conseil, sa raison, son risque ; 13 monnaies | `ui/item/next.js`, `currencies.json` | 113/113 | fini | `898585b` |
| 03:10 | Coordinateur | 8 et écrans | Masquage hors du jeu, position par écran, écrans | `native.rs`, `autohide.rs`, `position.rs`, `ui/views/` | 199/199 et 13/13 | fini | `git log` |
| 03:00 | Relecteur | Phase 2 | 1 problème critique, 8 importants, 10 mineurs trouvés | aucun | Interface pilotée, textes fabriqués | fini | — |
| 03:20 | Coordinateur | Phase 2 | Les 19 points corrigés, avec un test pour les plus graves | voir le commit | 217/217 et 14/14 | fini | `git log` |

## Phase 1, terminée

```
coordinateur ── contrat, plan ──┬─ A suivi ─────────┐
                                ├─ B analyseur ─────┤
                                ├─ C explications ──┼── réunion dans dev ── écrans ── relecture
                                ├─ D verdict ───────┤
                                └─ Rust (coord.) ───┘
```

| Heure (UTC) | Agent | Lot | Fait | Fichiers | Tests | Résultat | Commit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 02:06 | A | 1. Suivi | Cocher au clavier, rappel si le guide est retenu | `ui/guide.js` | 18/18 | fini | `bb7bbe8` |
| 02:11 | B | 2. Analyseur | Lecture des objets en français et en anglais | `ui/item/parser.js`, `patterns.js` | 35/35 | fini | `a9a0517` |
| 02:08 | C | 3. Explications | 59 statistiques expliquées, sources notées | `ui/data/explain.json` | 14/14 | fini | `59a30c1` |
| 02:09 | D | 4. Verdict | Équipement porté, comparaison, 5 profils | `ui/item/verdict.js`, `gear.js` | 38/38 | fini | `5bc87a0` |
| 02:24 | Relecteur | Phase 1 | 2 problèmes critiques, 13 importants, 7 mineurs trouvés en exécutant le code | aucun | 60 000 textes aléatoires sans exception | fini | — |
| 02:45 | Coordinateur | 2, 4, 5 | Rust, écrans, corrections de la relecture | `main.rs`, `clipboard.rs`, `shortcuts.rs`, `ui/views/` | 96/96 et 7/7 | fini | `git log` |
