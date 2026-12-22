// Windows QA feature only. Never compiled into the ordinary reader.
// The loopback fixture and CDP clicks are restricted to an isolated QA root.
use serde_json::{json,Value};
use tauri::{Emitter, EventTarget, Webview};
use url::Url;
use webview2_com::CallDevToolsProtocolMethodCompletedHandler;
use windows_core::HSTRING;

pub fn origin() -> Option<Url> {
    if std::env::var("MANGAKA_QA").ok().as_deref() != Some("1") { return None; }
    let root = std::path::PathBuf::from(std::env::var_os("MANGAKA_ROOT")?);
    if !root.file_name()?.to_str()?.starts_with("mangaka-native-qa-") { return None; }
    let u = Url::parse(&std::env::var("MANGAKA_QA_ORIGIN").ok()?).ok()?;
    if u.scheme()=="http" && u.host_str()==Some("127.0.0.1") && u.port().is_some()
        && u.path()=="/" && u.username().is_empty() && u.password().is_none()
        && u.query().is_none() && u.fragment().is_none() { Some(u) } else { None }
}
pub fn permits(u: &Url) -> bool {
    origin().is_some_and(|o| u.origin()==o.origin() && u.username().is_empty()
        && u.password().is_none() && u.path().starts_with("/qa-fixture/"))
}
async fn cdp(view:&Webview,method:&str,params:Value)->Result<Value,String>{
    let (tx,rx)=std::sync::mpsc::sync_channel(1);
    let method=method.to_owned();
    let params=params.to_string();
    view.with_webview(move|wv|{
        let done=tx.clone();
        let handler=CallDevToolsProtocolMethodCompletedHandler::create(Box::new(move|error,response|{
            let _=done.send(error.map_err(|e|e.to_string()).map(|_|response));
            Ok(())
        }));
        let result=unsafe{wv.controller().CoreWebView2().and_then(|core|core.CallDevToolsProtocolMethod(
            &HSTRING::from(method),&HSTRING::from(params),&handler))};
        if let Err(e)=result {let _=tx.try_send(Err(e.to_string()));}
    }).map_err(|e|e.to_string())?;
    let data=tauri::async_runtime::spawn_blocking(move||rx.recv_timeout(std::time::Duration::from_secs(20))
        .map_err(|e|e.to_string())?).await.map_err(|e|e.to_string())??;
    serde_json::from_str(&data).map_err(|e|e.to_string())
}
async fn click_card(view:&Webview,save:bool)->Result<(),String>{
    // The real addon keeps a closed shadow root. Click its visible row via
    // trusted browser mouse input rather than bypassing event.isTrusted.
    let expression=r#"(async()=>{for(let i=0;i<100;i++){if(window.__mangakaQaClicked&&location.search===EXPECTED)return {skip:true};const rows=document.querySelectorAll('mangaka-actions');const row=rows.length===1?rows[0]:null;if(row&&document.querySelector('#qa-shelf')&&location.search===EXPECTED&&!window.__mangakaQaClicked){row.scrollIntoView({block:'center'});const r=row.getBoundingClientRect();if(r.width>100&&r.height>15&&r.bottom<=innerHeight){window.__mangakaQaClicked=true;return {x:r.left+r.width*FRACTION,y:r.top+r.height/2,target:row.dataset.mangakaTarget};}}await new Promise(r=>setTimeout(r,100))}return null})()"#
        .replace("FRACTION",if save{"0.25"}else{"0.75"})
        .replace("EXPECTED",if save{"\"?click=save\""}else{"\"?click=download\""});
    let result=cdp(view,"Runtime.evaluate",json!({"expression":expression,"awaitPromise":true,"returnByValue":true})).await?;
    let value=&result["result"]["value"];
    if value["skip"]==true{return Ok(())}
    let x=value["x"].as_f64().ok_or("Injected card button not found")?;
    let y=value["y"].as_f64().ok_or("Injected card button not found")?;
    let target=Url::parse(value["target"].as_str().ok_or("No card target")?).map_err(|e|e.to_string())?;
    if !permits(&target)||target.path()!="/qa-fixture/title/mangaka-qa"{return Err("Incorrect injected series URL".into())}
    for (kind,buttons) in [("mousePressed",1),("mouseReleased",0)]{
        cdp(view,"Input.dispatchMouseEvent",json!({"type":kind,"x":x,"y":y,"button":"left","buttons":buttons,"clickCount":1})).await?;
    }
    Ok(())
}
pub fn on_load(view:Webview,u:&Url){
    if !permits(u)||u.path()!="/qa-fixture/shelf"{return}
    let Some(action)=u.query_pairs().find(|(k,_)|k=="click").map(|(_,v)|v.to_string()) else{return};
    if action!="save"&&action!="download"{return}
    let url=u.clone();
    tauri::async_runtime::spawn(async move{
        // Only act on the fixture document, never on a newly navigated page.
        if !view.url().is_ok_and(|v|v==url){return}
        if let Err(error)=click_card(&view,action=="save").await{
            let _=view.emit_to(EventTarget::webview("main"),"mangaka:qa-error",error);
        }
    });
}
