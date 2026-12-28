//! Lecture du journal du jeu, seulement si l'utilisateur l'a activée.
//! Seul l'identifiant de zone sort de ce module : ni chat, ni nom de personnage.

use std::fs::File;
use std::io::{Read, Seek, SeekFrom};
use std::path::{Path, PathBuf};

const LOG_NAME: &str = "Client.txt";
/// Lu au plus par passage, pour rester léger même si le journal grossit d'un coup.
const MAX_READ: u64 = 256 * 1024;

/// Extrait l'identifiant de zone d'une ligne comme :
/// `2026/12/28 12:00:00 123 abc [DEBUG Client 42] Generating level 2 area "G1_2" with seed 1`
///
/// Le texte doit suivre immédiatement l'en-tête du jeu : un message de chat
/// qui imite cette ligne commence par le nom de son auteur et est donc ignoré.
pub fn zone_id(line: &str) -> Option<&str> {
    let (header, message) = line.split_once("] ")?;
    if !header.contains(" [") || !header.contains(" Client ") {
        return None;
    }
    let rest = message.strip_prefix("Generating level ")?;
    let (level, rest) = rest.split_once(" area \"")?;
    let (id, _) = rest.split_once('"')?;
    let valid = level.parse::<u32>().is_ok()
        && !id.is_empty()
        && id.len() <= 64
        && id.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_');
    valid.then_some(id)
}

/// Lit uniquement ce qui est ajouté au journal après l'ouverture.
pub struct Tail {
    path: PathBuf,
    offset: u64,
    partial: Vec<u8>,
}

impl Tail {
    pub fn from_end(path: PathBuf) -> std::io::Result<Self> {
        let offset = File::open(&path)?.metadata()?.len();
        Ok(Self { path, offset, partial: Vec::new() })
    }

    /// Dernière zone apparue depuis l'appel précédent.
    pub fn poll(&mut self) -> std::io::Result<Option<String>> {
        let len = std::fs::metadata(&self.path)?.len();
        if len == self.offset {
            return Ok(None);
        }
        if len < self.offset {
            // Le journal a été vidé ou remplacé.
            self.offset = 0;
            self.partial.clear();
        }
        if len - self.offset > MAX_READ {
            self.offset = len - MAX_READ;
            self.partial.clear();
        }
        let mut file = File::open(&self.path)?;
        file.seek(SeekFrom::Start(self.offset))?;
        let read = file.take(len - self.offset).read_to_end(&mut self.partial)?;
        self.offset += read as u64;

        let Some(end) = self.partial.iter().rposition(|b| *b == b'\n') else {
            // Une ligne sans fin ne doit pas remplir la mémoire.
            if self.partial.len() as u64 > MAX_READ {
                self.partial.clear();
            }
            return Ok(None);
        };
        let complete: Vec<u8> = self.partial.drain(..=end).collect();
        let text = String::from_utf8_lossy(&complete);
        let zone = text.lines().rev().find_map(zone_id).map(str::to_owned);
        Ok(zone)
    }
}

/// `\\serveur\partage` : l'ouvrir ferait contacter une autre machine par Windows.
fn is_network(path: &str) -> bool {
    let mut start = path.chars().map(|c| c == '\\' || c == '/');
    start.next() == Some(true) && start.next() == Some(true)
}

/// Vérifie l'emplacement donné, ou cherche aux emplacements habituels s'il est vide.
pub fn locate(path: &str) -> Result<PathBuf, &'static str> {
    let path = path.trim().trim_matches('"');
    if is_network(path) {
        return Err("network");
    }
    if !path.is_empty() {
        let path = Path::new(path);
        if !path.file_name().is_some_and(|n| n.eq_ignore_ascii_case(LOG_NAME)) {
            return Err("wrong_file");
        }
        return path.is_file().then(|| path.to_owned()).ok_or("not_found");
    }
    candidates().into_iter().find(|p| p.is_file()).ok_or("not_found")
}

fn candidates() -> Vec<PathBuf> {
    const FOLDERS: [&str; 5] = [
        r"Program Files (x86)\Steam\steamapps\common",
        r"Program Files\Steam\steamapps\common",
        r"SteamLibrary\steamapps\common",
        r"Steam\steamapps\common",
        r"Program Files (x86)\Grinding Gear Games",
    ];
    ('C'..='H')
        .flat_map(|drive| {
            FOLDERS.map(|f| PathBuf::from(format!(r"{drive}:\{f}\Path of Exile 2\logs\{LOG_NAME}")))
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    const HEAD: &str = "2026/12/28 12:00:00 123456 1a2b [DEBUG Client 42] ";

    #[test]
    fn reads_zone() {
        let line = format!("{HEAD}Generating level 12 area \"G1_13_1\" with seed 99");
        assert_eq!(zone_id(&line), Some("G1_13_1"));
    }

    #[test]
    fn ignores_chat_imitations() {
        for chat in ["#Bob: ", "@From Bob: ", "Bob: ", "#Bob: [DEBUG Client 42] "] {
            let line = format!("{HEAD}{chat}Generating level 1 area \"G1_2\" with seed 1");
            assert_eq!(zone_id(&line), None, "{chat}");
        }
        assert_eq!(zone_id("Generating level 1 area \"G1_2\" with seed 1"), None);
        assert_eq!(zone_id(&format!("{HEAD}Generating level 1 area \"<b>\" with")), None);
    }

    #[test]
    fn tails_only_new_complete_lines() {
        let dir = std::env::temp_dir().join(format!("masterexile-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join(LOG_NAME);
        let line = |id: &str| format!("{HEAD}Generating level 1 area \"{id}\" with seed 1\r\n");
        std::fs::write(&path, line("G1_1")).unwrap();

        let mut tail = Tail::from_end(path.clone()).unwrap();
        assert_eq!(tail.poll().unwrap(), None, "l'historique est ignoré");

        let mut file = std::fs::OpenOptions::new().append(true).open(&path).unwrap();
        let text = line("G1_2");
        file.write_all(text[..60].as_bytes()).unwrap();
        assert_eq!(tail.poll().unwrap(), None, "ligne incomplète");
        file.write_all(text[60..].as_bytes()).unwrap();
        assert_eq!(tail.poll().unwrap().as_deref(), Some("G1_2"));

        std::fs::write(&path, line("G1_4")).unwrap();
        // Même taille que G1_1 seul : plus court que ce qui a été lu, donc relu du début.
        assert_eq!(tail.poll().unwrap().as_deref(), Some("G1_4"));

        assert_eq!(locate(path.to_str().unwrap()).unwrap(), path);
        assert_eq!(locate(dir.join("passwords.txt").to_str().unwrap()), Err("wrong_file"));
        assert_eq!(locate(dir.join("x").join(LOG_NAME).to_str().unwrap()), Err("not_found"));
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn refuse_un_emplacement_reseau() {
        for path in [r"\\serveur\partage\Client.txt", "//serveur/partage/Client.txt", r"\\?\UNC\s\p\Client.txt", r"\/s\p\Client.txt"] {
            assert_eq!(locate(path), Err("network"), "{path}");
        }
        assert!(locate(r"C:\absent\Client.txt").is_err_and(|e| e != "network"));
    }
}
