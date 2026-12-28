# Test en jeu

Une liste de 15 minutes par phase, dans l'ordre. Cochez ce qui donne le résultat attendu ; notez le reste. **Rien de ce qui suit n'a encore été essayé en jeu.**

Préparation : Windows 10 ou 11, Path of Exile 2 en mode fenêtré ou fenêtré sans bordure.

## Phase 1 : la base

### Installer (3 min)
- [ ] Télécharger `installateur-de-test` depuis la page de l'intégration continue, puis l'extraire. → Un fichier `.exe` et `SHA256SUMS.txt`.
- [ ] Dans PowerShell : `Get-FileHash .\MasterExile_*.exe`. → La même suite de caractères que dans `SHA256SUMS.txt` (majuscules et minuscules sont équivalentes).
- [ ] Lancer l'installateur. → Windows peut afficher « Windows a protégé votre ordinateur », car l'installateur n'est **pas signé**. Si la somme est la bonne : « Informations complémentaires », puis « Exécuter quand même ». Sinon, arrêtez-vous.
- [ ] Ouvrir MasterExile. → Un écran de bienvenue en trois étapes, qu'on peut passer.

### Suivi de campagne (3 min)
- [ ] À l'étape 3 du premier lancement, activer le suivi de zone. → « Suivi actif. » Sinon, indiquer l'emplacement de `Client.txt`.
- [ ] Changer de zone en jeu. → Le guide avance quand la zone est nouvelle.
- [ ] Verrouiller (Ctrl+Maj+L), puis Ctrl+Maj+F en jeu. → Le prochain objectif se coche ; le jeu garde la main.
- [ ] Revenir au campement avec des objectifs non cochés. → Le guide ne change pas d'étape ; un rappel donne le raccourci si le campement est l'étape suivante.

### Objets (7 min)
- [ ] Survoler un anneau, Ctrl+C, puis Ctrl+Maj+D. → Sa fiche s'affiche, chaque ligne est expliquée, verdict « Je ne peux pas juger » avec ce qu'il faut faire.
- [ ] **Comparer la fiche et le jeu, ligne par ligne.** → Aucune ligne manquante. Une ligne marquée « Non comprise » est à signaler.
- [ ] « Enregistrer cet exemple ». → Le chemin du fichier s'affiche. **Ces fichiers sont très utiles : gardez-en un par type d'objet.**
- [ ] « Porté : anneau 1 », puis copier et lire un autre anneau. → Un verdict, deux ou trois raisons, la mention « Estimation ».
- [ ] Même chose avec une arme et une armure. → Les dégâts par seconde affichés ressemblent à ceux du jeu.
- [ ] Copier un objet unique. → « Je ne peux pas juger ».
- [ ] Copier une phrase quelconque, puis Ctrl+Maj+D. → « Ce n'est pas un objet du jeu », sans afficher la phrase.
- [ ] Ctrl+Maj+D une deuxième fois sur le même objet. → Retour au guide.

### Réglages (2 min)
- [ ] Changer un raccourci. → Il marche tout de suite, et après un redémarrage.
- [ ] Choisir un raccourci déjà pris par un autre logiciel. → Un message le dit.
- [ ] Mettre le jeu en anglais (facultatif) et copier un objet. → Il est compris aussi.
