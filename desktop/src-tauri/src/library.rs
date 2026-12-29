//! Portable disk-backed desktop library. The browser/PWA storage is untouched.
//! Nothing here accepts a filesystem path from a webview.
use fs2::FileExt;
use serde_json::{json, Value};
use std::{collections::HashMap, fs::{self,File,OpenOptions},io::{Read,Write},path::{Path,PathBuf},sync::{Arc,Mutex}};
use tauri::{ipc::{InvokeBody,Request,Response},State,Webview};
type Result<T> = std::result::Result<T,String>;
const MAX_PAGE: usize = 100*1024*1024;
const MAX_META: u64 = 16*1024*1024;
const EXTENSIONS: &[&str]=&["png","jpg","webp","gif","avif","bmp"];

struct Entry { path: PathBuf, meta: Value }
pub struct DiskLibrary {
    root: PathBuf,
    _lock: File,
    series: HashMap<String,Entry>,
    chapters: HashMap<String,Entry>,
}
pub struct LibraryService { inner: Result<Arc<Mutex<DiskLibrary>>> }
impl LibraryService {
    pub fn new(base: &Path) -> Self { Self {inner:DiskLibrary::open(base.join("mangas")).map(|lib|Arc::new(Mutex::new(lib)))} }
    fn handle(&self) -> Result<Arc<Mutex<DiskLibrary>>> { self.inner.clone() }
}
fn io(e:std::io::Error)->String{format!("Library I/O error: {e}")}
fn id_ok(id:&str)->bool{(8..=80).contains(&id.len())&&id.bytes().all(|b|b.is_ascii_alphanumeric()||b==b'-'||b==b'_')}
fn id(v:&Value)->Result<&str>{v["id"].as_str().filter(|s|id_ok(s)).ok_or("Invalid library identifier.".into())}
fn meta_string<'a>(v:&'a Value,key:&str)->Result<&'a str>{v[key].as_str().filter(|s|!s.is_empty()&&s.len()<=1000).ok_or_else(||format!("Invalid library {key}."))}
fn slug(s:&str)->String{
    let value:String=s.chars().map(|c|if c.is_alphanumeric()||c=='-'||c=='_'||c==' ' {c}else{'_'}).take(45).collect();
    let value=value.trim(); if value.is_empty(){"Untitled".into()}else{value.into()}
}
fn is_link(meta:&fs::Metadata)->bool{
    if meta.file_type().is_symlink(){return true}
    #[cfg(windows)]{use std::os::windows::fs::MetadataExt;if meta.file_attributes()&0x400!=0{return true}}
    false
}
fn safe_dir(path:&Path)->Result<()> {
    if path.exists(){let m=fs::symlink_metadata(path).map_err(io)?;if !m.is_dir()||is_link(&m){return Err(format!("Library folder is not a regular directory: {}",path.display()))}}
    else{fs::create_dir_all(path).map_err(io)?;}
    Ok(())
}
fn file_json(path:&Path)->Result<Value>{
    let m=fs::symlink_metadata(path).map_err(io)?;
    if is_link(&m)||!m.is_file()||m.len()>MAX_META{return Err("Invalid library metadata file.".into())}
    let mut bytes=Vec::new();File::open(path).map_err(io)?.take(MAX_META+1).read_to_end(&mut bytes).map_err(io)?;
    serde_json::from_slice(&bytes).map_err(|_|"Invalid library JSON.".into())
}
fn save_json(path:&Path,value:&Value)->Result<()>{
    let parent=path.parent().ok_or("Invalid library path.")?;safe_dir(parent)?;
    if path.exists()&&is_link(&fs::symlink_metadata(path).map_err(io)?){return Err("Refusing to overwrite linked library metadata.".into())}
    let bytes=serde_json::to_vec_pretty(value).map_err(|e|e.to_string())?;
    if bytes.len()as u64>MAX_META{return Err("Library metadata is too large.".into())}
    let mut temp=tempfile::NamedTempFile::new_in(parent).map_err(io)?;
    temp.write_all(&bytes).map_err(io)?;temp.as_file().sync_all().map_err(io)?;
    temp.persist(path).map_err(|e|io(e.error))?;Ok(())
}
fn valid_page_id(raw:&str)->Result<(&str,&str,usize)>{
    let parts:Vec<_>=raw.split('|').collect();
    if parts.len()!=3||!id_ok(parts[0])||!matches!(parts[1],"original"|"color"){return Err("Invalid page identifier.".into())}
    let index=parts[2].parse::<usize>().map_err(|_|"Invalid page index.")?;
    if index>=10000{return Err("Page index exceeds chapter limit.".into())}
    Ok((parts[0],parts[1],index))
}
fn extension(mime:&str,bytes:&[u8])->Result<&'static str>{
    let ext=match mime{
        "image/png"=>"png","image/jpeg"|"image/jpg"=>"jpg","image/webp"=>"webp","image/gif"=>"gif","image/avif"=>"avif","image/bmp"|"image/x-ms-bmp"=>"bmp",
        _=>if bytes.starts_with(b"\x89PNG"){"png"}else if bytes.starts_with(b"\xff\xd8"){"jpg"}else if bytes.starts_with(b"GIF8"){"gif"}else if bytes.starts_with(b"RIFF")&&bytes.get(8..12)==Some(&b"WEBP"[..]){"webp"}else if bytes.get(4..8)==Some(&b"ftyp"[..]){"avif"}else if bytes.starts_with(b"BM"){"bmp"}else{return Err("Unsupported image type.".into())}
    };Ok(ext)
}
fn page_file(dir:&Path,edition:&str,index:usize)->Result<PathBuf>{
    let d=dir.join(edition);let m=fs::symlink_metadata(&d).map_err(io)?;if !m.is_dir()||is_link(&m){return Err("Invalid chapter page folder.".into())}
    for ext in EXTENSIONS {let p=d.join(format!("{:06}.{ext}",index+1));if let Ok(m)=fs::symlink_metadata(&p){if m.is_file()&&!is_link(&m){return Ok(p)}}}
    Err("Missing chapter page.".into())
}
fn check_tree(path:&Path,depth:usize)->Result<()>{
    if depth>20{return Err("Library folder nesting is excessive.".into())}
    let m=fs::symlink_metadata(path).map_err(io)?;if is_link(&m){return Err("Linked folders are not removed automatically.".into())}
    if m.is_dir(){for entry in fs::read_dir(path).map_err(io)?{check_tree(&entry.map_err(io)?.path(),depth+1)?;}}
    Ok(())
}
fn remove_dir(path:&Path)->Result<()>{if !path.exists(){return Ok(())}check_tree(path,0)?;fs::remove_dir_all(path).map_err(io)}
impl DiskLibrary{
    fn open(root:PathBuf)->Result<Self>{
        safe_dir(&root)?;let root=root.canonicalize().map_err(io)?;
        for child in ["offline-library","bookmarks","library",".incoming"]{safe_dir(&root.join(child))?;}
        let lock=OpenOptions::new().create(true).truncate(false).read(true).write(true).open(root.join(".library.lock")).map_err(io)?;
        lock.try_lock_exclusive().map_err(|_|"The mangas folder is already open in another MangaKa window. Close that window first.".to_owned())?;
        let mut lib=Self{root,_lock:lock,series:HashMap::new(),chapters:HashMap::new()};
        lib.scan()?;Ok(lib)
    }
    fn scan(&mut self)->Result<()>{
        self.series.clear();self.chapters.clear();
        for dir in fs::read_dir(self.root.join("offline-library")).map_err(io)?{
            let dir=dir.map_err(io)?;let p=dir.path();let m=fs::symlink_metadata(&p).map_err(io)?;
            if !m.is_dir()||is_link(&m){continue}
            let Ok(meta)=file_json(&p.join("series.json"))else{continue};let Ok(sid)=id(&meta).map(str::to_owned)else{continue};
            if !dir.file_name().to_string_lossy().starts_with("s-")||!dir.file_name().to_string_lossy().ends_with(&format!("--{sid}"))||self.series.contains_key(&sid){continue}
            let chapter_root=p.join("chapters");
            if let Ok(m)=fs::symlink_metadata(&chapter_root){if m.is_dir()&&!is_link(&m){
                for c in fs::read_dir(&chapter_root).map_err(io)?{let c=c.map_err(io)?;let cp=c.path();let cm=fs::symlink_metadata(&cp).map_err(io)?;if !cm.is_dir()||is_link(&cm){continue}
                    let Ok(cv)=file_json(&cp.join("chapter.json"))else{continue};
                    let Ok(cid)=id(&cv).map(str::to_owned)else{continue};
                    if cv["seriesId"].as_str()==Some(sid.as_str())&&c.file_name().to_string_lossy().starts_with("c-")&&c.file_name().to_string_lossy().ends_with(&format!("--{cid}"))&&!self.chapters.contains_key(&cid){self.chapters.insert(cid,Entry{path:cp,meta:cv});}
                }
            }}
            self.series.insert(sid,Entry{path:p,meta});
        }
        Ok(())
    }
    fn all(&self,store:&str)->Result<Vec<Value>>{
        let entries=match store{"series"=>&self.series,"chapters"=>&self.chapters,_=>return Err("Unknown library store.".into())};Ok(entries.values().map(|e|e.meta.clone()).collect())
    }
    fn write_page(&self,page_id:&str,mime:&str,data:&[u8])->Result<()>{
        let (cid,edition,index)=valid_page_id(page_id)?;
        if self.chapters.contains_key(cid){return Err("Committed pages cannot be overwritten directly.".into())}
        if data.is_empty()||data.len()>MAX_PAGE{return Err("Invalid or oversized page.".into())}
        let dir=self.root.join(".incoming").join(cid);safe_dir(&dir)?;let ed=dir.join(edition);safe_dir(&ed)?;
        let ext=extension(mime,data)?;
        let target=ed.join(format!("{:06}.{ext}",index+1));
        if target.exists()&&is_link(&fs::symlink_metadata(&target).map_err(io)?){return Err("Refusing linked page file.".into())}
        let mut temp=tempfile::NamedTempFile::new_in(&ed).map_err(io)?;temp.write_all(data).map_err(io)?;temp.persist(target).map_err(|e|io(e.error))?;Ok(())
    }
    fn read_page(&self,page_id:&str)->Result<Vec<u8>>{
        let(cid,edition,index)=valid_page_id(page_id)?;let chapter=self.chapters.get(cid).ok_or("Chapter not found.")?;
        // Refuse junctions/links inserted into app-managed paths.
        safe_dir(&chapter.path)?;let path=page_file(&chapter.path,edition,index)?;
        let mut f=File::open(&path).map_err(io)?;let mut data=Vec::new();Read::by_ref(&mut f).take((MAX_PAGE+1)as u64).read_to_end(&mut data).map_err(io)?;
        if data.len()>MAX_PAGE{return Err("Page exceeds limit.".into())}Ok(data)
    }
    fn put(&mut self,entries:Vec<(String,Value)>)->Result<()>{
        for (store,value) in entries{
            let key=id(&value)?.to_owned();
            match store.as_str(){
                "series"=>{
                    let title=meta_string(&value,"title")?;
                    let dir=self.series.get(&key).map(|e|e.path.clone()).unwrap_or_else(||self.root.join("offline-library").join(format!("s-{}--{}",slug(title),key)));
                    safe_dir(&dir)?;safe_dir(&dir.join("chapters"))?;save_json(&dir.join("series.json"),&value)?;
                    self.series.insert(key,Entry{path:dir,meta:value});
                }
                "chapters"=>{
                    let sid=meta_string(&value,"seriesId")?;let parent=self.series.get(sid).ok_or("Unknown manga for chapter.")?;
                    let path=if let Some(old)=self.chapters.get(&key){
                        if old.meta["seriesId"]!=value["seriesId"]||old.meta["editions"]!=value["editions"]{return Err("Chapter identity or page counts cannot change without a new import.".into())}
                        safe_dir(&old.path)?;save_json(&old.path.join("chapter.json"),&value)?;old.path.clone()
                    }else{
                        let staging=self.root.join(".incoming").join(&key);
                        let editions=value["editions"].as_object().ok_or("Missing chapter editions.")?;
                        if editions.is_empty(){return Err("Chapter is empty.".into())}
                        for (ed,count) in editions{
                            if !matches!(ed.as_str(),"original"|"color"){return Err("Unsupported chapter edition.".into())}
                            let n=count.as_u64().filter(|n|(1..=10000).contains(n)).ok_or("Invalid page count.")?;
                            for i in 0..n as usize{page_file(&staging,ed,i)?;}
                        }
                        save_json(&staging.join("chapter.json"),&value)?;
                        let name=format!("c-{}-{}--{}",slug(value["label"].as_str().unwrap_or("chapter")),slug(value["language"].as_str().unwrap_or("und")),key);
                        let dest=parent.path.join("chapters").join(name);safe_dir(&parent.path)?;safe_dir(&parent.path.join("chapters"))?;
                        if dest.exists(){return Err("Chapter destination already exists.".into())}
                        fs::rename(&staging,&dest).map_err(io)?;dest
                    };
                    self.chapters.insert(key,Entry{path,meta:value});
                }
                _=>return Err("Invalid metadata store.".into()),
            }
        }
        Ok(())
    }
    fn delete_chapter(&mut self,id:&str)->Result<()>{
        if !id_ok(id){return Err("Invalid chapter identifier.".into())}
        if let Some(entry)=self.chapters.get(id){remove_dir(&entry.path)?;self.chapters.remove(id);let mut r=self.state_get("readings")?;if let Some(m)=r.as_object_mut(){m.remove(id);self.state_put("readings",r)?;}}
        remove_dir(&self.root.join(".incoming").join(id))?;
        self.prune_bookmarks()
    }
    fn delete_series(&mut self,id:&str)->Result<()>{
        if !id_ok(id){return Err("Invalid manga identifier.".into())}
        if let Some(entry)=self.series.get(id){
            let source=entry.meta["sourceUrl"].as_str().map(str::to_owned);
            let ids:Vec<String>=self.chapters.iter().filter(|(_,c)|c.meta["seriesId"].as_str()==Some(id)).map(|(k,_)|k.clone()).collect();
            remove_dir(&entry.path)?;self.series.remove(id);self.chapters.retain(|_,c|c.meta["seriesId"].as_str()!=Some(id));
            let mut readings=self.state_get("readings")?;if let Some(map)=readings.as_object_mut(){for id in ids{map.remove(&id);}self.state_put("readings",readings)?;}
            if let Some(source)=source{let mut saved=self.state_get("saved")?;if let Some(rows)=saved.as_array_mut(){rows.retain(|r|r["url"].as_str()!=Some(source.as_str()));self.state_put("saved",saved)?;}}
        }
        self.prune_bookmarks()
    }
    fn json_path(&self,key:&str)->Result<PathBuf>{
        Ok(self.root.join(match key{"bookmarks"=>"bookmarks/bookmarks.json","readings"=>"library/reading-history.json","daily-activity"=>"library/daily-activity.json","saved"=>"library/saved-series.json","preferences"=>"library/preferences.json","sites"=>"library/site-visits.json","enabled"=>"library/enabled-sources.json","custom"=>"library/custom-sources.json",_=>return Err("Invalid library state key.".into())}))
    }
    fn state_get(&self,key:&str)->Result<Value>{let path=self.json_path(key)?;if path.is_file(){file_json(&path)}else{Ok(Value::Null)}}
    fn state_put(&self,key:&str,value:Value)->Result<()>{
        let v=if key=="bookmarks"{self.enrich_bookmarks(value)}else{value};
        save_json(&self.json_path(key)?,&v)
    }
    fn prune_bookmarks(&self)->Result<()>{
        let b=self.state_get("bookmarks")?;if !b.is_null(){self.state_put("bookmarks",b)?}Ok(())
    }
    fn enrich_bookmarks(&self, value:Value)->Value{
        let ids:Vec<&str>=value["series"].as_array().into_iter().flatten().filter_map(Value::as_str).filter(|id|self.series.contains_key(*id)).collect();
        let summaries:Vec<Value>=ids.iter().filter_map(|id|self.series.get(*id)).map(|s|json!({"seriesId":s.meta["id"],"mangaName":s.meta["title"],"source":s.meta["sourceDomain"]})).collect();
        let pages:Vec<Value>=value["pages"].as_array().into_iter().flatten().filter_map(|p|{
            let cid=p["id"].as_str()?;let c=self.chapters.get(cid)?;let series=self.series.get(c.meta["seriesId"].as_str()?)?;
            let edition=p["edition"].as_str()?;let page=p["page"].as_u64()?;
            if page>=c.meta["editions"][edition].as_u64().unwrap_or(0){return None}
            Some(json!({"id":cid,"seriesId":series.meta["id"],"mangaName":series.meta["title"],"chapter":c.meta["label"],"language":c.meta["language"],"edition":edition,"page":page,"saved":p["saved"]}))
        }).collect();
        json!({"series":ids,"seriesDetails":summaries,"pages":pages})
    }
}
async fn with_lib<T:Send+'static>(service:&LibraryService,f:impl FnOnce(&mut DiskLibrary)->Result<T>+Send+'static)->Result<T>{
    let lib=service.handle()?;tauri::async_runtime::spawn_blocking(move||{let mut lib=lib.lock().map_err(|_|"Library state unavailable.")?;f(&mut lib)}).await.map_err(|_|"Library operation failed.".to_owned())?
}
#[tauri::command]
pub async fn library_status(webview:Webview,state:State<'_,LibraryService>)->Result<Value>{crate::trusted(&webview)?;with_lib(&state,|l|Ok(json!({"root":l.root.to_string_lossy(),"series":l.series.len(),"chapters":l.chapters.len()}))).await}
#[tauri::command]
pub async fn library_all(webview:Webview,state:State<'_,LibraryService>,store:String)->Result<Vec<Value>>{crate::trusted(&webview)?;with_lib(&state,move|l|l.all(&store)).await}
#[tauri::command]
pub async fn library_metadata(webview:Webview,state:State<'_,LibraryService>,entries:Vec<(String,Value)>)->Result<()>{crate::trusted(&webview)?;with_lib(&state,move|l|l.put(entries)).await}
#[tauri::command]
pub async fn library_write_page(webview:Webview,state:State<'_,LibraryService>,request:Request<'_>)->Result<()>{
    crate::trusted(&webview)?;
    let page=request.headers().get("x-mangaka-page").and_then(|v|v.to_str().ok()).ok_or("Missing page ID.")?.to_owned();
    let mime=request.headers().get("x-mangaka-mime").and_then(|v|v.to_str().ok()).unwrap_or("application/octet-stream").to_owned();
    let InvokeBody::Raw(bytes)=request.body()else{return Err("Binary page data required.".into())};
    if bytes.len()>MAX_PAGE{return Err("Page exceeds limit.".into())}let bytes=bytes.clone();
    with_lib(&state,move|l|l.write_page(&page,&mime,&bytes)).await
}
#[tauri::command]
pub async fn library_read_page(webview:Webview,state:State<'_,LibraryService>,page:String)->Result<Response>{crate::trusted(&webview)?;let bytes=with_lib(&state,move|l|l.read_page(&page)).await?;Ok(Response::new(bytes))}
#[tauri::command]
pub async fn library_delete_chapter(webview:Webview,state:State<'_,LibraryService>,id:String)->Result<()>{crate::trusted(&webview)?;with_lib(&state,move|l|l.delete_chapter(&id)).await}
#[tauri::command]
pub async fn library_delete_series(webview:Webview,state:State<'_,LibraryService>,id:String)->Result<()>{crate::trusted(&webview)?;with_lib(&state,move|l|l.delete_series(&id)).await}
#[tauri::command]
pub async fn library_state_get(webview:Webview,state:State<'_,LibraryService>,key:String)->Result<Value>{crate::trusted(&webview)?;with_lib(&state,move|l|l.state_get(&key)).await}
#[tauri::command]
pub async fn library_state_put(webview:Webview,state:State<'_,LibraryService>,key:String,value:Value)->Result<()>{crate::trusted(&webview)?;with_lib(&state,move|l|l.state_put(&key,value)).await}
#[tauri::command]
pub async fn library_reveal(webview:Webview,state:State<'_,LibraryService>)->Result<()>{
    crate::trusted(&webview)?;
    with_lib(&state,|l|{
        #[cfg(windows)]{let win=std::env::var_os("WINDIR").ok_or("Windows directory unavailable.")?;std::process::Command::new(PathBuf::from(win).join("explorer.exe")).arg(&l.root).spawn().map_err(io)?;Ok(())}
        #[cfg(not(windows))]{let _=l;Err("Open the mangas folder directly on this platform.".into())}
    }).await
}
#[cfg(test)]
mod tests{
    use super::*;
    #[test]fn portable_library_and_cascade(){
        let temp=tempfile::tempdir().unwrap();let root=temp.path().join("mangas");
        let mut lib=DiskLibrary::open(root.clone()).unwrap();
        let a="source-a-123";let b="source-b-123";
        for (sid,cid) in [(a,"chapter-a-123"),(b,"chapter-b-123")] {
            lib.write_page(&format!("{cid}|original|0"),"image/png",b"\x89PNG-test").unwrap();
            lib.put(vec![("series".into(),json!({"id":sid,"title":"Same manga","sourceDomain":sid})),("chapters".into(),json!({"id":cid,"seriesId":sid,"label":"Chapter 1","language":"en","editions":{"original":1}}))]).unwrap();
        }
        lib.state_put("bookmarks",json!({"series":[a,b],"pages":[{"id":"chapter-a-123","edition":"original","page":0}]})).unwrap();
        assert_eq!(lib.read_page("chapter-a-123|original|0").unwrap(),b"\x89PNG-test");
        lib.delete_series(a).unwrap();assert_eq!(lib.series.len(),1);assert!(lib.read_page("chapter-a-123|original|0").is_err());
        assert!(lib.read_page("chapter-b-123|original|0").is_ok());assert_eq!(lib.state_get("bookmarks").unwrap()["series"],json!([b]));
        drop(lib);let lib=DiskLibrary::open(root).unwrap();assert_eq!(lib.all("series").unwrap().len(),1);
    }
    #[test]fn path_validation(){assert!(valid_page_id("../unsafe|original|0").is_err());assert!(valid_page_id("chapter-123|../x|0").is_err());}
}
