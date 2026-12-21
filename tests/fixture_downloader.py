#!/usr/bin/env python3
"""Synthetic CLI, not a website scraper. Used for local integration testing."""
import base64, json, pathlib, sys, zipfile
args=sys.argv[1:]
if "list" in args:
    print(json.dumps({"title":"Fixture comic","grabber":"Test","chapters":[{"id":"1","number":1,"language":"en","group":"Test group","groups":["Test group"],"volume":"1"},{"id":"2","number":2.1,"language":"en","group":"Test group","groups":["Test group"],"volume":"1"},{"id":"3","number":3,"language":"ja","groups":["Test group"],"volume":"2","locked":True}],"languages":{"values":["en","ja"],"all":True}}))
else:
    out=pathlib.Path(args[args.index("--output-dir")+1])
    assert "--format" in args and "cbz" in args and "--language" in args and "--scanlator" in args
    with zipfile.ZipFile(out/"Chapter.cbz","w") as z:
        z.writestr("0001.png",base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jMScAAAAASUVORK5CYII="))
