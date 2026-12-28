// Avoid a second console window on the final Windows build.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod connector;
mod guest;
#[cfg(all(windows, feature = "qa"))]
mod qa_site;
mod import_picker;
#[cfg(windows)]
mod windows_paths;
mod library;

use connector::{Connector, Listing};
use serde_json::Value;
use std::sync::Arc;
use tauri::{ipc::Response, webview::{NewWindowResponse, Webview}, Manager, State, WebviewUrl, WebviewWindowBuilder};

type Result<T> = std::result::Result<T, String>;

/// Defense in depth: the Tauri app manifest grants the commands only to the
/// local main webview. Validate label and current origin at every entry point.
pub(crate) fn is_local_ui(url: &url::Url) -> bool {
    let host = url.host_str().unwrap_or("");
    let valid_origin = (url.scheme() == "tauri" && host == "localhost")
        || (matches!(url.scheme(), "http" | "https") && host == "tauri.localhost");
    valid_origin && url.port().is_none() && url.username().is_empty() && url.password().is_none()
        && matches!(url.path(), "/" | "/index.html")
}
pub(crate) fn trusted(webview: &Webview) -> Result<()> {
    if webview.label() != "main" || !webview.url().is_ok_and(|url| is_local_ui(&url)) {
        return Err("Native commands are restricted to the local MangaKa reader.".into());
    }
    Ok(())
}
async fn blocking<T: Send + 'static>(job: impl FnOnce() -> Result<T> + Send + 'static) -> Result<T> {
    tauri::async_runtime::spawn_blocking(job).await.map_err(|_| "Native connector worker failed.".to_owned())?
}

#[tauri::command]
async fn connector_status(webview: Webview, state: State<'_, Arc<Connector>>) -> Result<Value> {
    trusted(&webview)?;
    let connector = Arc::clone(state.inner());
    blocking(move || Ok(connector.status())).await
}
#[tauri::command]
async fn connector_list(webview: Webview, state: State<'_, Arc<Connector>>, url: String, language: String) -> Result<Listing> {
    trusted(&webview)?;
    let connector = Arc::clone(state.inner());
    blocking(move || connector.list(&url,&language)).await
}
#[tauri::command]
async fn connector_download(webview: Webview, state: State<'_, Arc<Connector>>, session: String, chapter: String) -> Result<Response> {
    trusted(&webview)?;
    let connector = Arc::clone(state.inner());
    let archive = blocking(move || connector.download(&session,&chapter)).await?;
    // Raw binary IPC response: no base64 or JSON array expansion.
    Ok(Response::new(archive))
}
#[tauri::command]
async fn connector_catalog(webview: Webview, state: State<'_, Arc<Connector>>, source: String, query: String, offset: i64) -> Result<Value> {
    trusted(&webview)?;
    let connector = Arc::clone(state.inner());
    blocking(move || connector.catalog(&source,&query,offset)).await
}
#[tauri::command]
async fn connector_favicon(webview: Webview, state: State<'_, Arc<Connector>>, session: String) -> Result<Value> {
    trusted(&webview)?;
    let connector = Arc::clone(state.inner());
    blocking(move || connector.favicon(&session)).await
}
#[tauri::command]
async fn connector_cover(webview: Webview, state: State<'_, Arc<Connector>>, url: String) -> Result<Value> {
    trusted(&webview)?;
    let connector = Arc::clone(state.inner());
    blocking(move || connector.cover(&url)).await
}
fn main() {
    tauri::Builder::default()
        .manage(guest::GuestState::default())
        .manage(import_picker::ImportPicker::default())
        .setup(|app| {
            let root = std::env::var_os("MANGAKA_ROOT").map(std::path::PathBuf::from);
            let base = root.clone().or_else(||std::env::current_exe().ok().and_then(|p|p.parent().map(std::path::Path::to_path_buf))).unwrap_or_else(||std::path::PathBuf::from("."));
            app.manage(library::LibraryService::new(&base));
            app.manage(Arc::new(Connector::new(root)));
            let builder = WebviewWindowBuilder::new(app,"main",WebviewUrl::App("index.html".into()))
                .title(concat!("MangaKa Reader ", env!("CARGO_PKG_VERSION")))
                .inner_size(1320.0,900.0)
                .min_inner_size(760.0,560.0)
                .disable_drag_drop_handler()
                .on_navigation(is_local_ui)
                .on_new_window(|_, _| NewWindowResponse::Deny);
            #[cfg(all(windows, feature = "qa"))]
            let builder = if let Some(origin) = qa_site::origin() {
                builder.data_directory(base.join("qa-main-profile")).initialization_script(format!("window.__mangakaQaOrigin={};\n{}",
                    serde_json::to_string(origin.as_str().trim_end_matches('/')).unwrap(),
                    include_str!("../../tests/native-smoke-in-app.js")))
            } else { builder };
            builder.build()?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            connector_status, connector_list, connector_download, connector_catalog, connector_favicon, connector_cover,
            import_picker::import_pick, import_picker::import_read,
            guest::guest_open, guest::guest_close, guest::guest_close_tab, guest::guest_bounds, guest::guest_navigate,
            guest::guest_back, guest::guest_reload, guest::guest_url, guest::guest_visibility, guest::guest_tool, guest::guest_filter,
            library::library_status, library::library_all, library::library_metadata, library::library_write_page, library::library_read_page, library::library_delete_chapter, library::library_delete_series, library::library_state_get, library::library_state_put, library::library_reveal,
        ])
        .run(tauri::generate_context!())
        .expect("could not run MangaKa Reader");
}
