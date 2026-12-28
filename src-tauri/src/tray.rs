//! Icône près de l'horloge et son menu, dans la langue choisie par le joueur.

use tauri::menu::{Menu, MenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::{AppHandle, Manager, Wry};

/// Afficher, verrouiller, quitter.
pub struct Items([MenuItem<Wry>; 3]);

/// Textes du menu. Une langue inconnue donne l'anglais, comme dans l'interface.
fn labels(lang: &str) -> [&'static str; 3] {
    match lang {
        "fr" => ["Afficher ou masquer", "Verrouiller ou déverrouiller", "Quitter"],
        _ => ["Show or hide", "Lock or unlock", "Quit"],
    }
}

pub fn build(app: &AppHandle) -> tauri::Result<(TrayIconBuilder<Wry>, Items)> {
    // En français jusqu'à ce que l'interface donne la langue choisie, à son ouverture.
    let [show, lock, quit] = labels("fr");
    let item = |id, text| MenuItem::with_id(app, id, text, true, None::<&str>);
    let items = [item("show", show)?, item("lock", lock)?, item("quit", quit)?];
    let menu = Menu::with_items(app, &[&items[0], &items[1], &items[2]])?;
    let mut tray = TrayIconBuilder::new().tooltip("MasterExile").menu(&menu);
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    Ok((tray, Items(items)))
}

#[tauri::command]
pub fn set_language(app: AppHandle, lang: String) {
    let Some(items) = app.try_state::<Items>() else { return };
    for (item, text) in items.0.iter().zip(labels(&lang)) {
        let _ = item.set_text(text);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn un_menu_par_langue() {
        assert_eq!(labels("fr")[2], "Quitter");
        assert_eq!(labels("en")[2], "Quit");
        assert_eq!(labels("??"), labels("en"));
        assert!(labels("fr").iter().zip(labels("en")).all(|(a, b)| *a != b));
    }
}
