//! Single, separately stored, unprivileged website webview.
//! Website action links only request confirmation in the trusted UI; a remote
//! document never receives the native connector API.
use crate::{connector::public_web_url, trusted};
use serde::Deserialize;
use serde_json::json;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, EventTarget, LogicalPosition, LogicalSize, Manager, State, WebviewUrl,
    webview::{NewWindowResponse, PermissionResponse, Webview, WebviewBuilder}};
use url::Url;
use uuid::Uuid;
type Result<T> = std::result::Result<T,String>;

#[derive(Default)]
pub struct GuestState { active: Mutex<Option<String>> }
#[derive(Deserialize)]
pub struct Bounds { x: f64, y: f64, width: f64, height: f64 }
fn err(e: tauri::Error) -> String { e.to_string() }
fn active(app: &AppHandle, state: &GuestState) -> Result<Option<Webview>> {
    let label = state.active.lock().map_err(|_| "Website state unavailable.")?.clone();
    Ok(label.and_then(|label| app.get_webview(&label)))
}
fn remove(app: &AppHandle, state: &GuestState) -> Result<()> {
    let old = state.active.lock().map_err(|_| "Website state unavailable.")?.take();
    if let Some(webview) = old.and_then(|label| app.get_webview(&label)) { webview.close().map_err(err)?; }
    Ok(())
}
fn require_guest(app: &AppHandle,state: &GuestState)->Result<Webview> { active(app,state)?.ok_or("Open a website first.".into()) }
fn web_url(raw:&str)->Result<Url> {
    public_web_url(raw)?;
    // Keep fragments for website navigation; validation already checked scheme/host.
    Url::parse(raw).map_err(|_| "Invalid website address.".to_owned())
}
#[tauri::command]
pub async fn guest_open(webview: Webview, app: AppHandle, state: State<'_,GuestState>, url: String) -> Result<String> {
    trusted(&webview)?;
    let url = web_url(&url)?;
    remove(&app,&state)?;
    let label = format!("site-{}",Uuid::new_v4().simple());
    let callback_label = label.clone();
    let nav_app = app.clone();
    let guest_dir = app.path().app_local_data_dir().map_err(err)?.join("website-profile");
    #[cfg(all(windows, feature = "qa"))]
    let guest_dir = if crate::qa_site::origin().is_some() {
        std::path::PathBuf::from(std::env::var_os("MANGAKA_ROOT").ok_or("Missing QA root")?).join("qa-guest-profile")
    } else { guest_dir };
    std::fs::create_dir_all(&guest_dir).map_err(|e|e.to_string())?;
    let blank=Url::parse("about:blank").map_err(|_|"Unable to initialize browser.")?;
    let builder = WebviewBuilder::new(label.clone(), WebviewUrl::External(blank))
        .data_directory(guest_dir)
        .initialization_script_for_all_frames(include_str!("guest-dialogs.js"))
        .initialization_script(include_str!("guest-tools.js"))
        .initialization_script(include_str!("guest-addon.js"))
        .on_navigation(move |url| {
            // The reserved HTTPS host is never actually loaded. Its only effect
            // is a message asking the local app to confirm an action.
            if url.scheme()=="https" && url.host_str()==Some("mangaka.invalid") {
                let action=url.path().trim_start_matches("/__action/");
                if ["read","save","download","open-tab","open-tab-script","app-back"].contains(&action) {
                    let target=url.query_pairs().find(|(k,_)|k=="target").and_then(|(_,v)|public_web_url(&v).ok()).map(|u|u.to_string());
                    let cover=url.query_pairs().find(|(k,_)|k=="cover").filter(|(_,v)|v.len()<=1800).and_then(|(_,v)|public_web_url(&v).ok()).map(|u|u.to_string());
                    let _=nav_app.emit_to(EventTarget::webview("main"),"mangaka:guest-action",json!({"label":callback_label,"intent":action,"target":target,"cover":cover}));
                }
                return false;
            }
            url.as_str()=="about:blank" || public_web_url(url.as_str()).is_ok()
        })
        .on_new_window(|_,_|NewWindowResponse::Deny)
        .on_permission_request(|_,_|PermissionResponse::Deny)
        .on_download(|_,_|false)
        .on_page_load(|view,payload| {
            if public_web_url(payload.url().as_str()).is_ok() {
                let _=view.app_handle().emit_to(EventTarget::webview("main"),"mangaka:guest-url",
                    json!({"label":view.label(),"url":payload.url().as_str()}));
                #[cfg(all(windows, feature = "qa"))]
                if payload.event() == tauri::webview::PageLoadEvent::Finished {
                    crate::qa_site::on_load(view.clone(), payload.url());
                }
            }
        });
    #[cfg(windows)]
    let builder = {
        let base=std::env::var_os("MANGAKA_ROOT").map(std::path::PathBuf::from).or_else(||std::env::current_exe().ok().and_then(|p|p.parent().map(std::path::Path::to_path_buf))).ok_or("Unable to locate browser extensions.")?;
        let extensions=base.join("desktop").join("browser-extensions");
        if !extensions.join("uBlock-Origin-Lite").join("manifest.json").is_file() || !extensions.join("MangaKa-Privacy").join("manifest.json").is_file(){
            return Err("Browser extensions are missing. Apply the complete desktop update.".into())
        }
        builder.browser_extensions_enabled(true).extensions_path(extensions).general_autofill_enabled(false)
    };
    // Async command: creation does not block the WebView2 IPC callback.
    let child = webview.window().add_child(builder, LogicalPosition::new(0.0,0.0),LogicalSize::new(1.0,1.0)).map_err(err)?;
    *state.active.lock().map_err(|_|"Website state unavailable.")? = Some(label.clone());
    child.set_auto_resize(false).map_err(err)?;
    #[cfg(windows)]{
        // Apply native dialog policy before the first remote navigation.
        let (tx,rx)=std::sync::mpsc::sync_channel(1);
        child.with_webview(move |wv| {
            let result=unsafe { wv.controller().CoreWebView2().and_then(|core|core.Settings()).and_then(|settings|settings.SetAreDefaultScriptDialogsEnabled(false)) };
            let _=tx.send(result.map_err(|e|e.to_string()));
        }).map_err(err)?;
        let result=tauri::async_runtime::spawn_blocking(move||rx.recv_timeout(std::time::Duration::from_secs(5)).map_err(|_|"WebView2 settings timed out.".to_owned())?).await.map_err(|_|"WebView2 setup failed.".to_owned())?;
        if let Err(e)=result { let _=remove(&app,&state);return Err(format!("Cannot configure website dialog suppression: {e}")); }
    }
    child.navigate(url).map_err(err)?;
    Ok(label)
}
#[tauri::command]
pub async fn guest_close(webview: Webview, app: AppHandle,state: State<'_,GuestState>) -> Result<()> {
    trusted(&webview)?;
    remove(&app,&state)
}
#[tauri::command]
pub async fn guest_bounds(webview: Webview, app: AppHandle,state: State<'_,GuestState>,bounds: Bounds) -> Result<()> {
    trusted(&webview)?;
    let Some(guest)=active(&app,&state)? else { return Ok(()) };
    if ![bounds.x,bounds.y,bounds.width,bounds.height].iter().all(|n|n.is_finite()) { return Err("Invalid website layout.".into()); }
    let window=webview.window();
    let scale=window.scale_factor().map_err(err)?;
    let size=window.inner_size().map_err(err)?.to_logical::<f64>(scale);
    let x=bounds.x.clamp(0.0,size.width); let y=bounds.y.clamp(0.0,size.height);
    let width=bounds.width.clamp(0.0,(size.width-x).max(0.0)); let height=bounds.height.clamp(0.0,(size.height-y).max(0.0));
    if width<1.0 || height<1.0 { guest.hide().map_err(err)?; return Ok(()); }
    guest.set_bounds(tauri::Rect {
        position: LogicalPosition::new(x,y).into(),
        size: LogicalSize::new(width,height).into(),
    }).map_err(err)?;
    guest.show().map_err(err)
}
#[tauri::command]
pub async fn guest_navigate(webview: Webview, app: AppHandle,state: State<'_,GuestState>,url:String)->Result<()> {
    trusted(&webview)?;
    require_guest(&app,&state)?.navigate(web_url(&url)?).map_err(err)
}
#[tauri::command]
pub async fn guest_back(webview: Webview, app: AppHandle,state: State<'_,GuestState>)->Result<()> {
    trusted(&webview)?;
    require_guest(&app,&state)?.eval("history.back()").map_err(err)
}
#[tauri::command]
pub async fn guest_reload(webview: Webview, app: AppHandle,state: State<'_,GuestState>)->Result<()> {
    trusted(&webview)?;
    require_guest(&app,&state)?.eval("location.reload()").map_err(err)
}
#[tauri::command]
pub async fn guest_url(webview: Webview, app: AppHandle,state: State<'_,GuestState>)->Result<Option<String>> {
    trusted(&webview)?;
    let Some(guest)=active(&app,&state)? else {return Ok(None)};
    let u=guest.url().map_err(err)?;
    Ok(public_web_url(u.as_str()).is_ok().then(||u.to_string()))
}

#[tauri::command]
pub async fn guest_visibility(webview: Webview, app:AppHandle,state:State<'_,GuestState>,visible:bool)->Result<()>{
    trusted(&webview)?;
    if let Some(guest)=active(&app,&state)?{
        if visible{guest.show().map_err(err)?}else{guest.hide().map_err(err)?}
    }
    Ok(())
}

#[tauri::command]
pub async fn guest_tool(webview:Webview, app:AppHandle,state:State<'_,GuestState>,action:String)->Result<()>{
    trusted(&webview)?;
    let script=match action.as_str(){
        "forward"=>"history.forward()",
        "save"=>"window.__mangakaGuestTool?.('save')",
        "download"=>"window.__mangakaGuestTool?.('download')",
        "pick"=>"window.__mangakaGuestTool?.('pick')",
        "undo"=>"window.__mangakaGuestTool?.('undo')",
        "reset"=>"window.__mangakaGuestTool?.('reset')",
        _=>return Err("Unknown browser tool.".into())
    };
    require_guest(&app,&state)?.eval(script).map_err(err)
}
