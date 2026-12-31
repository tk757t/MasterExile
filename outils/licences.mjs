// Prépare les notices des bibliothèques incluses dans le programme Windows.
// Usage : node outils/licences.mjs   → src-tauri/gen/licences/
// S'arrête avec une erreur si une bibliothèque n'a aucun texte de licence.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const LICENCE_FILE = /^(licen[cs]e|copying|copyright|notice|unlicense)/i;

// Paquets publiés sans leur texte : voir licences/README.md.
const BY_HAND = {
  'alloc-stdlib': 'alloc-stdlib.txt',
  'clipboard-win': 'clipboard-win.txt',
  selectors: 'selectors.txt',
  'webview2-com': 'webview2-rs.txt',
  'webview2-com-macros': 'webview2-rs.txt',
  'webview2-com-sys': 'webview2-rs.txt',
};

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
    'chacune sous sa propre licence. Le code source de chacune, sans modification, est à',
    "l'adresse indiquée. La bibliothèque standard de Rust a son propre fichier,",
    'LICENCES-RUST.html.',
    '',
    'MasterExile is under the MIT license (LICENCE.txt). It includes the libraries below,',
    'each under its own license. The unmodified source code of each one is at the address',
    'shown. The Rust standard library has its own file, LICENCES-RUST.html.',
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
    const files = readdirSync(dir, { withFileTypes: true }).filter((f) => f.isFile() && LICENCE_FILE.test(f.name) && !f.name.endsWith('.spdx'));
    const texts = files.map((f) => readFileSync(join(dir, f.name), 'utf8'));
    if (!texts.length && BY_HAND[p.name]) texts.push(byHand(BY_HAND[p.name]));
    return { name: p.name, version: p.version, license: p.license, source: `https://crates.io/crates/${p.name}/${p.version}`, texts };
  });
  entries.push({
    name: 'Microsoft WebView2 Loader',
    version: '1.0.3650.58',
    license: 'BSD-3-Clause',
    source: 'https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.3650.58',
    texts: [byHand('webview2-loader.txt')],
  });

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
