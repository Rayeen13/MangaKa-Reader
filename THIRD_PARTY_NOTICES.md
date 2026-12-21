# Third-party notices

MangaKa Reader's original source and documentation are MIT-licensed. Third-party
code and assets retain their own licenses; the root MIT license does not
relicense them.

| Project | Purpose | Upstream / license |
| --- | --- | --- |
| Tauri 2 and Wry | Native Rust application and isolated WebViews | [Tauri](https://github.com/tauri-apps/tauri), [Wry](https://github.com/tauri-apps/wry) (MIT or Apache-2.0) |
| Rust, Cargo | Native backend and build system | [Rust](https://www.rust-lang.org/) (MIT or Apache-2.0) |
| Microsoft Edge WebView2 | Windows system web runtime, installed separately | [WebView2](https://developer.microsoft.com/microsoft-edge/webview2/) (Microsoft terms) |
| Tailwind CSS | Styling and responsive utilities | [Tailwind Labs](https://github.com/tailwindlabs/tailwindcss), [MIT notice](Tailwind-LICENSE.txt) |
| JSZip | ZIP and CBZ archive processing | [JSZip](https://github.com/Stuk/jszip), [MIT/GPL-3.0 notice](JSZip-LICENSE.txt) (MIT option used) |
| libarchive.js / libarchive | RAR, 7z and TAR decoding using WebAssembly | [libarchive.js](https://github.com/nika-begiashvili/libarchivejs) ([MIT notice](libarchive-LICENSE.txt)); [libarchive](https://github.com/libarchive/libarchive) (BSD-style) |
| PDF.js | Local PDF page rendering | [Mozilla PDF.js](https://github.com/mozilla/pdf.js), [Apache-2.0 notice](PDFjs-LICENSE.txt) |
| esbuild | Development build tooling | [esbuild](https://github.com/evanw/esbuild) (MIT) |
| manga-downloader | Optional standalone CLI and source-directory metadata | [Òscar Casajuana Alonso / elboletaire](https://github.com/elboletaire/manga-downloader); upstream terms apply; executable is not distributed here |
| MangaDex | Public catalogue integration | [MangaDex](https://mangadex.org/), [API documentation](https://api.mangadex.org/docs/); service not part of MangaKa |
| Node.js/npm, Python | Build tooling and optional local browser connector | [Node.js](https://nodejs.org/), [npm](https://www.npmjs.com/), [Python](https://www.python.org/) |
| uBlock Origin Lite 2026.1218.1630 | Default guest ad/tracker filtering | [Upstream release](https://github.com/uBlockOrigin/uBOL-home/releases/tag/2026.1218.1630), [corresponding source tag](https://github.com/uBlockOrigin/uBOL-home/tree/2026.1218.1630), [GPL-3.0 license](desktop/browser-extensions/uBlock-Origin-Lite/LICENSE.txt) |
| rfd | Native file/folder picker | [rfd](https://github.com/PolyMeilex/rfd) (MIT) |
| Playwright | Optional browser integration tests | [Playwright](https://github.com/microsoft/playwright) (Apache-2.0) |

Direct Rust dependencies: [Serde/serde_json](https://github.com/serde-rs/serde),
[url](https://github.com/servo/rust-url), [uuid](https://github.com/uuid-rs/uuid),
[tempfile](https://github.com/Stebalien/tempfile),
[fs2](https://github.com/danburkert/fs2-rs),
[base64](https://github.com/marshallpierce/rust-base64),
[reqwest](https://github.com/seanmonstar/reqwest).
Transitive npm packages and their license metadata are listed in
[source-project/package-lock.json](source-project/package-lock.json).
Rust dependency declarations are in [Cargo.toml](desktop/src-tauri/Cargo.toml);
dependencies downloaded at build time retain their respective terms.

All external websites, trademarks, cover art and publications belong to their
respective owners. MangaKa does not distribute manga or the downloader binary
and is not affiliated with the services it connects to.

The upstream uBlock Origin Lite package, including its original rules and notices, is redistributed unmodified and separately licensed under GPL-3.0. See [desktop/UBLOCK-NOTICE.md](desktop/UBLOCK-NOTICE.md).
