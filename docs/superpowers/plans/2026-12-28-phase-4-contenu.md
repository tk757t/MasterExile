# Phase 4 : le contenu — plan

**But :** couvrir la campagne, donner une encyclopédie de poche, accueillir la veille quotidienne.
**Contrats :** [`CONTRAT-ACTES.md`](../../CONTRAT-ACTES.md), fiches dans [`CONTRAT-PHASE-2.md`](../../CONTRAT-PHASE-2.md).

| Vague | Agents |
| --- | --- |
| 1 | M acte 2, N acte 3, O acte 4, P acte 5 |
| 2 | Q acte 6, R encyclopédie, S vérifie 2 et 3, T vérifie 4 et 5 |
| 3 | U vérifie l'acte 6, V relit la phase |

Chaque agent d'acte écrit `ui/data/actN.json` et `docs/sources/acteN.md`. Le vérificateur n'a pas écrit l'acte : il compare chaque étape à deux sources et corrige ou marque « à confirmer ».

Coordinateur : recherche dans les fiches, `docs/METTRE-A-JOUR.md`, test de version des données, groupes d'étapes dans `ui/guide.js`, écrans.
