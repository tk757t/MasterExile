# Contrat : un acte du guide

Un fichier par acte, `ui/data/actN.json`, au format de `act1.json` :

```json
{ "act": 2, "gameVersion": "1.0.1", "checked": "2026-12-28",
  "stages": [ {
    "id": "vastiri-outskirts", "zones": ["G2_1"], "level": 16,
    "name": { "fr": "Abords de la Vastiri", "en": "Vastiri Outskirts" },
    "steps": [ { "id": "…", "text": { "fr": "…", "en": "…" },
                 "optional": true, "permanent": true, "reward": { "fr": "…", "en": "…" }, "confirm": true } ] } ] }
```

- `id` d'étape : unique dans **tous** les actes. Deux passages dans la même zone font deux étapes (`…-return`).
- `zones` : identifiants internes, lus sur la page de la zone dans PoE2DB (« Id: … »), jamais déduits. Introuvable : `[]` et `"confirm": true` sur l'étape. Le guide avance alors avec le raccourci ou le bouton.
- `town: true` pour un campement, sans `level`. `optional: true` sur l'étape si toute la zone est facultative.
- `group` : même valeur pour des étapes voisines qui se font dans n'importe quel ordre.
- Objectifs : obligatoires par défaut ; `optional` ; `permanent` pour ce qui mène à un bonus permanent, avec `reward` seulement sur l'objectif qui le donne. Bonus au choix : un seul objectif, les choix dans `reward`.
- `confirm: true` sur un objectif : information incertaine, affichée « à confirmer en jeu ».
- Textes : une action par objectif, 120 caractères au plus, à l'infinitif en français. Rédigés pour ce projet. Noms français officiels ; un nom français introuvable reste en anglais, avec `confirm`.
- Deux sources au moins pour l'ordre et les bonus. Elles sont listées dans `docs/sources/acteN.md`, avec les désaccords et ce qui reste à confirmer.
- Un acte est affiché seulement quand un deuxième agent l'a vérifié : `ACTS` dans `ui/store.js`.
