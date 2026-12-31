# Avancement

Mis à jour après chaque lot. Pour reprendre : lire ce fichier, puis continuer à « Prochaine action » sur la branche `dev`.

## Compte rendu, 28 décembre 2026

**Les 18 lots sont écrits. Rien n'a été essayé en jeu ni à la main sous Windows.**

1. **Lots.** 1 à 14 et 16 à 18 finis. 15 : dossier de signature prêt, candidature à faire par le responsable ([SIGNATURE.md](SIGNATURE.md)).
2. **Installateur.** [Dernière exécution réussie sur `dev`](https://github.com/tk757t/MasterExile/actions/workflows/ci.yml?query=branch%3Adev), puis « installateur-de-test » (compte GitHub nécessaire). Le zip contient l'installateur, la version portable et `SHA256SUMS.txt`. Dans PowerShell, `Get-FileHash` suivi du nom du fichier doit donner la même somme. Il n'est pas signé.
3. **Testé automatiquement :** logique du guide sur les 117 étapes, analyse d'objets fabriqués, verdicts, filtre, sauvegardes, fichiers abîmés, presse-papiers de Windows, construction de l'installateur. Les écrans ont été vus dans un navigateur, avec un faux système. **Pas testé :** le jeu, les raccourcis en partie, la prise de clavier, plusieurs écrans, le filtre dans le jeu, l'installation.
4. **Décisions prises :** voir plus bas.
5. **À vérifier en premier :**
   - copier un objet avec le jeu **en français** et comparer la fiche ligne par ligne : les mots ont été comparés aux fichiers du jeu le 31 décembre 2026, mais pas à une vraie copie, et tout le reste en dépend ;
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
| 3 | 13. Filtre de butin | fini, jamais chargé dans le jeu |
| 3 | 14. Confort | fini |
| 3 | 15. Installateur signé | dossier prêt ; candidature à faire par le responsable |
| 4 | 16. Actes 2 à 6 | écrits, chacun vérifié par un deuxième agent |
| 4 | 17. Encyclopédie | fini, 39 fiches écrites et 83 tirées des autres données |
| 4 | 18. Accueil de la veille | fini |

## Prochaine action

1. Essais en jeu par le responsable, avec `docs/TEST-EN-JEU.md`.
2. Ajouter aux tests de vrais objets copiés en français, et corriger `ui/item/patterns.js` si une ligne n'est pas comprise (`docs/METTRE-A-JOUR.md`).
3. Ajuster les unités et les seuils du verdict.

## Bloqué

- **Vérifier l'installateur lui-même** : le téléchargement des fichiers construits n'est pas accessible depuis l'environnement des agents. Seule la réussite de la construction est connue.
- **Licences des bibliothèques** : leurs notices ne sont pas encore jointes à l'installateur. À faire avant la première version publiée.

## Contrôle de sécurité, 28 décembre 2026

Un agent qui n'a pas écrit le code l'a relu et a tenté des entrées piégées. Rien de critique. Ce n'est pas un audit professionnel, et rien n'a été essayé sous Windows à la main.

| Constat | État |
| --- | --- |
| Un texte non reconnu restait en mémoire si on quittait l'écran par un raccourci | corrigé |
| Une sauvegarde piégée pouvait prendre Ctrl+C, Ctrl+V ou Alt+F4 | corrigé, testé |
| Un emplacement réseau de `Client.txt` était accepté | refusé, testé. Un lecteur réseau monté reste possible |
| Un fichier `.tmp` voisin pouvait être écrasé à l'enregistrement | corrigé |
| Politique de contenu de la page incomplète | complétée |
| Outils de construction non figés | figés par identifiant et `package-lock.json` |
| Notices des bibliothèques absentes | à faire, voir « Bloqué » |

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
- Le filtre de butin n'a aucun son et finit par un bloc `Show` général, pour que rien ne soit caché.
- La version portable garde ses réglages dans le dossier de l'utilisateur, pas à côté du programme.
- Dans l'acte 4, les îles sont en ordre libre ; la Baie des Ancres et l'Œil d'Hinekora sont notés facultatifs, avec leurs bonus permanents.
- Un objectif incertain est affiché « à confirmer en jeu » plutôt que caché : 18 sur 277.

## Pas vérifié

- Rien n'a été essayé en jeu.
- Un objet ou une gemme entiers copiés avec le jeu en français : aucun exemple public trouvé. Le vocabulaire, lui, vient des fichiers du jeu ([SOURCES.md](SOURCES.md)).
- L'affichage sans prise de clavier et le masquage hors du jeu : compilés et testés en partie par l'intégration continue, jamais essayés à la main sous Windows.
