# Phase 2 : les besoins des joueurs — plan

**But :** voir ce qui manque (résistances, bonus), comprendre une gemme, savoir quoi faire d'un objet, et ne jamais gêner.
**Contrats :** [`docs/CONTRAT-PHASE-2.md`](../../CONTRAT-PHASE-2.md). Contraintes : celles de la phase 1.

| Agent | Lot | Fichiers |
| --- | --- | --- |
| E | 6 | `ui/resistances.js`, `ui/data/resistances.json`, `ui/item/verdict.js`, `tests/resistances.test.mjs` |
| F | 7 et 11 | `ui/bonuses.js`, `ui/data/cards.json`, `tests/bonuses.test.mjs`, `tests/cards.test.mjs` |
| G | 9 | `ui/item/gem.js`, `ui/data/gems.json`, `tests/gem.test.mjs` |
| H | 10 | `ui/item/next.js`, `ui/data/currencies.json`, `tests/next.test.mjs` |
| Coordinateur | 8 et écrans | `src-tauri/src/autohide.rs`, `src-tauri/src/position.rs`, `main.rs`, `ui/views/`, `ui/i18n.js` |

## Lot 8
- `autohide.rs` : `AutoHide::step(front: Front, visible: bool) -> Option<bool>` (afficher ou masquer), fonction pure. Le titre de la fenêtre active est lu deux fois par seconde, seulement si le réglage est actif, et n'est ni gardé ni transmis. MasterExile ne se masque qu'après avoir vu le jeu au premier plan : lancé avant le jeu, il reste visible.
- `position.rs` : `place(saved, monitors) -> (x, y)`, fonction pure. Remplace `tauri-plugin-window-state`.

## Points à surveiller
1. Le joueur masque lui-même l'overlay, quitte le jeu puis y revient : il doit rester masqué.
2. Un écran débranché pendant la partie.
3. Une gemme française dont aucun format n'est vérifié.
4. Un conseil de craft sur un objet corrompu, unique ou non identifié.
5. Un rappel de bonus qui revient après avoir été ignoré.
