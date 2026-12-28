//! Masque l'overlay quand le joueur quitte le jeu, et le remontre à son retour.

/// Ce qui est au premier plan. Le titre de la fenêtre active n'est jamais gardé, seulement comparé.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Front {
    Game,
    /// MasterExile lui-même : le joueur s'en sert.
    Overlay,
    Other,
}

/// Lancé avant le jeu, l'overlay reste visible : il ne se masque qu'après avoir vu le jeu devant.
#[derive(Default)]
pub struct AutoHide {
    seen_game: bool,
    hidden_by_us: bool,
}

impl AutoHide {
    /// `Some(true)` : montrer ; `Some(false)` : masquer. Ce que le joueur a masqué lui-même reste masqué.
    pub fn step(&mut self, front: Front, visible: bool) -> Option<bool> {
        // Visible hors du jeu : le joueur l'a remontré, notre masquage ne compte plus.
        if front != Front::Game && visible {
            self.hidden_by_us = false;
        }
        match front {
            Front::Game => {
                self.seen_game = true;
                (std::mem::take(&mut self.hidden_by_us) && !visible).then_some(true)
            }
            Front::Other if std::mem::take(&mut self.seen_game) && visible => {
                self.hidden_by_us = true;
                Some(false)
            }
            _ => None,
        }
    }

    /// Réglage désactivé : ne pas laisser l'overlay masqué par notre faute.
    pub fn stop(self, visible: bool) -> bool {
        self.hidden_by_us && !visible
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hides_with_the_game_and_comes_back() {
        let mut auto = AutoHide::default();
        assert_eq!(auto.step(Front::Other, true), None, "jeu pas encore vu");
        assert_eq!(auto.step(Front::Game, true), None);
        assert_eq!(
            auto.step(Front::Overlay, true),
            None,
            "le joueur utilise l'overlay"
        );
        assert_eq!(auto.step(Front::Other, true), Some(false));
        assert_eq!(auto.step(Front::Other, false), None);
        assert_eq!(auto.step(Front::Game, false), Some(true));
        assert_eq!(auto.step(Front::Game, true), None);
    }

    #[test]
    fn respects_what_the_player_did() {
        let mut auto = AutoHide::default();
        auto.step(Front::Game, true);
        assert_eq!(auto.step(Front::Other, false), None, "déjà masqué par le joueur");
        assert_eq!(auto.step(Front::Game, false), None, "reste masqué");

        auto.step(Front::Game, true);
        assert_eq!(auto.step(Front::Other, true), Some(false));
        assert_eq!(
            auto.step(Front::Other, true),
            None,
            "remontré par le joueur hors du jeu : on le laisse"
        );
        assert_eq!(auto.step(Front::Game, true), None);
    }

    #[test]
    fn hidden_again_by_the_player_stays_hidden() {
        let mut auto = AutoHide::default();
        auto.step(Front::Game, true);
        assert_eq!(auto.step(Front::Other, true), Some(false));
        assert_eq!(auto.step(Front::Other, true), None, "remontré par le joueur");
        assert_eq!(auto.step(Front::Other, false), None, "puis masqué par lui");
        assert_eq!(auto.step(Front::Game, false), None);
    }

    #[test]
    fn stopping_reveals_only_what_we_hid() {
        let mut auto = AutoHide::default();
        auto.step(Front::Game, true);
        auto.step(Front::Other, true);
        assert!(auto.stop(false));
        assert!(!AutoHide::default().stop(false));
    }
}
