//! Fenêtre de l'overlay sous Windows, sans jamais prendre le clavier au jeu.
//! Les fonctions équivalentes de Tauri activent la fenêtre : en pleine partie, le jeu perdrait la main.
//! Rien ici n'agit sur la fenêtre du jeu : seul le titre de la fenêtre active est lu, pour le comparer.

use tauri::WebviewWindow;

#[cfg(windows)]
mod sys {
    use super::*;
    use crate::autohide::Front;
    use windows_sys::Win32::Foundation::HWND;
    use windows_sys::Win32::UI::WindowsAndMessaging::*;

    const GAME_TITLE: &str = "Path of Exile 2";

    fn handle(window: &WebviewWindow) -> Option<HWND> {
        window.hwnd().ok().map(|h| h.0 as HWND)
    }

    pub fn show(window: &WebviewWindow) {
        if let Some(hwnd) = handle(window) {
            unsafe { ShowWindow(hwnd, SW_SHOWNOACTIVATE) };
        }
    }

    pub fn hide(window: &WebviewWindow) {
        if let Some(hwnd) = handle(window) {
            unsafe { ShowWindow(hwnd, SW_HIDE) };
        }
    }

    pub fn click_through(window: &WebviewWindow, on: bool) {
        let Some(hwnd) = handle(window) else { return };
        let flags = (WS_EX_TRANSPARENT | WS_EX_LAYERED) as isize;
        unsafe {
            let style = GetWindowLongPtrW(hwnd, GWL_EXSTYLE);
            SetWindowLongPtrW(hwnd, GWL_EXSTYLE, if on { style | flags } else { style & !flags });
            let same = SWP_NOMOVE | SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE | SWP_FRAMECHANGED;
            SetWindowPos(hwnd, std::ptr::null_mut(), 0, 0, 0, 0, same);
        }
    }

    /// `None` quand aucune fenêtre n'est active, le temps d'un changement.
    pub fn front() -> Option<Front> {
        unsafe {
            let hwnd = GetForegroundWindow();
            if hwnd.is_null() {
                return None;
            }
            let mut process = 0;
            GetWindowThreadProcessId(hwnd, &mut process);
            if process == std::process::id() {
                return Some(Front::Overlay);
            }
            // Un titre plus long que celui du jeu est coupé : il ne peut pas être égal.
            let mut title = [0u16; 32];
            let len = GetWindowTextW(hwnd, title.as_mut_ptr(), title.len() as i32).max(0) as usize;
            Some(if GAME_TITLE.encode_utf16().eq(title[..len].iter().copied()) {
                Front::Game
            } else {
                Front::Other
            })
        }
    }
}

/// Hors de Windows, seulement pour développer : les fonctions ordinaires de Tauri suffisent.
#[cfg(not(windows))]
mod sys {
    use super::*;
    use crate::autohide::Front;

    pub fn show(window: &WebviewWindow) {
        let _ = window.show();
    }
    pub fn hide(window: &WebviewWindow) {
        let _ = window.hide();
    }
    pub fn click_through(window: &WebviewWindow, on: bool) {
        let _ = window.set_ignore_cursor_events(on);
    }
    pub fn front() -> Option<Front> {
        None
    }
}

pub use sys::*;
