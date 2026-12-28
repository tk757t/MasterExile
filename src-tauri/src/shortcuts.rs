//! Raccourcis clavier : ils ne commandent que l'overlay. Aucune touche n'est envoyée au jeu.

use std::collections::HashMap;
use std::str::FromStr;
use std::sync::Mutex;

use tauri::{AppHandle, Manager, State};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut};

/// Actions possibles, dans l'ordre d'enregistrement.
const ACTIONS: [&str; 6] = ["toggle", "lock", "previous", "next", "check", "item"];

#[derive(Default)]
pub struct Active(Mutex<Vec<(Shortcut, &'static str)>>);

impl Active {
    fn action(&self, shortcut: &Shortcut) -> Option<&'static str> {
        self.0
            .lock()
            .unwrap()
            .iter()
            .find(|(s, _)| s == shortcut)
            .map(|(_, a)| *a)
    }
}

pub fn action(app: &AppHandle, shortcut: &Shortcut) -> Option<&'static str> {
    app.state::<Active>().action(shortcut)
}

/// Raccourcis courants (copier, coller, fermer…) : pris ici, ils ne marcheraient plus nulle part.
fn reserved(s: &Shortcut) -> bool {
    use tauri_plugin_global_shortcut::{Code::*, Modifiers};
    (s.mods == Modifiers::CONTROL && matches!(s.key, KeyA | KeyC | KeyV | KeyX | KeyZ | KeyS))
        || (s.mods == Modifiers::ALT && matches!(s.key, F4 | Space))
}

/// Lit les choix du joueur. Un raccourci sans Ctrl ou Alt gênerait la frappe : refusé.
fn parse(
    keys: &HashMap<String, String>,
) -> (Vec<(Shortcut, &'static str)>, HashMap<&'static str, &'static str>) {
    use tauri_plugin_global_shortcut::Modifiers;
    let (mut wanted, mut errors) = (Vec::<(Shortcut, &'static str)>::new(), HashMap::new());
    for action in ACTIONS {
        let Some(text) = keys.get(action).filter(|t| !t.is_empty()) else {
            continue;
        };
        match Shortcut::from_str(text) {
            Ok(s) if s.mods.intersects(Modifiers::CONTROL | Modifiers::ALT) && !reserved(&s) => {
                if wanted.iter().any(|(other, _)| *other == s) {
                    errors.insert(action, "duplicate");
                } else {
                    wanted.push((s, action));
                }
            }
            _ => {
                errors.insert(action, "invalid");
            }
        }
    }
    (wanted, errors)
}

/// Remplace tous les raccourcis. Renvoie ceux qui n'ont pas pu être activés, avec la raison :
/// `invalid`, `duplicate` ou `taken` (déjà pris par un autre logiciel). Les autres fonctionnent.
#[tauri::command]
pub fn set_shortcuts(
    app: AppHandle,
    active: State<Active>,
    keys: HashMap<String, String>,
) -> HashMap<&'static str, &'static str> {
    let _ = app.global_shortcut().unregister_all();
    let (wanted, mut errors) = parse(&keys);
    let mut working = Vec::new();
    for (shortcut, action) in wanted {
        match app.global_shortcut().register(shortcut) {
            Ok(()) => working.push((shortcut, action)),
            Err(_) => {
                errors.insert(action, "taken");
            }
        }
    }
    *active.0.lock().unwrap() = working;
    errors
}

#[cfg(test)]
mod tests {
    use super::*;

    fn keys(list: &[(&str, &str)]) -> HashMap<String, String> {
        list.iter().map(|(a, k)| (a.to_string(), k.to_string())).collect()
    }

    #[test]
    fn default_shortcuts_are_valid() {
        let (wanted, errors) = parse(&keys(&[
            ("toggle", "Control+Shift+KeyG"),
            ("lock", "Control+Shift+KeyL"),
            ("previous", "Control+Shift+ArrowLeft"),
            ("next", "Control+Shift+ArrowRight"),
            ("check", "Control+Shift+KeyF"),
            ("item", "Control+Shift+KeyD"),
        ]));
        assert_eq!((wanted.len(), errors.len()), (6, 0));
    }

    #[test]
    fn bad_shortcuts_are_refused_without_blocking_the_others() {
        let (wanted, errors) = parse(&keys(&[
            ("toggle", "KeyG"),
            ("lock", "Control+Shift+KeyL"),
            ("next", "Shift+Control+KeyL"),
            ("check", "n'importe quoi"),
            ("item", ""),
            ("format_disk", "Control+KeyF"),
        ]));
        assert_eq!(wanted.iter().map(|w| w.1).collect::<Vec<_>>(), ["lock"]);
        assert_eq!(
            errors,
            HashMap::from([("toggle", "invalid"), ("next", "duplicate"), ("check", "invalid")])
        );
    }

    #[test]
    fn refuse_les_raccourcis_courants() {
        let keys = |text: &str| HashMap::from([("item".to_owned(), text.to_owned())]);
        for text in ["Control+KeyC", "Control+KeyV", "Alt+F4"] {
            assert_eq!(parse(&keys(text)).1.get("item"), Some(&"invalid"), "{text}");
        }
        assert!(parse(&keys("Control+Shift+KeyC")).1.is_empty());
    }
}
