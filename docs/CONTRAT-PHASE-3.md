# Contrats de la phase 3

Fonctions pures, sans DOM ni stockage, sans exception quel que soit le fichier. Tout fichier est une donnée : rien n'y est exécuté ni affiché comme du HTML.

## Fichiers, côté Rust

```
open_file(kind)              // kind : 'build' | 'profile' | 'backup' -> texte, ou null si le joueur annule ; erreurs : 'too_big' | 'not_text' | 'other'
save_file(kind, name, text)  // kind : 'profile' | 'backup' | 'filter' -> true, ou false si annulé ; erreurs : 'exists' (un autre fichier serait écrasé) | 'other'
```

Le joueur choisit toujours l'emplacement dans la fenêtre de Windows. L'extension est imposée : `.build`, `.json`, `.filter`. Taille lue : 1 Mo au plus. La page n'a aucun autre accès aux fichiers.

## Build : `ui/build.js`

Format officiel de GGG, version 1, présenté comme expérimental : <https://www.pathofexile.com/developer/docs/game>.

```js
parseBuild(text)  // -> { ok: true, build } ou { ok: false, reason: 'empty' | 'not_json' | 'not_build' | 'too_big' }
// build : { name, author, description, ascendancy, passives: nombre, skills: [ { id, name, levels, text, supports: nombre } ],
//           slots: [ { slot, unique, text, levels } ] }     textes sans balises, longueur limitée ; levels : [min, max] ou null
// slot : 'helmet' | 'body' | … | 'main' | 'off' | null si l'emplacement est inconnu
restoreBuild(raw)                     // build relu du stockage, ou null
buildMentions(build, stats)           // -> [ id de statistique ] cités dans les textes du build, en français ou en anglais
weightsFor(base, mentions)            // -> poids : ceux du profil de base, avec au moins 4 pour chaque statistique citée
adviceFor(build, slots, level)        // -> [ { slot, levels, unique, text } ] écrits par l'auteur du build pour ces emplacements et ce niveau
```

Champs absents : `null` pour `author`, `ascendancy`, `unique` et `levels`, texte vide pour `description` et `text`. Une statistique qui en regroupe d'autres (`res_all`, `all_attributes`) relève aussi celles qu'elle regroupe. Les textes des passifs et des soutiens ne sont pas gardés.

`name` d'une aptitude : tiré de son identifiant (`SkillGemEarthquake` → « Earthquake »), sans le présenter comme un nom officiel.

## Filtre : `ui/filter.js`

```js
WEAPONS                                       // [ { id: classe, name: nom anglais du jeu } ]
makeFilter({ profile, weapons, name, date })  // -> texte du fichier .filter
filterSummary({ profile, weapons })           // -> [ code ] : ce qui est mis en valeur, pour l'affichage
```

Jamais de bloc `Hide` ni `Minimal`. Un dernier bloc `Show` sans condition garantit que rien n'est caché. Le contenu est écrit pour MasterExile ; aucun bloc ne vient d'un filtre existant.

## Sauvegarde : `ui/backup.js`

```js
exportProfile({ name, weights })      // -> texte JSON
importProfile(text, known)            // -> { ok: true, name, weights } ou { ok: false, reason: 'not_json' | 'not_profile' | 'too_big' | 'newer' }
exportAll({ settings, progress, gear, profiles, player, seen, timer, build })  // -> texte JSON, sans l'emplacement de Client.txt
importAll(text)                       // -> { ok: true, data } ou { ok: false, reason: 'not_json' | 'not_backup' | 'too_big' | 'newer' }
```

L'appelant exporte `pause(timer, now)`. Un nouveau réglage doit être ajouté à `SETTINGS` dans `ui/backup.js`, sinon il n'est pas sauvegardé.

`importAll` ne rend que les clés connues ; chaque valeur passe ensuite par les fonctions de restauration habituelles.

## Chronomètre : `ui/timer.js`

```js
newTimer()                       // { running: false, since: null, act: null, acts: {} }  temps en millisecondes
start(timer, act, now) ; pause(timer, now) ; toAct(timer, act, now) ; elapsed(timer, act, now) ; resetAct(timer, act, now)
restoreTimer(raw)                // toujours en pause au démarrage
formatTime(ms)                   // '0:07', '12:34', '1:02:03'
```
