[English](en/IN-GAME-TEST.md)

# Test en jeu

Une liste de 15 minutes par phase, dans l'ordre. Cochez ce qui donne le résultat attendu ; notez le reste. **Rien de ce qui suit n'a encore été essayé en jeu.**

Préparation : Windows 10 ou 11, Path of Exile 2 en mode fenêtré ou fenêtré sans bordure.

## Phase 1 : la base

### Installer (3 min)
- [ ] Télécharger les trois fichiers de la [dernière version](https://github.com/tk757t/MasterExile/releases/latest). → L'installateur `.exe`, la version portable `.zip` et `SHA256SUMS.txt`.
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
- [ ] Réglages → « Langue » : passer en anglais, puis clic droit sur l'icône près de l'horloge. → Les écrans et le menu changent de langue.
- [ ] Mettre le jeu en anglais (facultatif) et copier un objet. → Il est compris aussi.

## Phase 2 : les besoins des joueurs

### Se faire oublier (4 min)
- [ ] En jeu, passer sur une autre fenêtre (Alt+Tab). → L'overlay disparaît en moins d'une seconde.
- [ ] Revenir au jeu. → L'overlay réapparaît et **le jeu garde le clavier** : le personnage répond tout de suite.
- [ ] Masquer avec Ctrl+Maj+G, quitter le jeu, y revenir. → L'overlay reste masqué.
- [ ] En jeu, verrouiller et déverrouiller avec Ctrl+Maj+L. → Le jeu garde le clavier à chaque fois.
- [ ] Avec deux écrans : déplacer l'overlay, redémarrer MasterExile. → Il revient au même endroit. Réglages → « Écran » le déplace.
- [ ] Débrancher l'écran où il se trouve, puis Ctrl+Maj+G deux fois. → Il est sur l'écran principal.

### Résistances (3 min)
- [ ] « Perso » → « Faire le bilan des résistances », recopier les quatre valeurs. → La plus basse est annoncée en premier, avec où chercher.
- [ ] **Noter ses résistances juste avant et juste après le passage à l'acte 2.** → Feu, froid et foudre baissent de 10, pas le chaos. Dites-nous si c'est autre chose.

### Bonus et mort (2 min)
- [ ] Avancer dans le guide en laissant un bonus permanent non coché. → Un rappel, une seule fois, avec la zone.
- [ ] À la prochaine mort, suivre « Fiches » → « Comprendre sa mort ». → L'icône est bien à côté des boutons de résurrection. **Noter son nom en français.**

### Gemmes et prochaine étape (5 min)
- [ ] Copier une gemme de soutien (Ctrl+C), puis Ctrl+Maj+D. → Ses inconvénients sont en haut. Enregistrer l'exemple : le format des gemmes n'a jamais été vérifié.
- [ ] Copier un objet normal, un magique et un rare. → « À faire » propose une seule chose, avec la raison et le risque.
- [ ] Copier un orbe. → Son effet correspond au texte du jeu, et son nom français est le bon.

## Phase 3 : build, filtre, version portable

### Build (4 min)
- [ ] « Perso » → « Lire un fichier .build », ouvrir un build du dossier `Documents\My Games\Path of Exile 2\BuildPlanner`. → Son nom, ses conseils et ses aptitudes s'affichent. Le fichier n'est pas modifié. Si aucune fenêtre ne s'ouvre au clic, dites-le-nous : MasterExile ne sait pas distinguer cette panne d'une annulation.
- [ ] Vérifier que les conseils sont rangés au bon emplacement, surtout pour les armes et la main secondaire.
- [ ] « Créer ce profil et l'utiliser », puis lire un objet. → Le verdict cite ce profil, et le conseil du build s'affiche sous le verdict.
- [ ] Ouvrir un fichier quelconque renommé en `.build`. → Un message clair, rien d'autre.

### Filtre (5 min)
- [ ] « Perso » → « Filtre de butin », choisir une arme, enregistrer dans `Documents\My Games\Path of Exile 2`. → La fenêtre de Windows demande où.
- [ ] Dans le jeu : Échap, Options, onglet Jeu, choisir le filtre. → **Aucune erreur.** S'il y en a une, notez la ligne indiquée.
- [ ] Ramasser du butin dans une zone. → Les orbes et les objets rares ressortent. **Aucun objet n'est caché.**
- [ ] Refaire l'essai avec le jeu en français. → Même résultat ; sinon, dites-le-nous.

### Confort (4 min)
- [ ] Réglages → « Chronomètre par acte ». → Il apparaît dans le guide, se lance et se met en pause.
- [ ] « Exporter tous mes réglages », changer deux réglages, puis « Importer ». → Tout revient comme avant ; le suivi de zone est coupé.
- [ ] Extraire la version portable et lancer `MasterExile.exe`. → Elle s'ouvre sans installation, avec les mêmes réglages.

### Désinstaller (2 min)
- [ ] Paramètres de Windows, Applications, MasterExile, Désinstaller. → Le programme et ses raccourcis disparaissent.

## Phase 4 : toute la campagne et les fiches

Le guide compte 117 étapes écrites sans avoir joué. Le plus utile est de signaler **l'endroit exact où il se trompe**.

### À vérifier en premier (5 min)
- [ ] Acte 2, à la caravane : aller aux Portes d'Halani **fermées**, puis revenir. → Le guide reste sur l'étape de la caravane. S'il saute, dites-le-nous.
- [ ] Entrer dans un nouvel acte. → Le guide passe à sa première étape et propose le bilan des résistances à la fin du précédent.
- [ ] Une étape porte « à confirmer en jeu ». → Dites-nous si elle est juste.

### Ordre libre et détours (6 min)
- [ ] Acte 4 : faire deux îles dans un autre ordre que celui du guide. → Il affiche l'île où vous êtes, et rien n'est annoncé « oublié » entre-temps.
- [ ] Repasser par Marcheroi entre deux îles. → Le guide ne quitte pas les îles tant qu'il en reste d'obligatoires.
- [ ] Entrer dans une zone facultative, puis revenir. → Il montre la zone facultative, puis revient aux objectifs restants.
- [ ] Le guide ne suit pas une zone. → Notez son nom : son identifiant est à corriger.

### Fiches (4 min)
- [ ] « Fiches », chercher « resist feu », « orbes », « dps ». → Des résultats utiles.
- [ ] Lire trois fiches sur des choses que vous connaissez. → Elles sont justes et se comprennent sans connaître le jeu.
