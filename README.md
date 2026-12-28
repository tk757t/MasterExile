# MasterExile

Overlay communautaire, gratuit et open source pour Path of Exile 2 : facile à installer, personnalisable, léger et fluide.

**État : première version de développement.** Le guide couvre les six actes de la campagne, écrits pour la version 1.0.1 du jeu à partir de sources publiques, avec les points incertains marqués « à confirmer en jeu ». La lecture d'objets marche sur des textes de test. **Rien n'a encore été essayé en jeu**, et le texte exact d'un objet copié en français reste à vérifier.

| Le guide | Un objet |
| --- | --- |
| ![Le guide affiche la zone, ses objectifs et les bonus permanents](docs/guide.png) | ![Un anneau comparé à celui que porte le joueur, avec les raisons](docs/objet.png) |

## Ce qu'il fait

- **Explique un objet** : copiez-le dans le jeu (Ctrl+C), appuyez sur un raccourci, et chaque ligne connue est expliquée en mots simples. Une ligne inconnue est marquée « non comprise ».
- **Dit s'il est plutôt mieux que le vôtre**, avec les raisons, selon vos priorités. C'est une estimation : dans le doute, il répond « je ne peux pas juger ».
- **Conseille une seule prochaine étape** : garder, améliorer avec tel orbe, démonter ou vendre, avec la raison et le risque.
- **Fait le bilan de vos résistances** à la fin d'un acte ou quand vous voulez, et rappelle une fois les bonus permanents oubliés.
- **Lit votre fichier `.build`** pour comparer selon votre build, et fabrique un filtre de loot simple qui ne cache rien.
- Montre les inconvénients d'une gemme en premier, et plus de 120 fiches courtes, avec une recherche : statistiques, orbes, types d'objets, mécaniques.
- Affiche les objectifs de chaque zone, dans l'ordre, et les 30 bonus permanents de la campagne.
- Avance avec vous si vous activez le suivi de zone.
- Se personnalise : français ou anglais, trois thèmes, opacité, taille du texte, objectifs facultatifs, position.
- Laisse passer les clics vers le jeu quand il est verrouillé, et se masque quand vous quittez le jeu.

Il affiche des informations, rien de plus : il n'envoie aucune touche ni aucun clic au jeu, ne lit pas sa mémoire et ne modifie pas ses fichiers. Un filtre de loot est un nouveau fichier, enregistré par vous, là où vous le choisissez.

## Installation

**Il n'y a pas encore de version publiée.** Quand il y en aura une, la seule page de téléchargement officielle sera [github.com/tk757t/MasterExile/releases](https://github.com/tk757t/MasterExile/releases). Un fichier trouvé ailleurs n'est pas le nôtre.

En attendant, un installateur de test **non signé** et une [version portable](docs/PORTABLE.md) sont construits à chaque envoi : ouvrez la dernière exécution réussie des [vérifications](https://github.com/tk757t/MasterExile/actions/workflows/ci.yml?query=branch%3Adev), puis « installateur-de-test » (il faut un compte GitHub).

Vérifier le fichier, en trois étapes :

1. Ouvrez `SHA256SUMS.txt`, fourni avec le fichier.
2. Dans PowerShell, tapez `Get-FileHash` suivi du nom du fichier téléchargé.
3. Comparez les deux suites de caractères. Si elles diffèrent, n'ouvrez pas le fichier.

La marche à suivre pour un premier essai est dans [docs/TEST-EN-JEU.md](docs/TEST-EN-JEU.md). Le jeu doit être en mode fenêtré ou fenêtré sans bordure, car un overlay ne peut pas s'afficher sur un plein écran exclusif.

L'installateur copie le programme dans votre dossier utilisateur, crée ses raccourcis et sa ligne dans les applications de Windows. Il ne demande pas les droits d'administrateur. **Pour désinstaller** : Paramètres de Windows, Applications, MasterExile. Vos réglages peuvent rester dans `%APPDATA%` et `%LOCALAPPDATA%`, dossier `io.github.tk757t.masterexile` ; supprimez-les pour tout effacer.

Signature : aucun fichier n'est signé à ce jour. Voir la [Code signing policy](docs/POLITIQUE-DE-SIGNATURE.md) et [où en est le dossier](docs/SIGNATURE.md).

| Raccourci | Action |
| --- | --- |
| Ctrl+Maj+D | Lire l'objet copié ; une deuxième fois : retour au guide |
| Ctrl+Maj+F | Cocher le prochain objectif |
| Ctrl+Maj+G | Afficher ou masquer |
| Ctrl+Maj+L | Verrouiller ou déverrouiller |
| Ctrl+Maj+← / → | Étape précédente ou suivante |

Tous se changent dans les réglages. L'icône près de l'horloge permet aussi d'afficher, de déverrouiller et de quitter.

## Vie privée

- Aucune télémétrie, aucun compte, aucune publicité.
- Les réglages, la progression, vos priorités et les objets enregistrés comme portés restent sur votre ordinateur.
- **Presse-papiers : une lecture par appui** sur le raccourci, jamais en continu. Un texte qui ne ressemble pas à une copie d'objet est aussitôt oublié. Un texte qui y ressemble sans être compris n'est pas affiché et reste en mémoire le temps de l'écran, pour que vous puissiez l'enregistrer. Rien n'est écrit dans un journal. Le code est dans [`clipboard.rs`](src-tauri/src/clipboard.rs).
- **« Enregistrer cet exemple »** écrit le texte de l'objet affiché dans un fichier sur votre ordinateur, seulement quand vous cliquez.
- **Titre de la fenêtre active.** Pour se masquer hors du jeu, MasterExile regarde deux fois par seconde si la fenêtre active s'appelle « Path of Exile 2 ». Le titre est comparé, puis oublié. Réglage activé par défaut, désactivable. Le code est dans [`native.rs`](src-tauri/src/native.rs).
- **Position de l'overlay**, gardée pour chaque écran dans un fichier de réglages.
- **Fichiers.** MasterExile ouvre ou enregistre un build, un profil, un filtre ou une sauvegarde seulement quand vous le demandez, à l'endroit que vous choisissez dans la fenêtre de Windows. Une sauvegarde contient vos réglages, votre progression, vos profils, votre build, vos objets portés, votre niveau et vos résistances, mais pas l'emplacement de `Client.txt`. Le code est dans [`files.rs`](src-tauri/src/files.rs).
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

Les règles sont dans [AGENTS.md](AGENTS.md), la façon de corriger une donnée dans [docs/METTRE-A-JOUR.md](docs/METTRE-A-JOUR.md) et les sources dans [docs/SOURCES.md](docs/SOURCES.md). Le code est sous licence [MIT](LICENSE) : réutilisez-le partout en conservant le crédit « MasterExile ».

This product isn't affiliated with or endorsed by Grinding Gear Games in any way.
