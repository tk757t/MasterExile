#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

//! MasterExile affiche des informations par-dessus le jeu, rien d'autre :
//! aucune touche envoyée, aucun accès à la mémoire ou aux fichiers du jeu,
//! hormis la lecture facultative de son journal (voir `log.rs`).
//! Le presse-papiers est lu une fois par appui sur un raccourci (voir `clipboard.rs`).

mod clipboard;
mod log;
mod shortcuts;

use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::Arc;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde_json::json;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::{AppHandle, Emitter, LogicalSize, Manager, State, WebviewWindow};
use tauri_plugin_global_shortcut::ShortcutState;
use tauri_plugin_window_state::StateFlags;

const POLL: Duration = Duration::from_secs(1);

#[derive(Default)]
struct App {
    locked: AtomicBool,
    /// Change à chaque démarrage ou arrêt du suivi : l'ancien lecteur s'arrête alors.
    tracking: Arc<AtomicU64>,
}

fn window(app: &AppHandle) -> Option<WebviewWindow> {
    app.get_webview_window("main")
}

fn toggle_visible(app: &AppHandle) {
    if let Some(w) = window(app) {
        let _ = if w.is_visible().unwrap_or(false) { w.hide() } else { w.show() };
    }
}

fn apply_lock(app: &AppHandle, locked: bool) {
    app.state::<App>().locked.store(locked, Ordering::Relaxed);
    if let Some(w) = window(app) {
        let _ = w.set_ignore_cursor_events(locked);
        let _ = w.emit("locked", locked);
    }
}

fn toggle_lock(app: &AppHandle) {
    let locked = app.state::<App>().locked.load(Ordering::Relaxed);
    apply_lock(app, !locked);
}

#[tauri::command]
fn set_locked(app: AppHandle, locked: bool) {
    apply_lock(&app, locked);
}

#[tauri::command]
fn hide(app: AppHandle) {
    if let Some(w) = window(&app) {
        let _ = w.hide();
    }
}

/// Ajuste la fenêtre à son contenu, pour qu'aucune zone invisible ne bloque les clics du jeu.
#[tauri::command]
fn fit(window: WebviewWindow, width: f64, height: f64) {
    let size = LogicalSize::new(width.clamp(200.0, 900.0), height.clamp(40.0, 1400.0));
    let _ = window.set_size(size);
}

#[tauri::command]
fn start_tracking(app: AppHandle, state: State<App>, path: String) -> Result<(), &'static str> {
    let path = log::locate(&path)?;
    let mut tail = log::Tail::from_end(path).map_err(|_| "other")?;
    let tracking = state.tracking.clone();
    let run = tracking.fetch_add(1, Ordering::SeqCst) + 1;
    std::thread::spawn(move || {
        while tracking.load(Ordering::SeqCst) == run {
            // Une erreur passagère (journal remplacé au lancement du jeu) sera réessayée.
            if let Ok(Some(zone)) = tail.poll() {
                let _ = app.emit("zone", zone);
            }
            std::thread::sleep(POLL);
        }
    });
    Ok(())
}

#[tauri::command]
fn stop_tracking(state: State<App>) {
    state.tracking.fetch_add(1, Ordering::SeqCst);
}

fn on_shortcut(app: &AppHandle, action: &str) {
    match action {
        "toggle" => toggle_visible(app),
        "lock" => toggle_lock(app),
        "item" => {
            // Une seule lecture, ici, à la demande du joueur.
            let hidden = window(app).is_some_and(|w| !w.is_visible().unwrap_or(true));
            let payload = match clipboard::read_item() {
                Ok(text) => json!({ "text": text, "hidden": hidden }),
                Err(reason) => json!({ "error": reason }),
            };
            if let Some(w) = window(app) {
                let _ = w.show();
            }
            let _ = app.emit("item", payload);
        }
        "previous" => drop(app.emit("step", -1)),
        "next" => drop(app.emit("step", 1)),
        "check" => drop(app.emit("check", ())),
        _ => {}
    }
}

/// Garde l'exemple affiché, sur clic du joueur. Le fichier reste sur son ordinateur.
#[tauri::command]
fn save_example(app: AppHandle, text: String) -> Result<String, &'static str> {
    if text.len() > clipboard::MAX_CHARS * 4 || !clipboard::looks_like_item(&text) {
        return Err("not_item");
    }
    let folder = app.path().app_data_dir().map_err(|_| "other")?.join("exemples");
    std::fs::create_dir_all(&folder).map_err(|_| "other")?;
    let time = SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_millis());
    std::fs::write(folder.join(format!("objet-{time}.txt")), text).map_err(|_| "other")?;
    Ok(folder.display().to_string())
}

fn build_tray(app: &AppHandle) -> tauri::Result<()> {
    let show = MenuItem::with_id(app, "show", "Afficher / Masquer (Show / Hide)", true, None::<&str>)?;
    let lock = MenuItem::with_id(app, "lock", "Verrouiller / Déverrouiller (Lock / Unlock)", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quitter (Quit)", true, None::<&str>)?;
    let mut tray = TrayIconBuilder::new()
        .tooltip("MasterExile")
        .menu(&Menu::with_items(app, &[&show, &lock, &quit])?)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "show" => toggle_visible(app),
            "lock" => toggle_lock(app),
            "quit" => app.exit(0),
            _ => {}
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?;
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(w) = window(app) {
                let _ = w.show();
            }
        }))
        .plugin(tauri_plugin_window_state::Builder::new().with_state_flags(StateFlags::POSITION).build())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        if let Some(action) = shortcuts::action(app, shortcut) {
                            on_shortcut(app, action);
                        }
                    }
                })
                .build(),
        )
        .manage(App::default())
        .manage(shortcuts::Active::default())
        .invoke_handler(tauri::generate_handler![
            set_locked,
            hide,
            fit,
            start_tracking,
            stop_tracking,
            save_example,
            shortcuts::set_shortcuts
        ])
        .setup(|app| {
            build_tray(app.handle())?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("MasterExile n'a pas pu démarrer");
}
