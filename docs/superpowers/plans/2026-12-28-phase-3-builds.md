# Phase 3 : builds, filtres et distribution — plan

**But :** comparer selon son build, faire ressortir le butin utile, emporter ses réglages, préparer la signature.
**Contrats :** [`docs/CONTRAT-PHASE-3.md`](../../CONTRAT-PHASE-3.md). Contraintes : celles des phases précédentes.

| Agent | Lot | Fichiers |
| --- | --- | --- |
| I | 12 | `ui/build.js`, `tests/build.test.mjs` |
| J | 13 | `ui/filter.js`, `tests/filter.test.mjs` |
| K | 15 | `docs/SIGNATURE.md`, `docs/POLITIQUE-DE-SIGNATURE.md` |
| L | 12 et 14 | `ui/backup.js`, `ui/timer.js`, `tests/backup.test.mjs`, `tests/timer.test.mjs` |
| Coordinateur | tous | `src-tauri/src/files.rs`, `ci.yml`, `ui/views/`, `ui/i18n.js`, README |

## Points à surveiller
1. Un fichier `.build` énorme, imbriqué, ou avec des types inattendus.
2. Un profil importé avec des poids hostiles ou des clés comme `__proto__`.
3. Une sauvegarde venue d'une version plus récente.
4. Un filtre qui cacherait un objet, même par erreur de syntaxe.
5. Un ordinateur mis en veille pendant le chronomètre.
6. L'emplacement de `Client.txt` contient souvent un nom : il ne doit pas partir dans un export.
