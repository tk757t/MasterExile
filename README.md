# MasterExile

Overlay communautaire, gratuit et open source pour Path of Exile 2 : facile à installer, personnalisable, léger et fluide.

**État : première version de développement.** Le guide de campagne couvre l'acte 1, vérifié pour la version 1.0.1 du jeu. L'overlay n'a pas encore été essayé en jeu.

![Le guide affiche la zone, ses objectifs et les bonus permanents](docs/guide.png)

## Ce qu'il fait

- Affiche les objectifs de chaque zone, dans l'ordre, et signale les 5 bonus permanents de l'acte 1.
- Avance avec vous si vous activez le suivi de zone.
- Se personnalise : français ou anglais, trois thèmes, opacité, taille du texte, objectifs facultatifs, position.
- Laisse passer les clics vers le jeu quand il est verrouillé.

Il affiche des informations, rien de plus : il n'envoie aucune touche ni aucun clic au jeu, ne lit pas sa mémoire et ne modifie pas ses fichiers.

## Installation

Il n'y a pas encore de version publiée. Le jeu doit être en mode fenêtré ou fenêtré sans bordure, car un overlay ne peut pas s'afficher sur un plein écran exclusif.

| Raccourci | Action |
| --- | --- |
| Ctrl+Maj+G | Afficher ou masquer |
| Ctrl+Maj+L | Verrouiller ou déverrouiller |
| Ctrl+Maj+← / → | Étape précédente ou suivante |

L'icône près de l'horloge permet aussi d'afficher, de déverrouiller et de quitter.

## Vie privée

- Aucune télémétrie, aucun compte, aucune publicité.
- Les réglages et la progression restent sur votre ordinateur.
- **Suivi de zone, désactivé par défaut.** Si vous l'activez, MasterExile lit les nouvelles lignes du journal du jeu (`Client.txt`) et n'en retient que l'identifiant de la zone. Les messages et les noms de personnages ne sont ni conservés ni envoyés. Le code est dans [`log.rs`](src-tauri/src/log.rs).

### Connexions réseau

| Quand | Destination | Raison |
| --- | --- | --- |
| Pendant l'utilisation | Aucune connexion faite par le code de MasterExile | |
| À l'installation, seulement si WebView2 manque | Microsoft | Composant d'affichage de Windows, déjà présent sur la plupart des PC |

WebView2 est un composant de Microsoft, qui a ses propres règles de confidentialité.

## Compiler

Il faut [Rust](https://rustup.rs), Node.js et les [prérequis de Tauri](https://tauri.app/start/prerequisites/).

```sh
npm test
npx @tauri-apps/cli@2.13.1 build
```

## Contribuer et réutiliser

Les règles sont dans [AGENTS.md](AGENTS.md) et les sources du guide dans [docs/SOURCES.md](docs/SOURCES.md). Le code est sous licence [MIT](LICENSE) : réutilisez-le partout en conservant le crédit « MasterExile ».

This product isn't affiliated with or endorsed by Grinding Gear Games in any way.
