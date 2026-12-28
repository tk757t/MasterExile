//! Ouvrir ou enregistrer un fichier, toujours choisi par le joueur dans la fenêtre de Windows.
//! La page ne donne jamais de chemin : elle nomme seulement le type de fichier.

use std::path::{Path, PathBuf};

use tauri::WebviewWindow;

/// Un build ou une sauvegarde fait quelques dizaines de kilo-octets.
const MAX_BYTES: u64 = 1024 * 1024;

fn extension(kind: &str) -> Option<&'static str> {
    match kind {
        "build" => Some("build"),
        "profile" | "backup" => Some("json"),
        "filter" => Some("filter"),
        _ => None,
    }
}

fn read(path: &Path) -> Result<String, &'static str> {
    use std::io::Read;
    // La limite porte sur ce qui est lu : la taille annoncée peut être fausse.
    let mut bytes = Vec::new();
    let file = std::fs::File::open(path).map_err(|_| "other")?;
    file.take(MAX_BYTES + 1)
        .read_to_end(&mut bytes)
        .map_err(|_| "other")?;
    if bytes.len() as u64 > MAX_BYTES {
        return Err("too_big");
    }
    let text = String::from_utf8(bytes).map_err(|_| "not_text")?;
    Ok(text.strip_prefix('\u{feff}').map(str::to_owned).unwrap_or(text))
}

/// Un nom simple proposé dans la fenêtre : ni dossier, ni caractère interdit par Windows.
fn safe_name(name: &str, extension: &str) -> String {
    let clean: String = name
        .chars()
        .map(|c| {
            if c.is_alphanumeric() || " -_".contains(c) {
                c
            } else {
                ' '
            }
        })
        .take(60)
        .collect();
    let clean = clean.split_whitespace().collect::<Vec<_>>().join(" ");
    format!(
        "{}.{extension}",
        if clean.is_empty() { "MasterExile" } else { &clean }
    )
}

/// Impose l'extension attendue, même si le joueur en a tapé une autre.
fn with_extension(path: PathBuf, extension: &str) -> PathBuf {
    if path
        .extension()
        .is_some_and(|e| e.eq_ignore_ascii_case(extension))
    {
        return path;
    }
    let mut name = path.into_os_string();
    name.push(".");
    name.push(extension);
    name.into()
}

/// Écrit à côté, puis remplace : un disque plein ne détruit pas le fichier précédent.
fn replace(path: &Path, text: &str) -> std::io::Result<()> {
    use std::io::Write;
    let time = std::time::UNIX_EPOCH.elapsed().map_or(0, |d| d.as_nanos());
    let mut name = path.as_os_str().to_owned();
    name.push(format!(".{time}.tmp"));
    let temporary = PathBuf::from(name);
    // `create_new` : un fichier déjà présent sous ce nom n'est jamais touché.
    let mut file = std::fs::File::create_new(&temporary)?;
    let written = file.write_all(text.as_bytes());
    drop(file);
    let done = written.and_then(|()| std::fs::rename(&temporary, path));
    if done.is_err() {
        let _ = std::fs::remove_file(&temporary);
    }
    done
}

#[cfg(windows)]
fn dialog(window: &WebviewWindow, extension: &str) -> rfd::FileDialog {
    rfd::FileDialog::new()
        .set_parent(window)
        .add_filter(extension, &[extension])
}

/// Texte du fichier choisi, ou `None` si le joueur annule.
#[cfg_attr(not(windows), allow(unused_variables))]
#[tauri::command(async)]
pub fn open_file(window: WebviewWindow, kind: String) -> Result<Option<String>, &'static str> {
    let extension = extension(&kind).ok_or("other")?;
    #[cfg(windows)]
    let chosen = dialog(&window, extension).pick_file();
    #[cfg(not(windows))]
    let chosen: Option<PathBuf> = None;
    chosen.map(|path| read(&path)).transpose()
}

/// `true` si le fichier est écrit, `false` si le joueur annule.
#[cfg_attr(not(windows), allow(unused_variables))]
#[tauri::command(async)]
pub fn save_file(
    window: WebviewWindow,
    kind: String,
    name: String,
    text: String,
) -> Result<bool, &'static str> {
    let extension = extension(&kind).filter(|e| *e != "build").ok_or("other")?;
    if text.len() as u64 > MAX_BYTES {
        return Err("other");
    }
    let name = safe_name(&name, extension);
    #[cfg(windows)]
    let chosen = dialog(&window, extension).set_file_name(&name).save_file();
    #[cfg(not(windows))]
    let chosen: Option<PathBuf> = None;
    let Some(path) = chosen else { return Ok(false) };
    let wanted = with_extension(path.clone(), extension);
    // Windows a demandé confirmation pour `path` seulement : ne pas écraser un autre fichier en silence.
    if wanted != path && wanted.exists() {
        return Err("exists");
    }
    replace(&wanted, &text).map(|()| true).map_err(|_| "other")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_stay_simple() {
        assert_eq!(safe_name("Mon profil", "json"), "Mon profil.json");
        assert_eq!(safe_name("..\\..\\C:/evil?.exe", "json"), "C evil exe.json");
        assert_eq!(safe_name("  ", "filter"), "MasterExile.filter");
        assert_eq!(with_extension("a.b".into(), "json"), PathBuf::from("a.b.json"));
        assert_eq!(with_extension("a.JSON".into(), "json"), PathBuf::from("a.JSON"));
        assert_eq!(extension("exe"), None);
    }

    #[test]
    fn replaces_a_file_without_leftovers() {
        let dir = std::env::temp_dir().join(format!("masterexile-save-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("x.json");
        replace(&path, "un").unwrap();
        replace(&path, "deux").unwrap();
        assert_eq!(std::fs::read_to_string(&path).unwrap(), "deux");
        assert_eq!(std::fs::read_dir(&dir).unwrap().count(), 1);
        assert!(replace(&dir.join("absent").join("x.json"), "a").is_err());
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn reads_only_small_text() {
        let dir = std::env::temp_dir().join(format!("masterexile-files-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("x.build");
        std::fs::write(&path, "\u{feff}{\"name\":\"é\"}").unwrap();
        assert_eq!(read(&path).as_deref(), Ok("{\"name\":\"é\"}"));
        std::fs::write(&path, [0xff, 0xfe, 0x00]).unwrap();
        assert_eq!(read(&path), Err("not_text"));
        std::fs::write(&path, vec![b'a'; MAX_BYTES as usize + 1]).unwrap();
        assert_eq!(read(&path), Err("too_big"));
        assert_eq!(read(&dir.join("absent")), Err("other"));
        std::fs::remove_dir_all(dir).unwrap();
    }
}
