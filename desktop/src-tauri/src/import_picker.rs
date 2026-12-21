//! Native Windows import picker; the webview never receives arbitrary filesystem access.
use std::{collections::HashMap, fs::{self,File,Metadata}, io::Read, path::{Path,PathBuf},sync::Mutex};
use serde::Serialize;
use tauri::{ipc::Response,State,Webview};
use uuid::Uuid;
type Result<T> = std::result::Result<T,String>;
const MAX_FILES: usize = 40_000;
const MAX_ARCHIVE: u64 = 512 * 1024 * 1024;
const MAX_IMAGE: u64 = 100 * 1024 * 1024;
#[derive(Default)]
pub struct ImportPicker(Mutex<HashMap<String,Selected>>);
struct Selected { path:PathBuf, size:u64 }
#[derive(Serialize)]
#[serde(rename_all="camelCase")]
pub struct ImportFile { id:String, name:String, relative_path:String, parent_name:String, size:u64 }
fn link(m:&Metadata)->bool{
    if m.file_type().is_symlink(){return true}
    #[cfg(windows)] { use std::os::windows::fs::MetadataExt; if m.file_attributes() & 0x400!=0{return true} }
    false
}
fn supported(p:&Path)->bool{
    let s=p.file_name().unwrap_or_default().to_string_lossy().to_ascii_lowercase();
    [".zip",".cbz",".rar",".cbr",".7z",".cb7",".tar",".cbt",".tar.gz",".tgz",".epub",".pdf",".png",".jpg",".jpeg",".webp",".gif",".avif",".bmp"].iter().any(|ext|s.ends_with(ext))
}
fn limit(p:&Path)->u64{
    let e=p.extension().unwrap_or_default().to_string_lossy().to_ascii_lowercase();
    if ["png","jpg","jpeg","webp","gif","avif","bmp"].contains(&e.as_str()){MAX_IMAGE}else{MAX_ARCHIVE}
}
fn collect(path:&Path,base:Option<&Path>,files:&mut Vec<(ImportFile,Selected)>,depth:usize)->Result<()>{
    if depth>32{return Err("Imported folder tree is too deep.".into())}
    let m=fs::symlink_metadata(path).map_err(|e|format!("Cannot open {}: {e}",path.display()))?;
    if link(&m){return Ok(())}
    if m.is_dir(){
        for e in fs::read_dir(path).map_err(|e|format!("Cannot read {}: {e}",path.display()))?{
            let e=e.map_err(|e|e.to_string())?;
            if e.file_name().to_string_lossy().starts_with('.') || e.file_name()=="__MACOSX"{continue}
            collect(&e.path(),base,files,depth+1)?;
        }
    }else if m.is_file()&&supported(path){
        if files.len()>=MAX_FILES{return Err("Too many files; choose a smaller batch.".into())}
        if m.len()>limit(path){return Err(format!("File exceeds import size limit: {}",path.display()))}
        let name=path.file_name().unwrap_or_default().to_string_lossy().into_owned();
        let relative_path=base.and_then(|b|path.strip_prefix(b).ok()).map(|p|p.to_string_lossy().replace('\\',"/")).unwrap_or_else(||name.clone());
        let id=Uuid::new_v4().to_string();
        let parent_name=path.parent().and_then(Path::file_name).unwrap_or_default().to_string_lossy().into_owned();
        let file=ImportFile{id,name,relative_path,parent_name,size:m.len()};
        files.push((file,Selected{path:path.to_path_buf(),size:m.len()}));
    }
    Ok(())
}
#[tauri::command]
pub async fn import_pick(webview:Webview,state:State<'_,ImportPicker>,folder:bool)->Result<Option<Vec<ImportFile>>>{
    crate::trusted(&webview)?;
    #[cfg(not(windows))] { let _=(folder,state);return Err("Native picker is currently Windows-only.".into()) }
    #[cfg(windows)]{
        let picked=tauri::async_runtime::spawn_blocking(move||->Result<Option<Vec<(ImportFile,Selected)>>>{
            let dialog=rfd::FileDialog::new().set_title("Choose manga files");
            let paths=if folder{dialog.pick_folder().map(|p|vec![p])}else{
                dialog.add_filter("Manga archives and images",&["zip","cbz","rar","cbr","7z","cb7","tar","cbt","gz","tgz","epub","pdf","png","jpg","jpeg","webp","gif","avif","bmp"]).pick_files()
            };
            let Some(paths)=paths else{return Ok(None)};
            let mut files=vec![];
            for p in paths{
                let p=crate::windows_paths::expand_selected_path(&p)?;
                let base=if folder{p.parent()}else{None};
                collect(&p,base,&mut files,0)?;
            }
            if files.is_empty(){return Err("No supported manga archives or images were found.".into())}
            Ok(Some(files))
        }).await.map_err(|_|"File picker worker failed.")??;
        let Some(picked)=picked else{return Ok(None)};
        let mut saved=state.0.lock().map_err(|_|"Import selection unavailable.")?;
        saved.clear();let mut items=vec![];
        for (file,entry) in picked{saved.insert(file.id.clone(),entry);items.push(file)}
        Ok(Some(items))
    }
}
#[tauri::command]
pub async fn import_read(webview:Webview,state:State<'_,ImportPicker>,id:String)->Result<Response>{
    crate::trusted(&webview)?;
    let (path,size)={let selected=state.0.lock().map_err(|_|"Import selection unavailable.")?;let f=selected.get(&id).ok_or("Choose the files again; this selection has expired.")?;(f.path.clone(),f.size)};
    let bytes=tauri::async_runtime::spawn_blocking(move||->Result<Vec<u8>>{
        let m=fs::symlink_metadata(&path).map_err(|e|format!("Cannot read {}: {e}",path.display()))?;
        if link(&m)||!m.is_file()||m.len()!=size||size>limit(&path){return Err(format!("File changed after selection: {}",path.display()))}
        let mut bytes=Vec::new();File::open(&path).map_err(|e|format!("Cannot open {}: {e}",path.display()))?.take(size+1).read_to_end(&mut bytes).map_err(|e|format!("Cannot read {}: {e}",path.display()))?;
        if bytes.len() as u64!=size{return Err("Selected file changed during import.".into())}
        Ok(bytes)
    }).await.map_err(|_|"Read worker failed.")??;
    Ok(Response::new(bytes))
}
