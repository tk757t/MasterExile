//! Lecture du presse-papiers : une fois par appui sur le raccourci, jamais en continu.
//! Un texte qui ne ressemble pas à un objet du jeu ne sort pas de ce module.

/// Un objet copié fait quelques centaines de caractères.
pub const MAX_CHARS: usize = 32_768;
const SEPARATOR: &str = "--------";

/// Première ligne « libellé: valeur » et au moins une ligne de séparation, comme les copies du jeu.
/// Volontairement large : un format inattendu doit pouvoir être montré comme « non reconnu ».
pub fn looks_like_item(text: &str) -> bool {
    let mut lines = text.lines().map(str::trim).filter(|l| !l.is_empty());
    let header = lines.next().and_then(|l| l.split_once(':'));
    header.is_some_and(|(label, value)| {
        !value.trim().is_empty()
            && !value.starts_with("//")
            && (1..=40).contains(&label.trim().chars().count())
            && label
                .chars()
                .all(|c| c.is_alphabetic() || c.is_whitespace() || c == '\'' || c == '’')
    }) && lines.any(|l| l == SEPARATOR)
}

fn check(text: String) -> Result<String, &'static str> {
    if text.trim().is_empty() {
        Err("empty")
    } else if !looks_like_item(&text) {
        Err("not_item")
    } else if text.chars().count() > MAX_CHARS {
        Err("too_big")
    } else {
        Ok(text)
    }
}

/// Texte de l'objet copié par le joueur, ou un motif : `empty`, `not_item`, `too_big`, `busy`.
#[cfg(windows)]
pub fn read_item() -> Result<String, &'static str> {
    use clipboard_win::{formats, raw, Clipboard, Getter};
    let _open = Clipboard::new_attempts(10).map_err(|_| "busy")?;
    if !raw::is_format_avail(formats::CF_UNICODETEXT) {
        return Err("empty");
    }
    // Taille connue avant la copie : un contenu énorme n'est pas chargé.
    if raw::size(formats::CF_UNICODETEXT).is_some_and(|n| n.get() > MAX_CHARS * 2 + 2) {
        return Err("too_big");
    }
    let mut text = String::new();
    formats::Unicode.read_clipboard(&mut text).map_err(|_| "busy")?;
    check(text)
}

#[cfg(not(windows))]
pub fn read_item() -> Result<String, &'static str> {
    check(String::new())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_item_copies() {
        for text in [
            "Item Class: Rings\r\nRarity: Rare\r\nGrim Loop\r\n--------\r\nItem Level: 14",
            "Classe d'objet: Bagues\nRareté: Rare\n--------\nNiveau de l'objet: 14",
            "\r\nClasse d’objet : Bagues\r\n--------\r\n",
        ] {
            assert!(looks_like_item(text), "{text}");
        }
    }

    #[test]
    fn keeps_private_text_out() {
        for text in [
            "",
            "motdepasse123",
            "Bonjour : ça va ?\nÀ ce soir",
            "https://exemple.fr/a\n--------\n",
            "--------\nA: b",
        ] {
            assert!(!looks_like_item(text), "{text}");
        }
        assert_eq!(check("  \n".into()), Err("empty"));
        assert_eq!(check("secret".into()), Err("not_item"));
        assert_eq!(
            check(format!("A: b\n--------\n{}", "x".repeat(MAX_CHARS))),
            Err("too_big")
        );
    }

    /// Vrai presse-papiers : seulement sous Windows, donc dans l'intégration continue.
    #[test]
    #[cfg(windows)]
    fn reads_the_windows_clipboard() {
        let item = "Classe d'objet: Bagues\r\nRareté: Rare\r\n--------\r\nNiveau de l'objet: 14";
        clipboard_win::set_clipboard_string(item).unwrap();
        assert_eq!(read_item().as_deref(), Ok(item));
        clipboard_win::set_clipboard_string("un secret").unwrap();
        assert_eq!(read_item(), Err("not_item"));
        clipboard_win::set_clipboard_string(&"x".repeat(MAX_CHARS * 3)).unwrap();
        assert_eq!(read_item(), Err("too_big"));
    }
}
