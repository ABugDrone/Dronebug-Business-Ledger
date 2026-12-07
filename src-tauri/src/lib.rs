use std::fs::{self, File};
use std::io::Write;
use std::path::PathBuf;
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::Manager;

static WRITE_LOCK: Mutex<()> = Mutex::new(());

fn get_sqlite_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("dronebug_ledger.sqlite"))
}

#[tauri::command]
fn read_sqlite_file(app: tauri::AppHandle) -> Result<Option<Vec<u8>>, String> {
    let path = get_sqlite_path(&app)?;
    if !path.exists() {
        return Ok(None);
    }
    let bytes = fs::read(&path).map_err(|e| e.to_string())?;
    Ok(Some(bytes))
}

/// Atomically replaces the on-disk SQLite file.
/// A same-directory temporary file is fully written and flushed before rename,
/// so a crash can never leave a partially written database at the final path.
#[tauri::command]
fn write_sqlite_file(app: tauri::AppHandle, data: Vec<u8>) -> Result<(), String> {
    let _guard = WRITE_LOCK.lock().map_err(|_| "SQLite write lock poisoned".to_string())?;
    let path = get_sqlite_path(&app)?;
    let dir = path
        .parent()
        .ok_or_else(|| "SQLite directory could not be resolved".to_string())?;

    let nonce = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|e| e.to_string())?
        .as_nanos();
    let tmp_path = dir.join(format!(
        "dronebug_ledger.{}.{}.tmp",
        std::process::id(),
        nonce
    ));

    let write_result = (|| -> Result<(), String> {
        let mut file = File::create(&tmp_path).map_err(|e| e.to_string())?;
        file.write_all(&data).map_err(|e| e.to_string())?;
        file.sync_all().map_err(|e| e.to_string())?;
        drop(file);
        // std::fs::rename uses MoveFileEx(MOVEFILE_REPLACE_EXISTING) on Windows.
        fs::rename(&tmp_path, &path).map_err(|e| e.to_string())?;
        Ok(())
    })();

    if write_result.is_err() {
        let _ = fs::remove_file(&tmp_path);
    }
    write_result
}

/// Writes an exported report into the user's Documents folder. WebView2 blocks
/// blob downloads, so reports are written by the desktop app itself.
#[tauri::command]
fn save_export_file(
    app: tauri::AppHandle,
    file_name: String,
    data: Vec<u8>,
) -> Result<String, String> {
    let clean: String = file_name
        .rsplit(['/', '\\'])
        .next()
        .unwrap_or(&file_name)
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || " .-_()".contains(c) {
                c
            } else {
                '_'
            }
        })
        .collect();
    let safe_name = if clean.trim().is_empty() {
        "report.pdf".to_string()
    } else {
        clean.trim().to_string()
    };

    let base = app
        .path()
        .document_dir()
        .map_err(|e| e.to_string())?;
    let dir = base.join("Golden Kobo Plus Ledger");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let path = dir.join(&safe_name);

    let tmp_path = dir.join(format!(
        ".{}.{}.tmp",
        std::process::id(),
        SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map_err(|e| e.to_string())?
            .as_nanos()
    ));
    let result = (|| -> Result<(), String> {
        let mut file = File::create(&tmp_path).map_err(|e| e.to_string())?;
        file.write_all(&data).map_err(|e| e.to_string())?;
        file.sync_all().map_err(|e| e.to_string())?;
        drop(file);
        fs::rename(&tmp_path, &path).map_err(|e| e.to_string())?;
        Ok(())
    })();
    if result.is_err() {
        let _ = fs::remove_file(&tmp_path);
    }
    result?;
    Ok(path.to_string_lossy().to_string())
}

/// Sends https links (developer WhatsApp / Gmail compose links) to the user's
/// default browser instead of replacing the app WebView page.
fn external_links_plugin<R: tauri::Runtime>() -> tauri::plugin::TauriPlugin<R> {
    tauri::plugin::Builder::new("dronebug-external-links")
        .on_navigation(|_webview, url| {
            if url.scheme() == "https" {
                let _ = tauri_plugin_opener::open_url(url.to_string(), None::<&str>);
                false
            } else {
                true
            }
        })
        .build()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(external_links_plugin())
        .invoke_handler(tauri::generate_handler![
            read_sqlite_file,
            write_sqlite_file,
            save_export_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running Golden Kobo Plus Ledger");
}
