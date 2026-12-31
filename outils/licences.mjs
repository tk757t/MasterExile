// Prépare les notices des bibliothèques incluses dans le programme Windows.
// Usage : node outils/licences.mjs   → src-tauri/gen/licences/
// S'arrête si une bibliothèque n'a aucun texte de licence, ou une licence qui n'est pas acceptée.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const LICENCE_FILE = /^(licen[cs]e|unlicense|copying|copyright|notice)([-_.].*)?$/i;

// Paquets publiés sans leur texte : voir licences/README.md.
const BY_HAND = {
  'alloc-stdlib': 'alloc-stdlib.txt',
  'clipboard-win': 'clipboard-win.txt',
  selectors: 'selectors.txt',
  'webview2-com': 'webview2-rs.txt',
  'webview2-com-macros': 'webview2-rs.txt',
  'webview2-com-sys': 'webview2-rs.txt',
};

// Ce que cargo ne connaît pas. `suit` : la version à revérifier quand cet outil ou ce paquet change.
const OTHERS = [
  {
    name: 'Microsoft WebView2 Loader', version: '1.0.3800.47', license: 'BSD-3-Clause', suit: 'webview2-com-sys 0.39.1',
    source: 'https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.3800.47', file: 'webview2-loader.txt',
  },
  {
    name: 'NSIS', version: '3.11', license: 'Zlib AND bzip2-1.0.6 AND CPL-1.0', suit: '@tauri-apps/cli 2.13.1',
    source: 'https://nsis.sourceforge.io', file: 'nsis.txt',
  },
  {
    name: 'nsis_tauri_utils', version: '0.6.1', license: 'MIT OR Apache-2.0', suit: '@tauri-apps/cli 2.13.1',
    source: 'https://github.com/tauri-apps/nsis-tauri-utils', file: 'nsis-tauri-utils.txt',
  },
];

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

// Bibliothèques atteintes par des dépendances normales : pas celles de test ni de construction.
export function shipped(metadata) {
  const nodes = new Map(metadata.resolve.nodes.map((n) => [n.id, n]));
  const seen = new Set();
  const todo = [metadata.resolve.root];
  while (todo.length) {
    const id = todo.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    for (const dep of nodes.get(id).deps) if (dep.dep_kinds.some((k) => k.kind === null)) todo.push(dep.pkg);
  }
  seen.delete(metadata.resolve.root);
  return metadata.packages
    .filter((p) => seen.has(p.id))
    .sort((a, b) => (a.name + a.version < b.name + b.version ? -1 : 1));
}

export function notices(entries) {
  const refused = entries.filter((e) => !e.checked && !acceptee(e.license)).map((e) => `${e.name} ${e.version} (${e.license})`);
  if (refused.length) throw new Error(`Licence à examiner : ${refused.join(', ')}.`);
  const missing = entries.filter((e) => !e.texts.length).map((e) => `${e.name} ${e.version}`);
  if (missing.length) throw new Error(`Aucun texte de licence pour : ${missing.join(', ')}. Voir licences/README.md.`);

  // Un même texte n'est écrit qu'une fois, avec toutes les bibliothèques concernées.
  const groups = new Map();
  for (const entry of entries) {
    for (const raw of entry.texts) {
      const text = raw.replace(/\r/g, '').replace(/[ \t]+$/gm, '').trim();
      const key = text.replace(/\s+/g, ' ');
      if (!groups.has(key)) groups.set(key, { text, names: new Set() });
      groups.get(key).names.add(`${entry.name} ${entry.version}`);
    }
  }
  const line = '='.repeat(78);
  return [
    'BIBLIOTHÈQUES INCLUSES DANS MASTEREXILE / LIBRARIES INCLUDED IN MASTEREXILE',
    '',
    'MasterExile est sous licence MIT (LICENCE.txt). Il inclut les bibliothèques ci-dessous,',
    'chacune sous sa propre licence et sans modification. Le code source de celles qui',
    "viennent de crates.io, dont celles sous MPL-2.0, est à l'adresse indiquée. Le",
    'chargeur WebView2 est fourni par Microsoft sans son code source. NSIS et',
    "nsis_tauri_utils ne servent qu'à l'installateur. La bibliothèque standard de Rust a",
    'son propre fichier, LICENCES-RUST.html.',
    '',
    'MasterExile is under the MIT license (LICENCE.txt). It includes the libraries below,',
    'each under its own license and unmodified. The source code of those from crates.io,',
    'including those under MPL-2.0, is at the address shown. The WebView2 loader is',
    'provided by Microsoft without its source code. NSIS and nsis_tauri_utils are only used',
    'by the installer. The Rust standard library has its own file, LICENCES-RUST.html.',
    '',
    ...entries.map((e) => `- ${e.name} ${e.version} | ${e.license} | ${e.source}`),
    '',
    ...[...groups.values()].flatMap(({ text, names }) => [line, [...names].join(', '), line, '', text, '']),
  ].join('\n');
}

function main() {
  const cwd = join(root, 'src-tauri');
  const metadata = JSON.parse(
    execFileSync('cargo', ['metadata', '--locked', '--format-version', '1', '--filter-platform', 'x86_64-pc-windows-msvc'], {
      cwd,
      maxBuffer: 1 << 28,
    }),
  );
  const byHand = (file) => readFileSync(join(root, 'licences', file), 'utf8');
  const entries = shipped(metadata).map((p) => {
    const dir = dirname(p.manifest_path);
    // Les sous-dossiers comptent : du code repris d'ailleurs y garde sa licence.
    const files = readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile() && LICENCE_FILE.test(f.name) && !/\.(rs|spdx)$/i.test(f.name))
      .map((f) => join(f.parentPath, f.name));
    const texts = files.map((f) => readFileSync(f, 'utf8'));
    if (!texts.length && BY_HAND[p.name]) texts.push(byHand(BY_HAND[p.name]));
    return { name: p.name, version: p.version, license: p.license, source: `https://crates.io/crates/${p.name}/${p.version}`, texts };
  });
  const cli = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).devDependencies['@tauri-apps/cli'];
  const known = new Set([...entries.map((e) => `${e.name} ${e.version}`), `@tauri-apps/cli ${cli}`]);
  for (const { file, suit, ...other } of OTHERS) {
    if (!known.has(suit)) throw new Error(`${suit} a changé : revoir la version et la licence de ${other.name}.`);
    entries.push({ ...other, checked: true, texts: [byHand(file)] });
  }

  const out = join(cwd, 'gen', 'licences');
  mkdirSync(out, { recursive: true });
  // La marque d'ordre des octets fait lire les accents correctement au Bloc-notes.
  writeFileSync(join(out, 'LICENCES-BIBLIOTHEQUES.txt'), `\uFEFF${notices(entries)}`);
  copyFileSync(join(root, 'LICENSE'), join(out, 'LICENCE.txt'));
  const sysroot = execFileSync('rustc', ['--print', 'sysroot'], { encoding: 'utf8' }).trim();
  copyFileSync(join(sysroot, 'share', 'doc', 'rust', 'COPYRIGHT-library.html'), join(out, 'LICENCES-RUST.html'));
  console.log(`${entries.length} bibliothèques, notices dans src-tauri/gen/licences`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
