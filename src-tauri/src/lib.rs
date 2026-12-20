mod fixtures;
use std::io::Write;
use tauri::{Emitter, Manager};
use std::sync::atomic::{AtomicU8, Ordering};

const MAIN_READY: u8 = 1;
const INTRO_DONE: u8 = 2;
const SHOWN: u8 = 4;

#[derive(Default)]
struct Startup(AtomicU8);

fn advance_startup(app: &tauri::AppHandle, flag: u8) {
    let state = app.state::<Startup>();
    let ready = MAIN_READY | INTRO_DONE;
    let flags = state.0.fetch_or(flag, Ordering::SeqCst) | flag;
    if flags != ready || state.0.compare_exchange(ready, ready | SHOWN, Ordering::SeqCst, Ordering::SeqCst).is_err() {
        return;
    }
    if let Some(main) = app.get_webview_window("main") {
        let _ = main.show();
        let _ = main.set_focus();
    }
    if let Some(splash) = app.get_webview_window("splash") {
        let _ = splash.close();
    }
}

/// Windows 11 tegner en tynn, lys kant rundt alle vinduer. Den slås av her, så appen går
/// helt ut til kanten. Eldre Windows-versjoner kjenner ikke valget og ignorerer det.
#[cfg(target_os = "windows")]
fn hide_window_border(window: &tauri::WebviewWindow) {
    #[link(name = "dwmapi")]
    extern "system" {
        fn DwmSetWindowAttribute(hwnd: *mut std::ffi::c_void, attribute: u32, value: *const u32, size: u32) -> i32;
    }
    const DWMWA_BORDER_COLOR: u32 = 34;
    const DWMWA_COLOR_NONE: u32 = 0xFFFF_FFFE;
    if let Ok(hwnd) = window.hwnd() {
        unsafe { DwmSetWindowAttribute(hwnd.0 as _, DWMWA_BORDER_COLOR, &DWMWA_COLOR_NONE, 4) };
    }
}

#[tauri::command]
fn startup_ready(window: tauri::WebviewWindow) {
    let flag = match window.label() {
        "main" => MAIN_READY,
        "splash" => INTRO_DONE,
        _ => return,
    };
    advance_startup(window.app_handle(), flag);
}

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hei, {}! Velkommen til Atlantasy.", name)
}

#[tauri::command]
async fn download_and_launch_installer(
    app: tauri::AppHandle,
    url: String,
) -> Result<(), String> {
    let temp_dir = std::env::temp_dir();
    let setup_path = temp_dir.join("Atlantasy-Setup-Update.exe");

    let client = reqwest::Client::builder()
        .user_agent("Atlantasy-Desktop")
        .build()
        .map_err(|e| format!("Kunne ikke initialisere nettverk: {}", e))?;

    let mut response = client.get(&url)
        .send()
        .await
        .map_err(|e| format!("Kunne ikke koble til nedlastingsserver: {}", e))?;

    if !response.status().is_success() {
        return Err(format!("Nedlasting feilet med statuskode: {}", response.status()));
    }

    let total_size = response.content_length().unwrap_or(0);
    let mut downloaded: u64 = 0;

    let mut file = std::fs::File::create(&setup_path)
        .map_err(|e| format!("Kunne ikke opprette midlertidig installasjonsfil: {}", e))?;

    while let Some(chunk) = response.chunk().await.map_err(|e| format!("Feil under datanedlasting: {}", e))? {
        file.write_all(&chunk).map_err(|e| format!("Kunne ikke skrive til disk: {}", e))?;
        downloaded += chunk.len() as u64;
        let _ = app.emit("update-progress", serde_json::json!({
            "downloaded": downloaded,
            "total": total_size
        }));
    }

    file.flush().map_err(|e| format!("Kunne ikke fullføre filskriving: {}", e))?;
    drop(file);

    // Start installasjonsprogrammet med UAC-elevasjonsstøtte (ShellExecute)
    #[cfg(target_os = "windows")]
    {
        let status = std::process::Command::new("cmd")
            .args(["/c", "start", "", &setup_path.to_string_lossy()])
            .spawn();

        if let Err(cmd_err) = status {
            std::process::Command::new("powershell")
                .args([
                    "-NoProfile",
                    "-WindowStyle",
                    "Hidden",
                    "-Command",
                    &format!("Start-Process -FilePath \"{}\"", setup_path.display()),
                ])
                .spawn()
                .map_err(|e| format!("Kunne ikke starte installasjonsprogrammet: {} ({})", e, cmd_err))?;
        }
    }

    #[cfg(not(target_os = "windows"))]
    {
        std::process::Command::new(&setup_path)
            .spawn()
            .map_err(|e| format!("Kunne ikke starte installasjonsprogrammet: {}", e))?;
    }

    // Gi Windows Shell litt tid til å registrere prosessen og åpne UAC før Atlantasy lukkes
    std::thread::sleep(std::time::Duration::from_millis(600));
    std::process::exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(Startup::default())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .setup(|app| {
            #[cfg(target_os = "windows")]
            for window in app.webview_windows().values() {
                hide_window_border(window);
            }
            if let Some(window) = app.get_webview_window("main") {
                if let Ok(Some(monitor)) = window.current_monitor() {
                    let scale_factor = monitor.scale_factor();
                    let physical_size = monitor.size();
                    let logical_width = physical_size.width as f64 / scale_factor;
                    let logical_height = physical_size.height as f64 / scale_factor;

                    // Beregn optimal vindusstørrelse tilpasset skjermoppløsning og Windows-oppgavelinje
                    // For f.eks. 1920x1080 med 125% DPI (1536x864 logisk) eller 100% DPI (1920x1080)
                    let target_width = (logical_width * 0.86).clamp(980.0, 1440.0);
                    let target_height = (logical_height * 0.84).clamp(580.0, 860.0);

                    let _ = window.set_size(tauri::LogicalSize::new(target_width, target_height));
                    let _ = window.center();
                }
            }
            // Recover if the splash webview fails to load or is closed early.
            let handle = app.handle().clone();
            std::thread::spawn(move || {
                std::thread::sleep(std::time::Duration::from_secs(10));
                advance_startup(&handle, MAIN_READY | INTRO_DONE);
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![fixtures::get_fixtures, startup_ready, greet, download_and_launch_installer])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
