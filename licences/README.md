# Licences ajoutées à la main

Quelques bibliothèques n'incluent pas le texte de leur licence dans leur paquet. Ces fichiers le fournissent à `outils/licences.mjs`, qui prépare les notices jointes à l'installateur et à la version portable. Relevés le 31 décembre 2026.

| Fichier | Vient de |
| --- | --- |
| `alloc-stdlib.txt` | [dropbox/rust-alloc-no-stdlib](https://github.com/dropbox/rust-alloc-no-stdlib/blob/master/LICENSE) |
| `clipboard-win.txt` | [DoumanAsh/clipboard-win](https://github.com/DoumanAsh/clipboard-win/blob/master/LICENSE) |
| `selectors.txt` | Texte de la MPL 2.0, repris du paquet `cssparser` du même projet (Servo) |
| `webview2-rs.txt` | [wravery/webview2-rs](https://github.com/wravery/webview2-rs/blob/main/LICENSE), pour les trois paquets `webview2-com` |
| `webview2-loader.txt` | `LICENSE.txt` et `NOTICE.txt` du [SDK WebView2 1.0.3800.47](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.3800.47) de Microsoft. Le chargeur inclus dans le programme est le même fichier que dans ce SDK (somme SHA-256 comparée) |
| `nsis.txt` | [NSIS 3.11](https://nsis.sourceforge.io/License), qui fabrique l'installateur et dont le code y est inclus |
| `nsis-tauri-utils.txt` | [nsis_tauri_utils 0.6.1](https://github.com/tauri-apps/nsis-tauri-utils), extension de Tauri incluse dans l'installateur |
