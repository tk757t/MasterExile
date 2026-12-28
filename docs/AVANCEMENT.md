# Avancement

Mis à jour après chaque lot. Pour reprendre : lire ce fichier, puis continuer à « Prochaine action » sur la branche `dev`.

## Compte rendu, 28 décembre 2026

**Les 18 lots sont écrits. Rien n'a été essayé en jeu ni à la main sous Windows.**

1. **Lots.** 1 à 14 et 16 à 18 finis. 15 : dossier de signature prêt, candidature à faire par le responsable ([SIGNATURE.md](SIGNATURE.md)).
2. **Installateur.** [Dernière exécution réussie sur `dev`](https://github.com/tk757t/MasterExile/actions/workflows/ci.yml?query=branch%3Adev), puis « installateur-de-test » (compte GitHub nécessaire). Le zip contient l'installateur, la version portable et `SHA256SUMS.txt`. Dans PowerShell, `Get-FileHash` suivi du nom du fichier doit donner la même somme. Il n'est pas signé.
3. **Testé automatiquement :** logique du guide sur les 117 étapes, analyse d'objets fabriqués, verdicts, filtre, sauvegardes, fichiers abîmés, presse-papiers de Windows, construction de l'installateur. Les écrans ont été vus dans un navigateur, avec un faux système. **Pas testé :** le jeu, les raccourcis en partie, la prise de clavier, plusieurs écrans, le filtre dans le jeu, l'installation.
4. **Décisions prises :** voir plus bas.
5. **À vérifier en premier :**
   - copier un objet avec le jeu **en français** et comparer la fiche ligne par ligne : ce format n'a pas pu être vérifié, et tout le reste en dépend ;
   - en jeu, verrouiller, masquer, faire Alt+Tab : le jeu doit garder le clavier ;
   - suivre le guide sur un changement d'acte, et aux Portes d'Halani fermées de l'acte 2.

La liste complète est dans [TEST-EN-JEU.md](TEST-EN-JEU.md).

## État

| Phase | Lot | État |
| --- | --- | --- |
| 1 | 1. Suivi de campagne | fini |
| 1 | 2. Lire un objet | fini |
| 1 | 3. Fiche qui explique | fini |
| 1 | 4. Comparer | fini |
| 1 | 5. Prêt à tester | fini |
| 2 | 6. Bilan des résistances | fini |
| 2 | 7. Bonus à ne pas rater | fini |
| 2 | 8. Se faire oublier | fini |
| 2 | 9. Fiche de gemme | fini |
| 2 | 10. Que faire de cet objet | fini |
| 2 | 11. Comprendre sa mort | fini |
| 3 | 12. Builds | fini |
| 3 | 13. Filtre de loot | fini, jamais chargé dans le jeu |
| 3 | 14. Confort | fini |
| 3 | 15. Installateur signé | dossier prêt ; candidature à faire par le responsable |
| 4 | 16. Actes 2 à 6 | écrits, chacun vérifié par un deuxième agent |
| 4 | 17. Encyclopédie | fini, 39 fiches écrites et 83 tirées des autres données |
| 4 | 18. Accueil de la veille | fini |

## Prochaine action

1. Essais en jeu par le responsable, avec `docs/TEST-EN-JEU.md`.
2. Corriger d'abord les formulations françaises dans `ui/item/patterns.js`, à partir de vrais exemples (`docs/METTRE-A-JOUR.md`).
3. Ajuster les unités et les seuils du verdict.

## Bloqué

- **Vérifier l'installateur lui-même** : le téléchargement des fichiers construits n'est pas accessible depuis l'environnement des agents. Seule la réussite de la construction est connue.
- **Épingler l'action SignPath** par son identifiant de commit : à faire avant d'activer la signature.

## Décisions prises

- Raccourci pour cocher l'objectif suivant : Ctrl+Maj+F (« fait »).
- Le presse-papiers est filtré en Rust : un texte qui ne ressemble pas à un objet n'atteint jamais la page.
- Toute ligne d'effet non comprise donne « je ne peux pas juger » : on ne peut pas savoir si elle est importante.

- Un deuxième appui sur le raccourci d'objet, avec le même objet, revient au guide : utile quand l'overlay est verrouillé.
- Une résistance maximale ne compte que si les trois résistances élémentaires du joueur sont connues et à 75 %.
- Deux arbalètes au temps de rechargement différent : pas de verdict.
- Les unités et les seuils du verdict sont des choix du projet, à ajuster après des essais en jeu.

- `tauri-plugin-window-state` est retiré : la position par écran est gérée par `position.rs`. `windows-sys`, déjà utilisée par Tauri, sert à afficher la fenêtre sans prendre le clavier au jeu.
- Résistances : jamais négatif, viser 30 %, puis 75 % avant la fin de la campagne. Les guides ne sont pas d'accord entre eux.
- Prochaine étape : dans le doute, toujours « le garder ». Vendre ou démonter seulement si l'objet est jugé moins bon et qu'il n'est pas l'objet porté.
- Un fichier `.build` ne dit pas quelles statistiques comptent : le joueur confirme celles que ses textes citent.
- Le filtre de loot n'a aucun son et finit par un bloc `Show` général, pour que rien ne soit caché.
- La version portable garde ses réglages dans le dossier de l'utilisateur, pas à côté du programme.
- Dans l'acte 4, les îles sont en ordre libre ; la Baie des Ancres et l'Œil d'Hinekora sont notés facultatifs, avec leurs bonus permanents.
- Un objectif incertain est affiché « à confirmer en jeu » plutôt que caché : 18 sur 277.

## À décider par le responsable du projet

- Le tout premier commit du dépôt porte une adresse e-mail personnelle, visible publiquement et contraire à `AGENTS.md`. La retirer demande de réécrire l'historique : interdit aux agents, donc laissé tel quel.

## Pas vérifié

- Rien n'a été essayé en jeu.
- Le texte exact d'un objet ou d'une gemme copiés avec le jeu en français : aucun exemple public trouvé.
- L'affichage sans prise de clavier et le masquage hors du jeu : compilés et testés en partie par l'intégration continue, jamais essayés à la main sous Windows.
