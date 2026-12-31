**Français** · [English](README.en.md)

# MasterExile

![Le guide de la campagne, un objet expliqué et comparé, le bilan des résistances](docs/accueil.png)

Vous débutez dans Path of Exile 2 et vous quittez sans cesse le jeu pour comprendre ? MasterExile affiche l'explication par-dessus le jeu, en mots simples et avec la raison de chaque conseil. Il est gratuit, et tout son code est public.

> **Version de développement, pas encore essayée en jeu.** Il n'y a pas de version publiée. Le texte exact d'un objet copié avec le jeu en français reste à vérifier. [Aider à tester](#installation)

## Ce qu'il fait

**Comprendre un objet.** Survolez-le, faites Ctrl+C, puis Ctrl+Maj+D. Chaque ligne connue est expliquée, l'objet est comparé à celui que vous portez, et une seule prochaine étape est conseillée. Dans le doute, il répond « je ne peux pas juger ».

**Avancer dans la campagne.** Les objectifs des six actes, zone par zone, avec les 30 bonus permanents. Il vous rappelle ceux que vous oubliez.

**Éviter les pièges du début.** Le bilan des résistances dit laquelle corriger en premier. Plus de 120 fiches courtes expliquent les statistiques, les orbes, les gemmes et les mécaniques.

**Suivre un build.** Il lit un fichier `.build` pour juger les objets selon vos besoins, et crée un filtre de butin simple qui ne cache rien.

Vous choisissez la langue (français ou anglais), le thème, la taille, l'opacité, la position et les raccourcis.

## Pourquoi lui faire confiance

| MasterExile ne fait jamais | Vérifiez vous-même |
| --- | --- |
| Envoyer une touche ou un clic au jeu, lire sa mémoire, modifier ses fichiers | [`main.rs`](src-tauri/src/main.rs), [`native.rs`](src-tauri/src/native.rs) |
| Surveiller votre presse-papiers : une lecture par appui, pas plus | [`clipboard.rs`](src-tauri/src/clipboard.rs) |
| Garder vos messages ou le nom de votre personnage | [`log.rs`](src-tauri/src/log.rs) |
| Demander un compte, un mot de passe ou un cookie de session | Aucun écran ne le demande |
| Envoyer vos données : il n'ouvre aucune connexion pendant l'utilisation | [Connexions réseau](#connexions-réseau) |

**Le seul endroit officiel est ce dépôt**, `github.com/tk757t/MasterExile`. Un fichier trouvé ailleurs n'est pas le nôtre.

## Installation

Il faut Windows 10 ou 11, et le jeu en mode fenêtré ou fenêtré sans bordure.

La première version paraîtra sur la [page des versions](https://github.com/tk757t/MasterExile/releases). En attendant, vous pouvez essayer la version de test, avec un compte GitHub :

1. Ouvrez la dernière exécution réussie des [vérifications](https://github.com/tk757t/MasterExile/actions/workflows/ci.yml?query=branch%3Adev) et téléchargez « installateur-de-test ».
2. Dans PowerShell, tapez `Get-FileHash` suivi du nom du fichier, puis comparez le résultat avec `SHA256SUMS.txt`. S'ils diffèrent, n'ouvrez pas le fichier.
3. Lancez l'installateur, ou la [version portable](docs/PORTABLE.md). Aucun droit d'administrateur n'est demandé.

Ces fichiers **ne sont pas signés** : Windows peut afficher un avertissement. Voir la [politique de signature](docs/POLITIQUE-DE-SIGNATURE.md) et [où en est le dossier](docs/SIGNATURE.md).

Suivez ensuite la [liste d'essais en jeu](docs/TEST-EN-JEU.md) et [dites-nous ce qui ne va pas](https://github.com/tk757t/MasterExile/issues). Ne joignez ni nom de compte, ni capture de votre messagerie.

**Pour désinstaller :** Paramètres de Windows, Applications, MasterExile. Vos réglages peuvent rester dans `%APPDATA%` et `%LOCALAPPDATA%`, dossier `io.github.tk757t.masterexile`. Supprimez-les pour tout effacer.

## Raccourcis

| Raccourci | Action |
| --- | --- |
| Ctrl+Maj+D | Lire l'objet copié ; une deuxième fois : retour au guide |
| Ctrl+Maj+F | Cocher le prochain objectif |
| Ctrl+Maj+G | Afficher ou masquer |
| Ctrl+Maj+L | Verrouiller ou déverrouiller |
| Ctrl+Maj+← / → | Étape précédente ou suivante |

Tous se changent dans les réglages. Verrouillé, l'overlay laisse passer les clics vers le jeu. L'icône près de l'horloge permet aussi d'afficher, de déverrouiller et de quitter.

## Vie privée

Aucune télémétrie, aucun compte, aucune publicité. Vos réglages, votre progression et vos objets restent sur votre ordinateur.

- **Presse-papiers.** Une lecture par appui sur le raccourci, jamais en continu. Un texte qui ne ressemble pas à une copie d'objet est aussitôt oublié. Un texte qui y ressemble sans être compris n'est pas affiché et reste en mémoire le temps de l'écran, pour que vous puissiez l'enregistrer.
- **« Enregistrer cet exemple ».** Écrit le texte de l'objet dans un fichier sur votre ordinateur, seulement quand vous cliquez.
- **Titre de la fenêtre active.** Pour se masquer hors du jeu, MasterExile regarde deux fois par seconde si la fenêtre active s'appelle « Path of Exile 2 ». Le titre est comparé, puis oublié. Il regarde aussi si cette fenêtre est la sienne. Réglage activé par défaut, désactivable.
- **Suivi de zone, désactivé par défaut.** Si vous l'activez, MasterExile lit les nouvelles lignes du journal du jeu (`Client.txt`) et n'en retient que l'identifiant de la zone.
- **Fichiers.** Un build, un profil, un filtre ou une sauvegarde est ouvert ou enregistré seulement quand vous le demandez, là où vous le choisissez. Une sauvegarde contient vos réglages, votre progression, vos profils, votre build, vos objets portés, votre niveau et vos résistances, mais pas l'emplacement de `Client.txt`. Le code est dans [`files.rs`](src-tauri/src/files.rs).
- **Position de l'overlay.** Gardée pour chaque écran dans un fichier de réglages.

### Connexions réseau

| Quand | Destination | Raison |
| --- | --- | --- |
| Pendant l'utilisation | Aucune connexion faite par le code de MasterExile | |
| À l'installation, seulement si WebView2 manque | Microsoft | Composant d'affichage de Windows, déjà présent sur la plupart des PC |

WebView2 est un composant de Microsoft, qui a ses propres règles de confidentialité.

## Contribuer

Le guide a été écrit pour la version 1.0.1 du jeu, à partir de [sources publiques](docs/SOURCES.md). Les points incertains sont marqués « à confirmer en jeu ». Voyez [comment corriger une donnée](docs/METTRE-A-JOUR.md) et les [règles du projet](AGENTS.md). Une partie du code est écrite avec un assistant d'IA (Claude).

Pour compiler, il faut [Rust](https://rustup.rs), Node.js et les [prérequis de Tauri](https://tauri.app/start/prerequisites/) :

```sh
npm ci
npm test
npx tauri build
```

Le code est sous licence [MIT](LICENSE) : réutilisez-le partout en conservant le crédit « MasterExile ». Les licences des bibliothèques utilisées sont dans [LICENCES-TIERCES.txt](LICENCES-TIERCES.txt), aussi joint à l'installateur et à la version portable.

MasterExile n'est ni affilié à Grinding Gear Games, ni approuvé par eux.
This product isn't affiliated with or endorsed by Grinding Gear Games in any way.
