//! Position de l'overlay, gardée pour chaque écran dans le dossier de réglages de l'application.

use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

/// Coin de l'overlay, compté depuis celui de son écran, en pixels réels.
const DEFAULT: (i32, i32) = (40, 160);
/// Partie qui doit rester visible, pour pouvoir toujours rattraper la fenêtre.
const MARGIN: (i32, i32) = (200, 60);

#[derive(Clone, Debug, Default, Deserialize, PartialEq, Serialize)]
#[serde(default)]
pub struct Saved {
    screen: String,
    positions: BTreeMap<String, (i32, i32)>,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct Screen {
    pub name: String,
    pub x: i32,
    pub y: i32,
    pub width: i32,
    pub height: i32,
    pub primary: bool,
}

impl Screen {
    fn contains(&self, (x, y): (i32, i32)) -> bool {
        (self.x..self.x + self.width).contains(&x) && (self.y..self.y + self.height).contains(&y)
    }
}

/// Écran où se trouve ce point.
pub fn screen_at(screens: &[Screen], point: (i32, i32)) -> Option<&Screen> {
    screens.iter().find(|s| s.contains(point))
}

impl Saved {
    /// Retient une position. Hors de tout écran (fenêtre réduite), rien n'est retenu.
    pub fn remember(&mut self, screens: &[Screen], (x, y): (i32, i32)) -> bool {
        let Some(screen) = screen_at(screens, (x, y)) else {
            return false;
        };
        let relative = (x - screen.x, y - screen.y);
        let changed = self.screen != screen.name || self.positions.get(&screen.name) != Some(&relative);
        self.screen = screen.name.clone();
        self.positions.insert(screen.name.clone(), relative);
        changed
    }

    /// Où montrer l'overlay : le dernier écran utilisé, ou le principal s'il a disparu.
    pub fn place(&self, screens: &[Screen]) -> Option<(i32, i32)> {
        let screen = screens
            .iter()
            .find(|s| s.name == self.screen)
            .or_else(|| screens.iter().find(|s| s.primary))
            .or_else(|| screens.first())?;
        Some(self.place_on(screen))
    }

    /// Position gardée pour cet écran, ramenée dans ses limites s'il a changé de taille.
    pub fn place_on(&self, screen: &Screen) -> (i32, i32) {
        let (x, y) = self.positions.get(&screen.name).copied().unwrap_or(DEFAULT);
        (
            screen.x + x.clamp(0, (screen.width - MARGIN.0).max(0)),
            screen.y + y.clamp(0, (screen.height - MARGIN.1).max(0)),
        )
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn screen(name: &str, x: i32, width: i32, primary: bool) -> Screen {
        Screen {
            name: name.into(),
            x,
            y: 0,
            width,
            height: 1080,
            primary,
        }
    }

    #[test]
    fn keeps_one_position_per_screen() {
        let screens = [screen("A", 0, 1920, true), screen("B", 1920, 2560, false)];
        let mut saved = Saved::default();
        assert_eq!(saved.place(&screens), Some(DEFAULT));
        assert!(saved.remember(&screens, (100, 200)));
        assert!(saved.remember(&screens, (1920 + 300, 400)));
        assert!(!saved.remember(&screens, (1920 + 300, 400)), "rien de neuf");
        assert!(!saved.remember(&screens, (-32000, -32000)), "fenêtre réduite");
        assert_eq!(saved.place(&screens), Some((2220, 400)));
        assert_eq!(saved.place_on(&screens[0]), (100, 200));
    }

    #[test]
    fn comes_back_when_a_screen_disappears_or_shrinks() {
        let both = [screen("A", 0, 1920, true), screen("B", 1920, 2560, false)];
        let mut saved = Saved::default();
        saved.remember(&both, (100, 200));
        saved.remember(&both, (1920 + 2400, 1000));
        assert_eq!(
            saved.place(&both[..1]),
            Some((100, 200)),
            "écran principal, à sa propre position"
        );
        let smaller = [both[0].clone(), screen("B", 1920, 1280, false)];
        assert_eq!(saved.place(&smaller), Some((1920 + 1080, 1000)));
        assert_eq!(saved.place(&[]), None);
    }

    #[test]
    fn survives_a_damaged_file() {
        for text in ["", "{", "[]", "{\"screen\":3}"] {
            assert_eq!(
                serde_json::from_str::<Saved>(text).unwrap_or_default(),
                Saved::default()
            );
        }
        let mut saved = Saved::default();
        saved.remember(&[screen("A", 0, 1920, true)], (5, 6));
        assert_eq!(
            serde_json::from_str::<Saved>(&serde_json::to_string(&saved).unwrap()).unwrap(),
            saved
        );
    }
}
