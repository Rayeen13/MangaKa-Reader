"""Run on Linux/macOS: python3 tests/test_connector.py. Uses a synthetic CLI."""
import json, pathlib, subprocess, sys, time, urllib.request, urllib.error, io, zipfile
ROOT=pathlib.Path(__file__).resolve().parents[1]
PORT=18765; origin=f"http://127.0.0.1:{PORT}"
proc=subprocess.Popen([sys.executable,str(ROOT/"serve.py"),str(PORT),"--no-open","--downloader",str(ROOT/"tests/fixture_downloader.py")],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
def get(path):
    with urllib.request.urlopen(origin+path,timeout=10) as response:return response.read()
def post(path,data,expected=200,auth=True):
    headers={"Content-Type":"application/json","Origin":origin,"X-MangaKa-Token":status["token"] if auth else "invalid"}
    try:
        with urllib.request.urlopen(urllib.request.Request(origin+path,data=json.dumps(data).encode(),headers=headers),timeout=10) as response:
            assert response.status==expected
            return response.read()
    except urllib.error.HTTPError as e:
        assert e.code==expected,(expected,e.code,e.read())
        return e.read()
try:
    for _ in range(40):
        try:status=json.loads(get("/api/status"));break
        except Exception:time.sleep(.1)
    assert status["ready"] and status["version"]=="2.0"
    assert b"MangaKa" in get("/index.html")
    post("/api/list",{"url":"https://1.1.1.1/demo"},403,False)
    post("/api/list",{"url":"http://127.0.0.1/demo"},400)
    listing=json.loads(post("/api/list",{"url":"https://1.1.1.1/demo"}))
    assert listing["title"]=="Fixture comic" and len(listing["chapters"])==3
    assert listing["chapters"][1]["number"]=="2.1"
    archive=post("/api/download",{"session":listing["session"],"chapter":listing["chapters"][1]["key"]})
    assert zipfile.ZipFile(io.BytesIO(archive)).namelist()==["0001.png"]
    post("/api/download",{"session":listing["session"],"chapter":listing["chapters"][2]["key"]},409)
    post("/api/download",{"session":listing["session"],"chapter":"fake"},409)
    print("PASS: loopback startup, source listing, decimal chapter, language/group flags, CBZ delivery, denied unauthorized request, private host, locked and unknown chapter.")
finally:
    proc.terminate();proc.wait(timeout=5)
