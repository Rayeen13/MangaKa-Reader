"""MangaKa desktop bridge. Loopback only; no cross-origin API access."""
import argparse, base64, ipaddress, json, os, re, secrets, shutil, socket, subprocess, tempfile, threading, time, urllib.parse, urllib.request, webbrowser
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from decimal import Decimal, InvalidOperation

ROOT = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("port", type=int, nargs="?", default=8765)
parser.add_argument("--downloader", default=os.environ.get("MANGA_DOWNLOADER_EXE"))
parser.add_argument("--no-open", action="store_true")
args = parser.parse_args()
TOKEN = secrets.token_urlsafe(32)
MAX_ARCHIVE = 300 * 1024**2
LISTINGS = {}
LOCK = threading.Lock()
JOB = threading.Lock()

def executable():
    if args.downloader:
        p = Path(args.downloader).expanduser()
        return str(p.resolve()) if p.is_file() else shutil.which(args.downloader)
    for name in ("manga-downloader.exe", "manga-downloader"):
        p = ROOT / name
        if p.is_file(): return str(p)
    return shutil.which("manga-downloader")

class APIError(Exception):
    def __init__(self, message, status=400): super().__init__(message); self.status=status

def public_url(raw):
    if not isinstance(raw, str) or len(raw)>2000 or any(ord(c)<32 for c in raw):
        raise APIError("Enter a valid public series URL.")
    try:
        u=urllib.parse.urlsplit(raw)
        if u.scheme not in ("http","https") or not u.hostname or u.username or u.password or u.port not in (None,80,443):
            raise ValueError()
        addresses=socket.getaddrinfo(u.hostname, u.port or (443 if u.scheme=="https" else 80), type=socket.SOCK_STREAM)
        if not addresses or any(not ipaddress.ip_address(a[4][0]).is_global for a in addresses): raise ValueError()
    except (ValueError,OSError): raise APIError("Only publicly reachable HTTP(S) source URLs are supported.")
    return urllib.parse.urlunsplit((u.scheme,u.netloc,u.path,u.query,""))

def cli(argv, timeout):
    exe=executable()
    if not exe: raise APIError("CLI not found. Place manga-downloader.exe beside Start-MangaKa.bat or add it to PATH.",503)
    if not JOB.acquire(blocking=False): raise APIError("Another connector operation is running. Try again after it finishes.",409)
    try:
        # No shell or caller-supplied command flags. Never answer interactive prompts.
        with tempfile.TemporaryFile() as out, tempfile.TemporaryFile() as err:
            try:
                result=subprocess.run([exe,*argv], stdin=subprocess.DEVNULL, stdout=out, stderr=err, timeout=timeout, cwd=ROOT)
            except subprocess.TimeoutExpired: raise APIError("Source timed out. It may require a browser check; open the source normally and try again.",504)
            except OSError: raise APIError("Could not launch the downloader CLI.",503)
            if result.returncode:
                err.seek(0); detail=err.read(2000).decode("utf-8","replace").strip()
                raise APIError("Downloader failed. "+(detail[-500:] or "Check the source, version and connection."),502)
            if out.tell()>20*1024**2: raise APIError("Source response is too large.",502)
            out.seek(0); return out.read()
    finally: JOB.release()

def numeric(n):
    if isinstance(n,bool) or n is None: return None
    v=str(n)
    if not re.fullmatch(r"[0-9]{1,9}(\.[0-9]{1,9})?",v): return None
    try: return format(Decimal(v).normalize(),"f")
    except InvalidOperation: return None

def listing(data):
    url=public_url(data.get("url"))
    lang=data.get("language","")
    if not isinstance(lang,str) or (lang and not re.fullmatch(r"[A-Za-z0-9-]{1,24}",lang)):
        raise APIError("Invalid language filter.")
    flags=["--language",lang] if lang else []
    raw=cli(["list",url,"--json",*flags],120)
    try: src=json.loads(raw)
    except (ValueError,UnicodeError): raise APIError("Expected JSON from the CLI. Install a current release with the list --json command.",502)
    if not isinstance(src,dict) or not isinstance(src.get("chapters"),list): raise APIError("Unexpected metadata from source.",502)
    rows=[]
    for c in src["chapters"][:25000]:
        if not isinstance(c,dict): continue
        num=numeric(c.get("number"))
        groups=c.get("groups") if isinstance(c.get("groups"),list) else []
        groups=[x[:250] for x in groups if isinstance(x,str) and x]
        row={"key":secrets.token_hex(10),"number":num,"title":str(c.get("title") or "")[:300],"language":str(c.get("language") or (lang if lang!="all" else ""))[:24],"group":str(c.get("group") or "")[:250],"groups":groups,"volume":str(c.get("volume") or "")[:40],"locked":bool(c.get("locked")),"unnumbered":bool(c.get("unnumbered")) or num is None}
        rows.append(row)
    result={"session":secrets.token_urlsafe(24),"url":url,"title":str(src.get("title") or "Untitled")[:300],"grabber":str(src.get("grabber") or urllib.parse.urlsplit(url).hostname)[:100],"chapters":rows,"languages":src.get("languages"),"truncated":len(src["chapters"])>25000}
    with LOCK:
        for k in list(LISTINGS):
            if time.monotonic()-LISTINGS[k][0]>3600: del LISTINGS[k]
        while len(LISTINGS)>=20: LISTINGS.pop(next(iter(LISTINGS)))
        LISTINGS[result["session"]]=(time.monotonic(),result)
    return result

def download(data):
    session=data.get("session")
    if not isinstance(session,str): raise APIError("Reload the series first.")
    with LOCK: listing_data=LISTINGS.get(session)
    if not listing_data or time.monotonic()-listing_data[0]>3600: raise APIError("Listing expired. Reload the series first.",409)
    source=listing_data[1]; rid=data.get("chapter")
    row=next((c for c in source["chapters"] if c["key"]==rid),None)
    if not row or row["locked"] or row["unnumbered"]: raise APIError("This release is unavailable, locked, or does not have a chapter number.",409)
    url=public_url(source["url"])
    # Filter only against an actual listed release, not arbitrary client input.
    lang=row["language"]
    if lang and not re.fullmatch(r"[A-Za-z0-9-]{1,24}",lang): raise APIError("Unsupported source language.")
    group=row["groups"][0] if row["groups"] else ""
    if group.startswith("-"): raise APIError("Unsupported group name.")
    same=[c for c in source["chapters"] if c["number"]==row["number"] and (not lang or c["language"]==lang) and (not group or group in c["groups"])]
    if len(same)!=1: raise APIError("Multiple releases match the same language/group. Filter the source and reload before downloading.",409)
    with tempfile.TemporaryDirectory(prefix="mangaka-") as temp:
        flags=["--format","cbz","--output-dir",temp,"--concurrency","1","--concurrency-pages","3"]
        if lang: flags+=["--language",lang]
        if group: flags+=["--scanlator",group]
        cli([*flags,url,row["number"]],300)
        files=[p for p in Path(temp).rglob("*.cbz") if p.is_file() and not p.is_symlink()]
        if len(files)!=1: raise APIError("Expected one chapter archive. Source returned "+str(len(files))+".",502)
        if files[0].stat().st_size>MAX_ARCHIVE: raise APIError("Chapter exceeds 300 MiB limit.",413)
        content=files[0].read_bytes()
        if not content.startswith(b"PK"): raise APIError("Source did not produce a valid CBZ archive.",502)
        return content

def favicon(data):
    session=data.get("session")
    with LOCK: found=LISTINGS.get(session) if isinstance(session,str) else None
    if not found: raise APIError("Reload the source first.",409)
    url=urllib.parse.urlsplit(found[1]["url"])
    target=public_url(urllib.parse.urlunsplit((url.scheme,url.netloc,"/favicon.ico","","")))
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self,*args,**kwargs): return None
    try:
        req=urllib.request.Request(target,headers={"User-Agent":"MangaKaReader/2.0","Accept":"image/*"})
        with urllib.request.build_opener(NoRedirect).open(req,timeout=5) as r: b=r.read(65537)
        if len(b)>65536: return {"icon":None}
        mime=("image/x-icon" if b.startswith(b"\x00\x00\x01\x00") else "image/png" if b.startswith(b"\x89PNG\r\n\x1a\n") else "image/gif" if b.startswith(b"GIF8") else "image/jpeg" if b.startswith(b"\xff\xd8") else "image/webp" if b.startswith(b"RIFF") and b[8:12]==b"WEBP" else None)
        return {"icon":"data:"+mime+";base64,"+base64.b64encode(b).decode() if mime else None}
    except Exception: return {"icon":None}

def catalog(data):
    # Explicit provider adapter. No generic website scraping or remote browser proxy.
    if data.get("source")!="mangadex": raise APIError("This source has no catalogue adapter yet.")
    title=data.get("query","")
    if not isinstance(title,str) or len(title)>150: raise APIError("Search query is too long.")
    try: offset=int(data.get("offset",0))
    except (TypeError,ValueError): raise APIError("Invalid page offset.")
    if offset<0 or offset>9950: raise APIError("Refine your search to see more results.")
    params={"limit":24,"offset":offset,"contentRating[]":["safe","suggestive"],"order[followedCount]":"desc"}
    if title.strip(): params["title"]=title.strip()
    u="https://api.mangadex.org/manga?"+urllib.parse.urlencode(params,doseq=True)
    try:
        req=urllib.request.Request(u,headers={"User-Agent":"MangaKaReader/2.0 (personal library)","Accept":"application/json"})
        with urllib.request.urlopen(req,timeout=25) as res: raw=json.loads(res.read(4*1024**2))
    except Exception: raise APIError("MangaDex catalogue is currently unavailable. Use a series URL instead.",502)
    results=[]
    for item in raw.get("data",[]):
        id=item.get("id","")
        if not re.fullmatch(r"[0-9a-f-]{36}",id): continue
        a=item.get("attributes",{}); titles=a.get("title") or {}; desc=a.get("description") or {}
        results.append({"title":titles.get("en") or next(iter(titles.values()),"Untitled"),"description":desc.get("en","")[:230],"year":a.get("year"),"status":a.get("status"),"url":"https://mangadex.org/title/"+id})
    return {"items":results,"offset":offset,"total":min(int(raw.get("total",0)),10000),"limit":24}

class Handler(SimpleHTTPRequestHandler):
    extensions_map={**SimpleHTTPRequestHandler.extensions_map,".webmanifest":"application/manifest+json"}
    def __init__(self,*a,**kw): super().__init__(*a,directory=str(ROOT),**kw)
    def host_ok(self): return self.headers.get("Host") in (f"localhost:{args.port}",f"127.0.0.1:{args.port}")
    def send_json(self, data, code=200):
        content=json.dumps(data,ensure_ascii=False).encode("utf-8"); self.send_response(code); self.send_header("Content-Type","application/json; charset=utf-8"); self.send_header("Content-Length",str(len(content))); self.send_header("Cache-Control","no-store"); self.send_header("X-Content-Type-Options","nosniff"); self.end_headers(); self.wfile.write(content)
    def do_GET(self):
        if not self.host_ok(): return self.send_error(403)
        path=urllib.parse.urlsplit(self.path).path
        if path=="/api/status":
            if self.headers.get("Sec-Fetch-Site")=="cross-site": return self.send_json({"error":"Cross-origin request denied."},403)
            return self.send_json({"ready":bool(executable()),"token":TOKEN,"version":"2.0","adapter":"manga-downloader CLI","catalogs":["mangadex"]})
        allowed={"/","/index.html","/sw.js","/manifest.webmanifest","/icons/icon-192.png","/icons/icon-512.png","/icons/maskable-512.png"}
        if path not in allowed: return self.send_error(404)
        return super().do_GET()
    def do_POST(self):
        if not self.host_ok() or self.headers.get("Origin") not in (f"http://localhost:{args.port}",f"http://127.0.0.1:{args.port}") or not secrets.compare_digest(self.headers.get("X-MangaKa-Token",""),TOKEN):
            return self.send_json({"error":"Local app authorization required."},403)
        try:
            length=int(self.headers.get("Content-Length","0"))
            if not 0<length<=10000: raise APIError("Invalid request body.",413)
            if self.headers.get("Content-Type","").split(";")[0]!="application/json": raise APIError("JSON required.")
            data=json.loads(self.rfile.read(length))
            if not isinstance(data,dict): raise APIError("Invalid body.")
            if self.path=="/api/list": return self.send_json(listing(data))
            if self.path=="/api/catalog": return self.send_json(catalog(data))
            if self.path=="/api/favicon": return self.send_json(favicon(data))
            if self.path=="/api/download":
                content=download(data); self.send_response(200); self.send_header("Content-Type","application/vnd.comicbook+zip"); self.send_header("Content-Length",str(len(content))); self.send_header("Cache-Control","no-store"); self.end_headers(); self.wfile.write(content); return
            raise APIError("Unknown API endpoint.",404)
        except APIError as e: self.send_json({"error":str(e)},e.status)
        except (ValueError,TypeError): self.send_json({"error":"Invalid request."},400)
        except (BrokenPipeError,ConnectionResetError): pass
        except Exception as e:
            print("Connector error:",repr(e),flush=True); self.send_json({"error":"Connector error. See the terminal for details."},500)

if __name__=="__main__":
    server=ThreadingHTTPServer(("127.0.0.1",args.port),Handler)
    url=f"http://localhost:{args.port}/index.html"
    print(f"MangaKa Reader | {url}\nDownloader: {executable() or 'not found (offline mode and catalogue remain available)'}\nPress Ctrl+C to stop.",flush=True)
    if not args.no_open: threading.Timer(.4,lambda:webbrowser.open(url)).start()
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally: server.server_close()
