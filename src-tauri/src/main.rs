#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

//! MasterExile affiche des informations par-dessus le jeu, rien d'autre :
//! aucune touche envoyée, aucun accès à la mémoire du jeu, aucune modification de ses fichiers.
//! Il lit son journal si le joueur l'active (voir `log.rs`), et ouvre ou enregistre un build ou un filtre
//! seulement là où le joueur le choisit (voir `files.rs`).
//! Le presse-papiers est lu une fois par appui sur un raccourci (voir `clipboard.rs`).

mod autohide;
mod clipboard;
mod files;
mod log;
mod native;
mod position;
mod shortcuts;

use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde_json::json;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::{AppHandle, Emitter, LogicalSize, Manager, PhysicalPosition, State, WebviewWindow, WindowEvent};
use tauri_plugin_global_shortcut::ShortcutState;

const POLL: Duration = Duration::from_secs(1);
const FRONT_POLL: Duration = Duration::from_millis(500);
/// Attente avant d'écrire la position : un déplacement en produit des centaines.
const SAVE_DELAY: Duration = Duration::from_secs(1);

#[derive(Default)]
struct App {
    locked: AtomicBool,
    /// Change à chaque démarrage ou arrêt du suivi : l'ancien lecteur s'arrête alors.
    tracking: Arc<AtomicU64>,
    /// Même principe, pour le masquage hors du jeu.
    hiding: Arc<AtomicU64>,
    position: Mutex<position::Saved>,
    saving: AtomicBool,
    moves: AtomicU64,
}

fn window(app: &AppHandle) -> Option<WebviewWindow> {
    app.get_webview_window("main")
}

fn toggle_visible(app: &AppHandle) {
    if let Some(w) = window(app) {
        if w.is_visible().unwrap_or(false) {
            native::hide(&w);
        } else {
            reveal(app, &w);
        }
    }
}

fn screens(window: &WebviewWindow) -> Vec<position::Screen> {
    let primary = window.primary_monitor().ok().flatten();
    let all = window.available_monitors().unwrap_or_default();
    all.iter()
        .enumerate()
        .map(|(i, m)| position::Screen {
            name: m.name().cloned().unwrap_or_else(|| format!("{}", i + 1)),
            x: m.position().x,
            y: m.position().y,
            width: m.size().width as i32,
            height: m.size().height as i32,
            primary: primary.as_ref().is_some_and(|p| p.position() == m.position()),
        })
        .collect()
}

/// Montre l'overlay sans prendre le clavier. S'il n'est plus sur aucun écran, il revient.
fn reveal(app: &AppHandle, w: &WebviewWindow) {
    let screens = screens(w);
    let here = w.outer_position().map(|p| (p.x, p.y)).unwrap_or_default();
    if position::screen_at(&screens, here).is_none() {
        restore_position(app, w, &screens);
    }
    native::show(w);
}

fn restore_position(app: &AppHandle, w: &WebviewWindow, screens: &[position::Screen]) {
    let place = app.state::<App>().position.lock().unwrap().place(screens);
    if let Some((x, y)) = place {
        let _ = w.set_position(PhysicalPosition::new(x, y));
    }
}

fn position_file(app: &AppHandle) -> Option<PathBuf> {
    Some(app.path().app_config_dir().ok()?.join("position.json"))
}

/// Un déplacement produit des centaines d'événements : seule la position d'arrivée est retenue.
/// Sinon, traverser un écran écraserait la position gardée pour lui.
fn on_moved(app: &AppHandle) {
    let state = app.state::<App>();
    state.moves.fetch_add(1, Ordering::SeqCst);
    if state.saving.swap(true, Ordering::SeqCst) {
        return;
    }
    let app = app.clone();
    std::thread::spawn(move || {
        let state = app.state::<App>();
        let mut seen = u64::MAX;
        while seen != state.moves.load(Ordering::SeqCst) {
            seen = state.moves.load(Ordering::SeqCst);
            std::thread::sleep(SAVE_DELAY);
        }
        state.saving.store(false, Ordering::SeqCst);
        let Some(w) = window(&app) else { return };
        let Ok(place) = w.outer_position() else { return };
        let screens = screens(&w);
        let mut position = state.position.lock().unwrap();
        if !position.remember(&screens, (place.x, place.y)) {
            return;
        }
        if let (Some(file), Ok(text)) = (position_file(&app), serde_json::to_string(&*position)) {
            let _ = file.parent().map(std::fs::create_dir_all);
            let _ = std::fs::write(file, text);
        }
    });
}

/// Écrans disponibles, pour en choisir un dans les réglages.
#[tauri::command]
fn list_screens(window: WebviewWindow) -> Vec<position::Screen> {
    screens(&window)
}

#[tauri::command]
fn move_to_screen(window: WebviewWindow, state: State<App>, name: String) {
    if let Some(screen) = screens(&window).iter().find(|s| s.name == name) {
        let (x, y) = state.position.lock().unwrap().place_on(screen);
        let _ = window.set_position(PhysicalPosition::new(x, y));
    }
}

/// Masque l'overlay hors du jeu. Tout s'arrête quand le réglage est désactivé.
#[tauri::command]
fn set_auto_hide(app: AppHandle, state: State<App>, on: bool) {
    let hiding = state.hiding.clone();
    let run = hiding.fetch_add(1, Ordering::SeqCst) + 1;
    if !on {
        return;
    }
    std::thread::spawn(move || {
        let Some(w) = window(&app) else { return };
        let visible = || w.is_visible().unwrap_or(true);
        let set = |show: bool| {
            let (app, w) = (app.clone(), w.clone());
            let _ = app.clone().run_on_main_thread(move || {
                if show {
                    reveal(&app, &w);
                } else {
                    native::hide(&w);
                }
            });
        };
        let mut auto = autohide::AutoHide::default();
        while hiding.load(Ordering::SeqCst) == run {
            if let Some(show) = native::front().and_then(|front| auto.step(front, visible())) {
                set(show);
            }
            std::thread::sleep(FRONT_POLL);
        }
        if auto.stop(visible()) {
            set(true);
        }
    });
}

fn apply_lock(app: &AppHandle, locked: bool) {
    app.state::<App>().locked.store(locked, Ordering::Relaxed);
    if let Some(w) = window(app) {
        native::click_through(&w, locked);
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
        native::hide(&w);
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
            if let Some(w) = window(app).filter(|_| hidden) {
                reveal(app, &w);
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
    let time = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |d| d.as_millis());
    std::fs::write(folder.join(format!("objet-{time}.txt")), text).map_err(|_| "other")?;
    Ok(folder.display().to_string())
}

fn build_tray(app: &AppHandle) -> tauri::Result<()> {
    let show = MenuItem::with_id(
        app,
        "show",
        "Afficher / Masquer (Show / Hide)",
        true,
        None::<&str>,
    )?;
    let lock = MenuItem::with_id(
        app,
        "lock",
        "Verrouiller / Déverrouiller (Lock / Unlock)",
        true,
        None::<&str>,
    )?;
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
                reveal(app, &w);
            }
        }))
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
            list_screens,
            move_to_screen,
            set_auto_hide,
            files::open_file,
            files::save_file,
            shortcuts::set_shortcuts
        ])
        .setup(|app| {
            build_tray(app.handle())?;
            let handle = app.handle();
            let saved = position_file(handle).and_then(|f| std::fs::read_to_string(f).ok());
            let saved = saved
                .and_then(|text| serde_json::from_str(&text).ok())
                .unwrap_or_default();
            *app.state::<App>().position.lock().unwrap() = saved;
            if let Some(w) = window(handle) {
                restore_position(handle, &w, &screens(&w));
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::Moved(_) = event {
                on_moved(window.app_handle());
            }
        })
        .run(tauri::generate_context!())
        .expect("MasterExile n'a pas pu démarrer");
}
