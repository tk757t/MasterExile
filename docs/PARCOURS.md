# Journal de parcours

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
| 02:06 | A | 1. Suivi | Cocher au clavier, rappel si le guide est retenu | `ui/guide.js` | 18/18 | fini | `a0afb6d` |
| 02:11 | B | 2. Analyseur | Lecture des objets en français et en anglais | `ui/item/parser.js`, `patterns.js` | 35/35 | fini | `c40d54a` |
| 02:08 | C | 3. Explications | 59 statistiques expliquées, sources notées | `ui/data/explain.json` | 14/14 | fini | `134d7e0` |
| 02:09 | D | 4. Verdict | Équipement porté, comparaison, 5 profils | `ui/item/verdict.js`, `gear.js` | 38/38 | fini | `03a5f2e` |
| 02:24 | Relecteur | Phase 1 | 2 problèmes critiques, 13 importants, 7 mineurs trouvés en exécutant le code | aucun | 60 000 textes aléatoires sans exception | fini | — |
| 02:45 | Coordinateur | 2, 4, 5 | Rust, écrans, corrections de la relecture | `main.rs`, `clipboard.rs`, `shortcuts.rs`, `ui/views/` | 96/96 et 7/7 | fini | `git log` |
