[Français](README.md) · **English**

# MasterExile

![The campaign guide, an item explained and compared, the resistance review](docs/en/home.png)

New to Path of Exile 2 and always leaving the game to look things up? MasterExile puts the explanation on top of the game, in plain words, with the reason behind every tip. It is free, and all its code is public.

> **Development version, not yet tried in the game.** There is no published release. The exact text of an item copied from the French client still has to be checked. [Help us test](#installation)

## What it does

**Understand an item.** Hover over it, press Ctrl+C, then Ctrl+Shift+D. Every known line is explained, the item is compared with the one you wear, and a single next step is suggested. When in doubt, it answers "I cannot judge".

**Move through the campaign.** The objectives of all six acts, area by area, with the 30 permanent bonuses. It reminds you of the ones you missed.

**Avoid beginner traps.** The resistance review tells you which one to fix first. More than 120 short cards explain stats, orbs, gems and mechanics.

**Follow a build.** It reads a `.build` file to judge items by your needs, and creates a simple loot filter that hides nothing.

You choose the language (French or English), theme, text size, opacity, position and shortcuts.

## Why you can trust it

| MasterExile never | Check for yourself |
| --- | --- |
| Sends a key or click to the game, reads its memory or changes its files | [`main.rs`](src-tauri/src/main.rs), [`native.rs`](src-tauri/src/native.rs) |
| Watches your clipboard: one read per key press, no more | [`clipboard.rs`](src-tauri/src/clipboard.rs) |
| Keeps your messages or your character's name | [`log.rs`](src-tauri/src/log.rs) |
| Asks for an account, a password or a session cookie | No screen asks for one |
| Sends your data: it opens no connection while you use it | [Network connections](#network-connections) |

**This repository is the only official place**: `github.com/tk757t/MasterExile`. A file found anywhere else is not ours.

## Installation

You need Windows 10 or 11, and the game in windowed or borderless windowed mode.

The first release will appear on the [releases page](https://github.com/tk757t/MasterExile/releases). Until then, you can try the test version with a GitHub account:

1. Open the latest successful run of the [checks](https://github.com/tk757t/MasterExile/actions/workflows/ci.yml?query=branch%3Adev) and download "installateur-de-test".
2. In PowerShell, type `Get-FileHash` followed by the file name, then compare the result with `SHA256SUMS.txt`. If they differ, do not open the file.
3. Run the installer, or the [portable version](docs/en/PORTABLE.md). No administrator rights are requested.

These files **are not signed**: Windows may show a warning. See the [code signing policy](docs/POLITIQUE-DE-SIGNATURE.md).

Then follow the [in-game test list](docs/en/IN-GAME-TEST.md) and [tell us what goes wrong](https://github.com/tk757t/MasterExile/issues). Do not include account names or screenshots of your chat.

**To uninstall:** Windows Settings, Apps, MasterExile. Your settings may remain in `%APPDATA%` and `%LOCALAPPDATA%`, in the `io.github.tk757t.masterexile` folder. Delete them to erase everything.

## Shortcuts

| Shortcut | Action |
| --- | --- |
| Ctrl+Shift+D | Read the copied item; press again to return to the guide |
| Ctrl+Shift+F | Tick the next objective |
| Ctrl+Shift+G | Show or hide |
| Ctrl+Shift+L | Lock or unlock |
| Ctrl+Shift+← / → | Previous or next stage |

All of them can be changed in the settings. When locked, the overlay lets clicks through to the game. The icon near the clock also lets you show, unlock and quit.

## Privacy

No telemetry, no account, no ads. Your settings, progress and items stay on your computer.

- **Clipboard.** One read per press of the shortcut, never continuously. Text that does not look like a copied item is forgotten at once. Text that looks like one but is not understood is not displayed, and stays in memory only while that screen is open, so that you can save it.
- **"Save this example".** Writes the item text to a file on your computer, only when you click.
- **Active window title.** To hide outside the game, MasterExile checks twice a second whether the active window is called "Path of Exile 2". The title is compared, then forgotten. It also checks whether that window is its own. On by default, can be turned off.
- **Zone tracking, off by default.** If you turn it on, MasterExile reads new lines of the game's log (`Client.txt`) and keeps only the area ID.
- **Files.** A build, profile, filter or backup is opened or saved only when you ask, where you choose. A backup contains your settings, progress, profiles, build, worn items, level and resistances, but not the location of `Client.txt`. The code is in [`files.rs`](src-tauri/src/files.rs).
- **Overlay position.** Kept for each screen in a settings file.

### Network connections

| When | Destination | Reason |
| --- | --- | --- |
| While in use | No connection made by MasterExile's code | |
| At installation, only if WebView2 is missing | Microsoft | Windows display component, already present on most PCs |

WebView2 is a Microsoft component with its own privacy rules.

## Contributing

The guide was written for version 1.0.1 of the game, from [public sources](docs/SOURCES.md). Uncertain points are marked "To confirm in game". See [how to correct data](docs/METTRE-A-JOUR.md) and the [project rules](AGENTS.md), both in French. Part of the code is written with an AI assistant (Claude).

To build, you need [Rust](https://rustup.rs), Node.js and the [Tauri prerequisites](https://tauri.app/start/prerequisites/):

```sh
npm ci
npm test
npx tauri build
```

The code is under the [MIT](LICENSE) licence: reuse it anywhere, keeping the "MasterExile" credit. The licences of the libraries it uses are in [LICENCES-TIERCES.txt](LICENCES-TIERCES.txt), also shipped with the installer and the portable version.

This product isn't affiliated with or endorsed by Grinding Gear Games in any way.
