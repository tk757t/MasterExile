// Rassemble les licences des bibliothèques distribuées avec MasterExile dans LICENCES-TIERCES.txt.
//   node scripts/licences.mjs             refait le fichier
//   node scripts/licences.mjs --verifier  échoue si le fichier n'est plus à jour
// S'arrête si une licence n'est pas acceptée ou si son texte est introuvable.
// Les textes absents des paquets sont dans licences/, avec leur origine.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const SORTIE = join(RACINE, 'LICENCES-TIERCES.txt');
const CIBLE = 'x86_64-pc-windows-msvc';

/** Compatibles avec la distribution de MasterExile sous MIT. MPL-2.0 : par fichier, source à indiquer. */
const ACCEPTEES = new Set([
  '0BSD', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'BSL-1.0', 'CC0-1.0', 'ISC',
  'MIT', 'MIT-0', 'MPL-2.0', 'Unicode-3.0', 'Unlicense', 'Zlib',
]);

/** Vrai si l'expression SPDX peut être respectée avec les seules licences acceptées. */
export function acceptee(expression) {
  const mots = (expression ?? '').replaceAll('/', ' OR ').match(/[()]|[^\s()]+/g) ?? [];
  let i = 0;
  const terme = () => {
    if (mots[i] !== '(') return ACCEPTEES.has(mots[i++]);
    i++;
    const v = ou();
    if (mots[i++] !== ')') throw new Error(`Licence illisible : ${expression}`);
    return v;
  };
  const et = () => { let v = terme(); while (mots[i] === 'AND') { i++; v = terme() && v; } return v; };
  const ou = () => { let v = et(); while (mots[i] === 'OR') { i++; v = et() || v; } return v; };
  const v = ou();
  // Un reste (« WITH … » par exemple) n'est pas compris : refuser plutôt que deviner.
  return v && i === mots.length;
}

const lire = (f) => readFileSync(f, 'utf8').replace(/^\uFEFF/, '').replaceAll('\r', '').replace(/[ \t]+$/gm, '').replace(/^\n+|\n+$/g, '');
const cargo = (...args) => execFileSync('cargo', args, { cwd: join(RACINE, 'src-tauri'), encoding: 'utf8', maxBuffer: 1 << 28 });

/** Les fichiers de licence d'un paquet, y compris ceux du code qu'il reprend d'ailleurs. */
function textes(dossier) {
  return readdirSync(dossier, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && /^(licen[sc]e|unlicense|copying|copyright|notice)([-_.].*)?$/i.test(f.name) && !/\.(rs|spdx)$/i.test(f.name))
    .map((f) => join(f.parentPath, f.name))
    .map((f) => ({ f, cle: relative(dossier, f).replaceAll('\\', '/') }))
    .sort((a, b) => (a.cle < b.cle ? -1 : 1)) // même ordre sous Windows et ailleurs
    .map(({ f }) => f);
}

function rassembler() {
  // Seulement ce qui est lié au programme Windows : ni outils de construction, ni macros.
  const embarquees = new Set(
    cargo('tree', '--locked', '--target', CIBLE, '-e', 'normal,no-proc-macro', '--prefix', 'none', '-f', '{p}')
      .split('\n').filter(Boolean).map((l) => l.split(' ')).map(([nom, version]) => `${nom}@${version.slice(1)}`),
  );
  const paquets = JSON.parse(cargo('metadata', '--locked', '--format-version', '1', '--filter-platform', CIBLE)).packages
    .map((p) => ({ ...p, cle: `${p.name}@${p.version}` }))
    .filter((p) => embarquees.has(p.cle) && p.source)
    .sort((a, b) => (a.cle < b.cle ? -1 : 1));
  if (paquets.length !== embarquees.size - 1) throw new Error('Des bibliothèques embarquées manquent dans cargo metadata.');

  const { bibliotheques, autres } = JSON.parse(readFileSync(join(RACINE, 'licences/complements.json'), 'utf8'));
  const cli = JSON.parse(readFileSync(join(RACINE, 'package.json'), 'utf8')).devDependencies['@tauri-apps/cli'];
  const presents = new Set([...embarquees, `@tauri-apps/cli@${cli}`]);
  const erreurs = [];
  const parTexte = new Map();
  const ajouter = (nom, fichier) => {
    const texte = lire(fichier);
    const cle = texte.replace(/\s+/g, ' ');
    const groupe = parTexte.get(cle) ?? { texte, noms: new Set() };
    groupe.noms.add(nom);
    parTexte.set(cle, groupe);
  };

  const liste = paquets.map((p) => {
    const nom = `${p.name} ${p.version}`;
    if (!acceptee(p.license)) erreurs.push(`${nom} : licence à examiner (${p.license ?? 'aucune'})`);
    const complement = bibliotheques[p.cle];
    const fichiers = complement ? [join(RACINE, 'licences', complement.fichier)] : textes(dirname(p.manifest_path));
    if (!fichiers.length) erreurs.push(`${nom} : texte de licence introuvable, à ajouter dans licences/`);
    fichiers.forEach((f) => ajouter(nom, f));
    return `- ${nom} | ${p.license} | https://crates.io/crates/${p.name}/${p.version}`;
  });
  for (const cle of Object.keys(bibliotheques)) if (!presents.has(cle)) erreurs.push(`${cle} : complément devenu inutile dans licences/complements.json`);
  for (const a of autres) {
    if (a.depend && !presents.has(a.depend)) erreurs.push(`${a.nom} : ${a.depend} a changé, revoir sa version et sa licence`);
    ajouter(a.nom, join(RACINE, 'licences', a.fichier));
    liste.push(`- ${a.nom} | ${a.licence} | ${a.origine}`);
  }
  if (erreurs.length) throw new Error(`Licences à régler :\n${erreurs.join('\n')}`);

  const trait = '='.repeat(80);
  const blocs = [...parTexte.values()].map(({ texte, noms }) => `${trait}\n${[...noms].join(', ')}\n${trait}\n\n${texte}\n`);
  return `MasterExile - Licences des bibliothèques tierces / Third-party licences

FR : MasterExile est sous licence MIT (LICENCE.txt). Il contient les bibliothèques
ci-dessous, chacune sous sa propre licence et utilisée sans modification. Le code
source de celles sous MPL-2.0 est disponible à l'adresse indiquée.

EN: MasterExile is released under the MIT licence (LICENCE.txt). It includes the
libraries below, each under its own licence and used unmodified. The source code
of those under MPL-2.0 is available at the address shown.

Fichier produit par scripts/licences.mjs / Generated by scripts/licences.mjs

${liste.join('\n')}

${blocs.join('\n')}`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const contenu = rassembler();
    if (!process.argv.includes('--verifier')) {
      writeFileSync(SORTIE, contenu);
      console.log('LICENCES-TIERCES.txt est écrit.');
    } else if (readFileSync(SORTIE, 'utf8').replaceAll('\r', '') !== contenu) {
      throw new Error("LICENCES-TIERCES.txt n'est plus à jour : lancer « node scripts/licences.mjs ».");
    } else console.log('LICENCES-TIERCES.txt est à jour.');
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
