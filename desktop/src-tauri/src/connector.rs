//! Native equivalent of the browser edition's Python connector.
//! The only executable invoked is the installed Manga Downloader, with a fixed
//! argument structure. UI requests reference an opaque previously listed release.
use base64::Engine;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::{
    collections::VecDeque,
    env, fs,
    io::{Read, Seek, SeekFrom},
    net::{IpAddr, ToSocketAddrs},
    path::{Path, PathBuf},
    process::{Command, Stdio},
    sync::{Mutex, MutexGuard},
    thread,
    time::{Duration, Instant},
};
use url::Url;
use uuid::Uuid;

type Result<T> = std::result::Result<T, String>;
const MAX_ARCHIVE: u64 = 300 * 1024 * 1024;
const MAX_CLI_OUT: u64 = 20 * 1024 * 1024;
const MAX_CLI_ERR: u64 = 2 * 1024 * 1024;
const MAX_CHAPTERS: usize = 25_000;
const MAX_SESSIONS: usize = 20;
const SESSION_TTL: Duration = Duration::from_secs(3600);

#[derive(Clone, Serialize, Deserialize, Debug)]
pub struct Chapter {
    key: String,
    number: Option<String>,
    title: String,
    language: String,
    group: String,
    groups: Vec<String>,
    volume: String,
    locked: bool,
    unnumbered: bool,
}
#[derive(Clone, Serialize, Deserialize, Debug)]
pub struct Listing {
    session: String,
    url: String,
    title: String,
    grabber: String,
    chapters: Vec<Chapter>,
    languages: Value,
    truncated: bool,
    genres: Vec<String>,
    status: String,
    format: String,
}
pub struct Connector {
    root: Option<PathBuf>,
    listings: Mutex<VecDeque<(Instant, Listing)>>,
    job: Mutex<()>,
}
impl Connector {
    pub fn new(root: Option<PathBuf>) -> Self {
        Self { root, listings: Mutex::new(VecDeque::new()), job: Mutex::new(()) }
    }
    pub fn status(&self) -> Value {
        json!({"ready": self.executable().is_some(), "version": "2.0",
            "adapter":"manga-downloader CLI (native Rust)", "catalogs":["mangadex"]})
    }

    fn executable(&self) -> Option<PathBuf> {
        fn valid(p: PathBuf) -> Option<PathBuf> {
            if p.is_file() {
                let p = p.canonicalize().ok()?;
                #[cfg(windows)]
                if !p.extension().and_then(|s| s.to_str()).is_some_and(|s| s.eq_ignore_ascii_case("exe")) {
                    return None;
                }
                Some(p)
            } else { None }
        }
        if let Some(p) = env::var_os("MANGA_DOWNLOADER_EXE") {
            if let Some(p) = valid(PathBuf::from(p)) { return Some(p); }
        }
        let file = if cfg!(windows) { "manga-downloader.exe" } else { "manga-downloader" };
        let mut roots = Vec::new();
        if let Some(root) = &self.root { roots.push(root.clone()); }
        if let Some(root) = env::var_os("MANGAKA_ROOT") { roots.push(PathBuf::from(root)); }
        if let Ok(exe) = env::current_exe() {
            // Portable app alongside the downloader; cargo build can also run from target/release.
            roots.extend(exe.ancestors().skip(1).take(6).map(Path::to_path_buf));
        }
        if let Ok(cwd) = env::current_dir() { roots.extend(cwd.ancestors().take(5).map(Path::to_path_buf)); }
        if let Some(path) = env::var_os("PATH") { roots.extend(env::split_paths(&path)); }
        roots.into_iter().find_map(|root| valid(root.join(file)))
    }

    fn acquire_job(&self) -> Result<MutexGuard<'_, ()>> {
        self.job.try_lock().map_err(|_| "Another connector operation is running. Try again after it finishes.".to_owned())
    }
    fn cli(&self, args: &[String], timeout: Duration) -> Result<Vec<u8>> {
        let exe = self.executable().ok_or("CLI not found. Place manga-downloader.exe beside MangaKa-Reader.exe or the launcher, or add it to PATH.".to_owned())?;
        let mut stdout = tempfile::tempfile().map_err(io_error)?;
        let mut stderr = tempfile::tempfile().map_err(io_error)?;
        let mut cmd = Command::new(&exe);
        cmd.args(args).stdin(Stdio::null())
            .stdout(Stdio::from(stdout.try_clone().map_err(io_error)?))
            .stderr(Stdio::from(stderr.try_clone().map_err(io_error)?));
        if let Some(root) = self.root.as_ref().filter(|p| p.is_dir()) { cmd.current_dir(root); }
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            cmd.creation_flags(0x08000000); // CREATE_NO_WINDOW
        }
        let mut child = cmd.spawn().map_err(|_| "Could not launch Manga Downloader. Verify the CLI executable.".to_owned())?;
        let start = Instant::now();
        let status = loop {
            let too_large = stdout.metadata().map(|m| m.len() > MAX_CLI_OUT).unwrap_or(true)
                || stderr.metadata().map(|m| m.len() > MAX_CLI_ERR).unwrap_or(true);
            if too_large || start.elapsed() > timeout {
                let _ = child.kill();
                let _ = child.wait();
                return Err(if too_large { "Downloader output exceeds the response limit." } else {
                    "Source timed out. Open the source normally and try again."
                }.to_owned());
            }
            match child.try_wait() {
                Ok(Some(exit)) => break exit,
                Ok(None) => thread::sleep(Duration::from_millis(75)),
                Err(err) => {
                    let _ = child.kill(); let _ = child.wait();
                    return Err(io_error(err));
                }
            }
        };
        if !status.success() {
            stderr.seek(SeekFrom::Start(0)).map_err(io_error)?;
            let mut detail = Vec::new();
            stderr.take(2000).read_to_end(&mut detail).map_err(io_error)?;
            let msg = String::from_utf8_lossy(&detail);
            let tail: String = msg.trim().chars().rev().take(500).collect::<Vec<_>>().into_iter().rev().collect();
            return Err(format!("Downloader failed. {}", if tail.is_empty() { "Check source, version and connection." } else { &tail }));
        }
        stdout.seek(SeekFrom::Start(0)).map_err(io_error)?;
        let mut bytes = Vec::new();
        stdout.take(MAX_CLI_OUT + 1).read_to_end(&mut bytes).map_err(io_error)?;
        if bytes.len() as u64 > MAX_CLI_OUT { return Err("Source response is too large.".into()); }
        Ok(bytes)
    }

    pub fn list(&self, url: &str, language: &str) -> Result<Listing> {
        let _job = self.acquire_job()?;
        let url = public_url(url, true)?.0;
        if !language_ok(language) { return Err("Invalid language filter.".into()); }
        let mut args = vec!["list".into(), url.to_string(), "--json".into()];
        if !language.is_empty() { args.extend(["--language".into(), language.into()]); }
        let bytes = self.cli(&args, Duration::from_secs(120))?;
        let src: Value = serde_json::from_slice(&bytes).map_err(|_| "Expected JSON from the CLI. Use v29.0.0 or another compatible release.".to_owned())?;
        let listing = parse_listing(&src, &url, language)?;
        let mut state = self.listings.lock().map_err(|_| "Connector listing state unavailable.".to_owned())?;
        state.retain(|(created, _)| created.elapsed() <= SESSION_TTL);
        while state.len() >= MAX_SESSIONS { state.pop_front(); }
        state.push_back((Instant::now(), listing.clone()));
        Ok(listing)
    }

    fn lookup(&self, session: &str) -> Result<Listing> {
        let store = self.listings.lock().map_err(|_| "Connector listing state unavailable.".to_owned())?;
        store.iter().find(|(time, value)| value.session == session && time.elapsed() <= SESSION_TTL)
            .map(|(_, value)| value.clone()).ok_or("Listing expired. Reload the series first.".into())
    }

    pub fn download(&self, session: &str, chapter: &str) -> Result<Vec<u8>> {
        let _job = self.acquire_job()?;
        let source = self.lookup(session)?;
        let row = selected_release(&source, chapter)?;
        let url = public_url(&source.url, true)?.0;
        let temp = tempfile::Builder::new().prefix("mangaka-").tempdir().map_err(io_error)?;
        let output = temp.path().to_string_lossy().into_owned();
        let args = download_args(row, &url, &output)?;
        self.cli(&args, Duration::from_secs(300))?;
        let mut matches = Vec::new();
        collect_cbz(temp.path(), 0, &mut matches)?;
        if matches.len() != 1 { return Err(format!("Expected one chapter archive. Source returned {}.", matches.len())); }
        let mut file = fs::File::open(&matches[0]).map_err(io_error)?;
        if file.metadata().map_err(io_error)?.len() > MAX_ARCHIVE { return Err("Chapter exceeds 300 MiB limit.".into()); }
        let mut data = Vec::new();
        file.by_ref().take(MAX_ARCHIVE + 1).read_to_end(&mut data).map_err(io_error)?;
        if data.len() as u64 > MAX_ARCHIVE { return Err("Chapter exceeds 300 MiB limit.".into()); }
        if !data.starts_with(b"PK") { return Err("Source did not produce a valid CBZ archive.".into()); }
        Ok(data)
    }

    pub fn favicon(&self, session: &str) -> Result<Value> {
        let source = self.lookup(session)?;
        let mut target = Url::parse(&source.url).map_err(|_| "Invalid source URL.".to_owned())?;
        target.set_path("/favicon.ico"); target.set_query(None); target.set_fragment(None);
        let (target, addrs) = match public_url(target.as_str(), true) { Ok(x) => x, Err(_) => return Ok(json!({"icon":null})) };
        let icon = (|| -> Result<String> {
            // Use the validated address set and disable automatic URL redirects.
            let host = target.host_str().ok_or("Invalid source host.")?;
            let client = reqwest::blocking::Client::builder().timeout(Duration::from_secs(5))
                .redirect(reqwest::redirect::Policy::none()).no_proxy()
                .resolve_to_addrs(host, &addrs)
                .user_agent("MangaKaReader/2.0").build().map_err(net_error)?;
            let mut response = client.get(target).header("Accept", "image/*").send().map_err(net_error)?;
            if !response.status().is_success() { return Err("No favicon.".into()); }
            let mut bytes = Vec::new();
            response.by_ref().take(65_537).read_to_end(&mut bytes).map_err(io_error)?;
            if bytes.len() > 65_536 { return Err("Favicon too large.".into()); }
            let mime = icon_mime(&bytes).ok_or("Unsupported icon.")?;
            Ok(format!("data:{mime};base64,{}", base64::engine::general_purpose::STANDARD.encode(bytes)))
        })().ok();
        Ok(json!({"icon":icon}))
    }

    // A bounded public-image request, with the same address pinning as favicon.
    // No cookies, proxies, automatic redirects, or active image formats.
    pub fn cover(&self, raw: &str) -> Result<Value> {
        let image = (|| -> Result<String> {
            if raw.len() > 1800 { return Err("Cover URL too long.".into()); }
            let (target, addrs) = public_url(raw, true)?;
            let host = target.host_str().ok_or("Invalid cover host.")?;
            let client = reqwest::blocking::Client::builder().timeout(Duration::from_secs(8))
                .redirect(reqwest::redirect::Policy::none()).no_proxy()
                .resolve_to_addrs(host, &addrs)
                .user_agent("MangaKaReader/2.1").build().map_err(net_error)?;
            let mut request = client.get(target.clone()).header("Accept", "image/*");
            let manga_cover = target.host_str()==Some("uploads.mangadex.org") && target.path().starts_with("/covers/");
            if manga_cover { request = request.header("Referer", "https://mangadex.org/"); }
            let mut response = request.send().map_err(net_error)?;
            // The provider sometimes lacks a generated thumbnail. Only retry
            // the same public origin on a missing resource, not a denial.
            if manga_cover && response.status()==reqwest::StatusCode::NOT_FOUND {
                if let Some(path)=target.path().strip_suffix(".256.jpg") {
                    let mut original=target.clone();original.set_path(path);
                    response=client.get(original).header("Accept","image/*").header("Referer","https://mangadex.org/").send().map_err(net_error)?;
                }
            }
            if !response.status().is_success() { return Err("No cover.".into()); }
            let mut bytes = Vec::new();
            const LIMIT: usize = 2 * 1024 * 1024;
            response.by_ref().take((LIMIT+1) as u64).read_to_end(&mut bytes).map_err(io_error)?;
            if bytes.len() > LIMIT { return Err("Cover too large.".into()); }
            let mime = icon_mime(&bytes).filter(|m| *m != "image/x-icon").ok_or("Unsupported cover.")?;
            Ok(format!("data:{mime};base64,{}", base64::engine::general_purpose::STANDARD.encode(bytes)))
        })().ok();
        Ok(json!({"cover":image}))
    }

    pub fn catalog(&self, provider: &str, query: &str, offset: i64) -> Result<Value> {
        if provider != "mangadex" { return Err("This source has no catalogue adapter yet.".into()); }
        #[cfg(all(windows, feature = "qa"))]
        if let Some(origin)=crate::qa_site::origin() {
            let url=origin.join("qa-fixture/title/mangaka-qa").map_err(|e|e.to_string())?;
            let cover=origin.join("qa-fixture/cover.png").map_err(|e|e.to_string())?;
            return Ok(json!({"total":1,"offset":0,"limit":24,"items":[{"title":"MangaKa QA Fixture","url":url.to_string(),"cover":cover.to_string(),"description":"Original fixture","languages":["en","ja"],"year":2026,"status":"ongoing"}]}));
        }
        if query.chars().count() > 150 { return Err("Search query is too long.".into()); }
        if !(0..=9950).contains(&offset) { return Err("Refine your search to see more results.".into()); }
        let mut endpoint = Url::parse("https://api.mangadex.org/manga").map_err(|_| "Invalid provider URL.".to_owned())?;
        endpoint.query_pairs_mut().append_pair("limit", "24").append_pair("offset", &offset.to_string())
            .append_pair("includes[]", "cover_art").append_pair("contentRating[]", "safe").append_pair("contentRating[]", "suggestive").append_pair("order[followedCount]", "desc");
        if !query.trim().is_empty() { endpoint.query_pairs_mut().append_pair("title", query.trim()); }
        let result = (|| -> Result<Value> {
            let client = reqwest::blocking::Client::builder().timeout(Duration::from_secs(25))
                .redirect(reqwest::redirect::Policy::none()).user_agent("MangaKaReader/2.0 (personal library)").build().map_err(net_error)?;
            let mut response = client.get(endpoint).header("Accept", "application/json").send().map_err(net_error)?;
            if !response.status().is_success() { return Err("Provider rejected the request.".into()); }
            let mut data = Vec::new();
            response.by_ref().take(4*1024*1024+1).read_to_end(&mut data).map_err(io_error)?;
            if data.len() > 4*1024*1024 { return Err("Provider response too large.".into()); }
            let raw: Value = serde_json::from_slice(&data).map_err(|_| "Invalid catalogue response.".to_owned())?;
            parse_catalog(&raw, offset)
        })();
        result.map_err(|_| "MangaDex catalogue is currently unavailable. Use a series URL instead.".to_owned())
    }
}

fn io_error(e: std::io::Error) -> String { format!("Local I/O error: {e}") }
fn net_error(_e: reqwest::Error) -> String { "Network request failed.".into() }

fn valid_ip(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(v) => {
            let [a,b,c,_] = v.octets();
            !v.is_loopback() && !v.is_private() && !v.is_link_local() && !v.is_multicast()
                && !v.is_unspecified() && !v.is_broadcast() && !v.is_documentation()
                && a != 0 && a < 224 && !(a == 100 && (64..=127).contains(&b))
                && !(a == 198 && (b == 18 || b == 19))
                && !(a == 192 && b == 0 && c == 0)
        }
        IpAddr::V6(v) => {
            if let Some(mapped) = v.to_ipv4_mapped() { return valid_ip(mapped.into()); }
            // Public global unicast only; reject known reserved/transition ranges.
            let s = v.segments();
            (s[0] & 0xe000) == 0x2000 && !(s[0] == 0x2001 && (s[1] == 0x0db8 || s[1] < 0x0200)) && s[0] != 0x2002
        }
    }
}
/// Syntactic browser restriction; DNS resolution is performed separately before
/// any downloader or favicon request. Never permit app protocols or local hosts.
pub fn public_web_url(raw: &str) -> Result<Url> {
    if raw.len() > 2000 || raw.chars().any(|c| c.is_control()) { return Err("Enter a valid public HTTP(S) URL.".into()); }
    let mut u = Url::parse(raw).map_err(|_| "Enter a valid public HTTP(S) URL.".to_owned())?;
    // Only the opt-in, isolated Windows QA executable can access its fixture.
    #[cfg(all(windows, feature = "qa"))]
    if crate::qa_site::permits(&u) { u.set_fragment(None); return Ok(u); }
    let h = u.host_str().ok_or("Missing source hostname.")?.trim_end_matches('.').to_ascii_lowercase();
    let denied_suffix = ["localhost","local","internal","invalid","test","home","lan"];
    let valid_domain = h.contains('.') && !denied_suffix.iter().any(|s| h == *s || h.ends_with(&format!(".{s}")));
    let ip = h.trim_matches(|c| c == '[' || c == ']').parse::<IpAddr>().ok();
    if !matches!(u.scheme(), "http" | "https") || !u.username().is_empty() || u.password().is_some()
        || !matches!(u.port(), None | Some(80) | Some(443)) || !(if let Some(ip)=ip { valid_ip(ip) } else { valid_domain }) {
        return Err("Only public HTTP(S) source URLs are supported.".into());
    }
    u.set_fragment(None);
    Ok(u)
}
pub fn public_url(raw: &str, resolve: bool) -> Result<(Url, Vec<std::net::SocketAddr>)> {
    let u = public_web_url(raw)?;
    if !resolve { return Ok((u, Vec::new())); }
    #[cfg(all(windows, feature = "qa"))]
    if crate::qa_site::permits(&u) {
        let addr = std::net::SocketAddr::from(([127,0,0,1], u.port().unwrap()));
        return Ok((u, vec![addr]));
    }
    let host = u.host_str().ok_or("Missing source hostname.")?.trim_matches(|c| c == '[' || c == ']');
    let port = u.port_or_known_default().ok_or("Invalid source port.")?;
    let addrs: Vec<_> = (host, port).to_socket_addrs().map_err(|_| "Only publicly reachable HTTP(S) source URLs are supported.".to_owned())?.collect();
    if addrs.is_empty() || addrs.iter().any(|a| !valid_ip(a.ip())) { return Err("Only publicly reachable HTTP(S) source URLs are supported.".into()); }
    Ok((u, addrs))
}
fn language_ok(s: &str) -> bool { s.len() <= 24 && s.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-') }
fn text(v: &Value, max: usize) -> String {
    let s = match v { Value::String(s) => s.clone(), Value::Number(n) => n.to_string(), _ => String::new() };
    s.chars().take(max).collect()
}
fn numeric(v: &Value) -> Option<String> {
    let s = match v { Value::String(s) => s.clone(), Value::Number(n)=>n.to_string(), _=>return None };
    let (int, frac) = s.split_once('.').map_or((s.as_str(), None), |(a,b)|(a,Some(b)));
    let digits = |x:&str| !x.is_empty() && x.len()<=9 && x.bytes().all(|b|b.is_ascii_digit());
    if !digits(int) || frac.is_some_and(|f| !digits(f)) { return None; }
    let int = int.trim_start_matches('0'); let int = if int.is_empty() { "0" } else { int };
    let frac = frac.unwrap_or("").trim_end_matches('0');
    Some(if frac.is_empty() { int.to_string() } else { format!("{int}.{frac}") })
}
fn truthy(v: &Value) -> bool {
    match v { Value::Null => false, Value::Bool(b) => *b, Value::Number(n) => n.as_f64().is_some_and(|x| x != 0.0), Value::String(s) => !s.is_empty(), Value::Array(a) => !a.is_empty(), Value::Object(o) => !o.is_empty() }
}
fn parse_listing(src: &Value, url: &Url, lang: &str) -> Result<Listing> {
    let chapters = src.get("chapters").and_then(Value::as_array).ok_or("Unexpected metadata from source.")?;
    let mut rows = Vec::new();
    for c in chapters.iter().take(MAX_CHAPTERS).filter(|c| c.is_object()) {
        let n = numeric(&c["number"]);
        let groups = c["groups"].as_array().into_iter().flatten().filter_map(Value::as_str).filter(|x| !x.is_empty()).map(|x| x.chars().take(250).collect()).collect();
        let language = text(&c["language"], 24);
        rows.push(Chapter {
            key: Uuid::new_v4().simple().to_string(), number: n.clone(), title: text(&c["title"],300),
            language: if language.is_empty() && lang != "all" { lang.to_owned() } else { language },
            group: text(&c["group"],250), groups, volume: text(&c["volume"],40),
            locked: truthy(&c["locked"]), unnumbered: truthy(&c["unnumbered"]) || n.is_none(),
        });
    }
    let title = text(&src["title"],300);
    let grabber = text(&src["grabber"],100);
    let genres:Vec<String>=["genres","categories","tags"].iter().flat_map(|key|src[*key].as_array().into_iter().flatten()).filter_map(|v|v.as_str().or_else(||v["name"].as_str())).map(|s|s.chars().take(64).collect::<String>()).filter(|s|!s.is_empty()).take(32).collect();
    let status=text(&src["status"],64);
    let format=text(src.get("format").filter(|v|v.is_string()).or_else(||src.get("type")).unwrap_or(&Value::Null),32);
    Ok(Listing { session: Uuid::new_v4().simple().to_string(), url: url.to_string(), title: if title.is_empty() { "Untitled".into() } else { title },
        grabber: if grabber.is_empty() { url.host_str().unwrap_or("Source").into() } else { grabber },
        chapters: rows, languages: src["languages"].clone(), truncated: chapters.len() > MAX_CHAPTERS, genres, status, format })
}
fn selected_release<'a>(source: &'a Listing, key: &str) -> Result<&'a Chapter> {
    let row = source.chapters.iter().find(|c| c.key == key && !c.locked && !c.unnumbered && c.number.is_some()).ok_or("This release is unavailable, locked, or does not have a chapter number.")?;
    if !language_ok(&row.language) { return Err("Unsupported source language.".into()); }
    let group = row.groups.first().map_or("",String::as_str);
    if group.starts_with('-') || group.chars().any(|c| c.is_control()) { return Err("Unsupported group name.".into()); }
    let matches = source.chapters.iter().filter(|c| c.number == row.number && (row.language.is_empty() || c.language == row.language) && (group.is_empty() || c.groups.iter().any(|g| g == group))).count();
    if matches != 1 { return Err("Multiple releases match the same language/group. Filter the source and reload before downloading.".into()); }
    Ok(row)
}
fn download_args(row: &Chapter, url: &Url, output: &str) -> Result<Vec<String>> {
    let mut a = vec!["--format".into(),"cbz".into(),"--output-dir".into(),output.into(),"--concurrency".into(),"1".into(),"--concurrency-pages".into(),"3".into()];
    if !row.language.is_empty() { a.extend(["--language".into(),row.language.clone()]); }
    if let Some(group) = row.groups.first() { a.extend(["--scanlator".into(),group.clone()]); }
    a.extend([url.to_string(),row.number.clone().ok_or("Missing chapter number.")?]);
    Ok(a)
}
fn collect_cbz(dir: &Path, depth: usize, out: &mut Vec<PathBuf>) -> Result<()> {
    if depth > 12 { return Err("Unexpected output directory nesting.".into()); }
    for item in fs::read_dir(dir).map_err(io_error)? {
        let entry = item.map_err(io_error)?; let ty = entry.file_type().map_err(io_error)?;
        if ty.is_symlink() { continue; }
        if ty.is_dir() { collect_cbz(&entry.path(), depth+1, out)?; }
        else if ty.is_file() && entry.path().extension().and_then(|s|s.to_str()).is_some_and(|s|s.eq_ignore_ascii_case("cbz")) { out.push(entry.path()); }
        if out.len()>1 { break; }
    }
    Ok(())
}
fn icon_mime(b: &[u8]) -> Option<&'static str> {
    if b.starts_with(b"\x00\x00\x01\x00") { Some("image/x-icon") }
    else if b.starts_with(b"\x89PNG\r\n\x1a\n") { Some("image/png") }
    else if b.starts_with(b"GIF8") { Some("image/gif") }
    else if b.starts_with(b"\xff\xd8") { Some("image/jpeg") }
    else if b.starts_with(b"RIFF") && b.get(8..12)==Some(&b"WEBP"[..]) { Some("image/webp") }
    else { None }
}
fn parse_catalog(raw:&Value, offset:i64) -> Result<Value> {
    let data = raw["data"].as_array().ok_or("Unexpected catalogue response.")?;
    let mut items = Vec::new();
    for item in data.iter().take(24) {
        let id = item["id"].as_str().unwrap_or("");
        if Uuid::parse_str(id).is_err() || id.len()!=36 { continue; }
        let a = &item["attributes"];
        let titles = a["title"].as_object();
        let title = titles.and_then(|t|t.get("en").or_else(||t.values().next())).map(|v|text(v,300)).filter(|s|!s.is_empty()).unwrap_or_else(||"Untitled".into());
        let cover = item["relationships"].as_array().into_iter().flatten().find(|r|r["type"]=="cover_art").and_then(|r|r["attributes"]["fileName"].as_str()).filter(|f|!f.is_empty()&&f.len()<160&&f.bytes().all(|b|b.is_ascii_alphanumeric()||b==b'.'||b==b'-'||b==b'_')).map(|f|format!("https://uploads.mangadex.org/covers/{id}/{f}.256.jpg"));
        let languages:Vec<&str>=a["availableTranslatedLanguages"].as_array().into_iter().flatten().filter_map(Value::as_str).filter(|l|l.len()<=24).collect();
        let genres:Vec<String>=a["tags"].as_array().into_iter().flatten().filter(|t| matches!(t["attributes"]["group"].as_str(), Some("genre")|Some("theme"))).map(|t|text(&t["attributes"]["name"]["en"],64)).filter(|t|!t.is_empty()).take(32).collect();
        items.push(json!({"title":title, "cover":cover, "languages":languages,"genres":genres, "originalLanguage":a["originalLanguage"], "description":text(&a["description"]["en"],230),
            "year":a["year"],"status":a["status"],"url":format!("https://mangadex.org/title/{id}")}));
    }
    Ok(json!({"items":items,"offset":offset,"total":raw["total"].as_u64().unwrap_or(0).min(10000),"limit":24}))
}

#[cfg(test)]
mod tests {
    use super::*;
    fn fixture() -> Listing {
        parse_listing(&json!({"title":"Demo","grabber":"Fixture","chapters":[
            {"number":"002.100","language":"en","group":"A","groups":["A"],"volume":1},
            {"number":2.1,"language":"ja","group":"A","groups":["A"]},
            {"number":3,"locked":true}, {"title":"Bonus","unnumbered":true}
        ], "languages":{"values":["en","ja"],"all":true}}), &Url::parse("https://example.org/title/demo").unwrap(),"").unwrap()
    }
    #[test] fn numbers_and_filters() {
        let l=fixture(); assert_eq!(l.chapters.len(),4); assert_eq!(l.chapters[0].number.as_deref(),Some("2.1"));
        assert!(selected_release(&l,&l.chapters[0].key).is_ok());
        assert!(selected_release(&l,&l.chapters[2].key).is_err());
        assert!(selected_release(&l,&l.chapters[3].key).is_err()); assert!(selected_release(&l,"fake").is_err());
        let args=download_args(&l.chapters[0],&Url::parse(&l.url).unwrap(),"C:/temporary").unwrap();
        assert_eq!(args.last().unwrap(),"2.1"); assert!(args.windows(2).any(|x|x[0]=="--language" && x[1]=="en"));
        assert!(args.windows(2).any(|x|x[0]=="--scanlator" && x[1]=="A"));
    }
    #[test] fn duplicate_releases_and_bad_numbers() {
        let mut l=fixture(); let mut c=l.chapters[0].clone(); c.key="duplicate".into(); l.chapters.push(c);
        assert!(selected_release(&l,&l.chapters[0].key).is_err());
        for v in [json!("-1"),json!("1e3"),json!("all"),json!(true),json!("1.2.3")] { assert!(numeric(&v).is_none()); }
    }
    #[test] fn public_url_gate() {
        for u in ["http://localhost/", "http://127.0.0.1/", "http://192.168.1.8/", "http://169.254.169.254", "http://[::1]/", "file:///C:/Windows", "https://user:pass@example.com", "https://example.com:8080","https://x.internal"] {
            assert!(public_web_url(u).is_err(),"{u}");
        }
        assert!(public_web_url("https://mangadex.org/title/123").is_ok());
    }
    #[test] fn icon_types() { assert_eq!(icon_mime(b"\x89PNG\r\n\x1a\n"),Some("image/png")); assert_eq!(icon_mime(b"<svg>"),None); }
    #[test] fn catalog_genres_are_explicit_and_bounded() {
        let j=json!({"total":1,"data":[{"id":"a9ac0295-0e9a-4965-a2e7-edfdcf81681f","attributes":{"title":{"en":"Demo"},"status":"ongoing","tags":[{"attributes":{"group":"genre","name":{"en":"Action"}}},{"attributes":{"group":"theme","name":{"en":"Adventure"}}},{"attributes":{"group":"format","name":{"en":"Long Strip"}}}]}}]});
        let v=parse_catalog(&j,0).unwrap();assert_eq!(v["items"][0]["genres"],json!(["Action","Adventure"]));assert_eq!(v["items"][0]["status"],"ongoing");
    }
    #[test] fn invalid_catalog_ids_ignored() {
        let j=json!({"total":2,"data":[{"id":"not-an-id"},{"id":"a9ac0295-0e9a-4965-a2e7-edfdcf81681f","attributes":{"title":{"en":"Demo"},"description":{"en":"Hello"}}}]});
        let v=parse_catalog(&j,0).unwrap();assert_eq!(v["items"].as_array().unwrap().len(),1);
    }
}
