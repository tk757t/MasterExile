# Signer MasterExile

**Où on en est, le 28 décembre 2026 : aucun fichier n'est signé et aucune candidature n'est envoyée.** Aucune version n'est publiée. Les étapes de signature de l'intégration continue sont préparées mais désactivées, et n'ont jamais été essayées.

La piste retenue est [SignPath Foundation](https://signpath.org), qui signe gratuitement des projets open source. Elle peut refuser, puis suspendre ou révoquer. Conditions relevées le 28 décembre 2026 : **relire la [page des conditions](https://signpath.org/terms) avant de candidater.**

## Conditions

| Condition | État | Ce qui manque |
| --- | --- | --- |
| Licence approuvée par l'OSI, sans double licence commerciale | Oui, MIT | |
| Aucun code propriétaire, sauf bibliothèques système | Licences des dépendances vérifiées : voir `LICENCES-TIERCES.txt`. Le chargeur WebView2 de Microsoft est sous licence BSD, mais son code n'est pas publié | Demander à SignPath s'il compte comme bibliothèque système |
| Projet maintenu | Dépôt créé le 28 décembre 2026 | De la durée |
| **Déjà publié sous la forme à signer** | **Non**, aucune version ni étiquette | Publier d'abord une version non signée, en le disant |
| Réputation vérifiable, sans seuil publié | **Nulle** : aucune étoile, aucun utilisateur connu | Des utilisateurs, des avis, des versions suivies |
| Fonctions décrites sur la page de téléchargement | Dans le README seulement | Les reprendre dans la page de la version |
| Ni logiciel indésirable, ni outil de piratage | L'overlay ne lit pas la mémoire du jeu et ne lui envoie rien | L'expliquer dans la candidature |
| Ne signer que ses propres fichiers | Installateur et programme construits depuis ce dépôt | |
| Double authentification, sur GitHub et SignPath | Activée sur GitHub, d'après le responsable | À activer sur SignPath à la création du compte |
| Auteurs, relecteurs, approbateurs | Une seule personne, `tk757t` | Demander si elle peut tenir les trois rôles |
| Chaque version approuvée à la main | Pas encore réglé | Étape 5 |
| Changements du système annoncés | En partie, dans le README | Décrire ce que l'installateur ajoute |
| Désinstallation fournie | L'installateur NSIS de Tauri en crée une ; pas essayée | L'essayer et l'expliquer dans le README |
| Nom de produit et version identiques partout | `MasterExile` ; version `0.1.0` lue dans `Cargo.toml` | Les contrôler dans les propriétés des fichiers construits |
| Page « Code signing policy » | [Rédigée](POLITIQUE-DE-SIGNATURE.md), pas en vigueur | Un lien avec ce terme dans le README et sur chaque page de téléchargement |

## Ce que seul le responsable peut faire, dans l'ordre

1. **Activer la double authentification** sur [GitHub](https://github.com/settings/security).
2. **Essayer le programme en jeu, puis publier une première version non signée** : une étiquette (par exemple `v0.1.0`) et une page de version avec les fonctions, les sommes, la désinstallation et le lien « Code signing policy ».
3. **Poser ces questions à SignPath**, car leurs pages n'y répondent pas :
   - Un pseudonyme GitHub suffit-il pour l'équipe et la candidature ? Nos règles interdisent de publier un vrai nom. **La réponse peut être non.**
   - Une seule personne peut-elle être auteur, relecteur et approbateur ?
   - Une construction lancée par une étiquette respecte-t-elle la règle des branches autorisées ?
   - Du code écrit en grande partie avec une IA pose-t-il un problème ?
4. **Candidater** sur <https://signpath.org/apply.html>. Le contenu du formulaire n'a pas pu être lu ici : ne rien inventer, notamment sur la réputation.
5. **Une fois accepté, régler SignPath** ([projets](https://docs.signpath.io/projects), [GitHub](https://docs.signpath.io/trusted-build-systems/github)) :
   - activer la double authentification ;
   - projet : par exemple `masterexile`, adresse `https://github.com/tk757t/MasterExile` ;
   - système de construction de confiance « GitHub.com », ajouté à l'organisation puis relié au projet ;
   - politique `release-signing` : vérification du système de construction et de l'origine, branches autorisées, approbation manuelle ;
   - configuration d'artefact ci-dessous, par défaut ;
   - un jeton d'API pour un utilisateur qui a le droit d'envoyer des demandes à cette politique.
6. **Régler GitHub** ([Settings → Secrets and variables → Actions](https://github.com/tk757t/MasterExile/settings/secrets/actions)) :

| Type | Nom | Valeur |
| --- | --- | --- |
| Secret | `SIGNPATH_API_TOKEN` | Le jeton ; jamais dans un fichier, un message ou une capture |
| Variable | `SIGNPATH_ORGANISATION` | L'identifiant de l'organisation SignPath |
| Variable | `SIGNPATH_PROJET` | Le nom court (« slug ») du projet SignPath |
| Variable | `SIGNPATH_ACTIF` | `oui`, **en dernier** |

7. **Protéger le jeton avant d'activer quoi que ce soit** :
   - dans `ci.yml`, vérifier que l'identifiant de commit de l'action SignPath correspond à la version voulue. Il est déjà figé ;
   - ranger le secret dans un environnement GitHub limité aux étiquettes `v*`, avec votre approbation.

## Ce qui se passe ensuite

À chaque étiquette commençant par `v`, GitHub construit les fichiers et envoie l'artefact `installateur-de-test` à SignPath. Le responsable approuve à la main. GitHub récupère les fichiers, vérifie la signature et refait les sommes. Un envoi sans étiquette reste non signé.

L'étape attend l'approbation pendant trois heures, puis échoue (`wait-for-completion-timeout-in-seconds` dans `ci.yml`).

## Quels fichiers signer

L'artefact est un zip : la racine de la configuration est donc `zip-file`. **La version portable est un zip dans ce zip, et son `MasterExile.exe` doit être signé aussi.** Ébauche **non essayée** ; la documentation ne dit pas clairement si un zip imbriqué est accepté :

```xml
<artifact-configuration xmlns="http://signpath.io/artifact-configuration/v1">
  <zip-file>
    <pe-file path="MasterExile_*-setup.exe" product-name="MasterExile">
      <authenticode-sign/>
    </pe-file>
    <zip-file path="MasterExile_*_portable.zip">
      <pe-file path="MasterExile/MasterExile.exe" product-name="MasterExile">
        <authenticode-sign/>
      </pe-file>
    </zip-file>
  </zip-file>
</artifact-configuration>
```

La vérification automatique contrôle l'installateur et le programme du zip portable.

**Limite à régler :** signer l'installateur ne signe pas le programme **qu'il installe**, ni son désinstallateur. La documentation de SignPath ne mentionne pas NSIS parmi les formats dont elle signe le contenu. Il faudrait signer le programme avant de fabriquer l'installateur : à étudier.

## Ce qu'on n'écrit jamais trop tôt

- **« Signé »** : seulement après avoir vérifié le fichier publié lui-même, sous Windows, avec `Get-AuthenticodeSignature` (état `Valid`). Préciser quel fichier.
- **« Sans avertissement »** : jamais. D'après [Microsoft](https://learn.microsoft.com/windows/apps/package-and-deploy/smartscreen-reputation), un nouveau fichier peut encore déclencher SmartScreen malgré sa signature, le temps que la réputation se fasse.
- **« Approuvé par SignPath »** ou « sûr parce que signé » : une signature indique l'origine d'un fichier et qu'il n'a pas été modifié, pas qu'il est sans défaut.
