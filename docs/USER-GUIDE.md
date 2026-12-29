# MangaKa user and developer guide

[Return to README](../README.md) · [Release history](RELEASE-HISTORY.md)

## Online workspace

1. Choose Online → Sources. The Enabled list starts with MangaDex and ArenaScan. All sources lists the repository-derived directory. Enable/disable, search, add/edit/delete custom source links; no mass prefetching.
2. Click a source card to open the actual website in the desktop browser. Browse or search the site normally, then open a series or chapter page. The MangaKa toolbar and page overlay offer **Read in MangaKa**, **Add to Library**, and **Download**. Recognized title cards also gain injected actions for that specific title; unsupported layouts retain the toolbar. The controls pass the current URL to the local downloader, never the remote site's JavaScript.
3. The chapter list supports source language/group filtering, an available-language reload, format choice, read/cache, and individual downloads. The Download menu offers chapter selection, numerical range, volume selection where the source supplies volume metadata, and all filtered eligible chapters.
4. Saved series retain links. Downloaded chapters enter the SAME offline library, keyed by source domain and title/URL. The source domain and cached favicon (where obtainable; initials otherwise) distinguish copies. Series → Series settings → Remove series permanently removes only that source copy, its cached chapters, bookmarks, saved link and local reading history.
5. Find titles uses MangaDex's public catalogue; Search web uses a regular web search, optionally scoped to an enabled site. Popular titles uses the catalogue's public follow-count order, not fabricated live trends. Recent websites, saved series, bookmarks, recently read and most-read (local opens) are available in their relevant workspaces.

The source directory was generated from the upstream v29.0.0 README's 606 rows; 490 non-explicitly-marked-adult entries are included, as a static directory, not an independently verified live service. Sites may move, go down, or fail. The downloader CLI lists chapters for series URLs; it does not supply a universal catalogue/search API for every supported site. No universal cross-site title indexing, fake rankings, CAPTCHA bypass, or locked chapter handling is included. Download only material you are authorized to access and save. Use file imports if a site is unavailable.

The browser connector binds to loopback only, uses a per-session token and same-origin checks, and invokes the CLI without a command shell. The desktop connector uses Rust IPC and a separate guest webview with no native-command grants. Unsolicited pop-ups, permission prompts and website-native downloads are denied. User-initiated new-tab links can open logical tabs; only one guest webview is active at a time. Website dialogs are suppressed and local confirmations are rendered by MangaKa. It is not a hardened general-purpose security browser; only visit sources you trust. Do not publicly expose the connector. The app does not require signing in and does not share your reading library with websites.

## Reusable source

- `source-project/source/themes.css` — 9 additional token palettes (12 total with the original Graphite, Light and Sepia), reusable in Tailwind projects.
- `source-project/source/workspace.css` — reusable navigation, cards, badges, responsive shell, activity and source styles.
- `source-project/source/workspace.js` — workspace components, header/navigation, theme registry.
- `source-project/source/collections.js` — bookmarks, local reading activity, and website recents.
- `source-project/source/online.js` — online views, source management, catalogue and downloader adapter.
- `source-project/source/app.js` — established offline archive importer, library, and page reader.
- `source-project/source/sources.json` — source metadata from the upstream README.
- `desktop/` — Tauri 2 Rust backend, isolated guest add-on, native IPC adapter, reusable collection components and CSS. `desktop/prepare.cjs` generates an ignored desktop frontend without touching the browser/PWA build; run it before standalone frontend tests. Cargo also invokes it during native builds.
- `serve.py` — local HTTP/CLI bridge. `tests/test_connector.py` — synthetic connector integration test.
- Run `npm ci && npm run build` inside source-project, then copy public/index.html, public/sw.js and public/manifest.webmanifest into the app root. No CDN needed at runtime.

The existing IndexedDB name and browser storage keys are retained so a previous localhost library can be reused in the **same browser profile and origin**. The Tauri desktop edition uses separate disk-backed storage, so existing Chrome/Opera/Edge or Electron libraries do not automatically migrate; re-import original archives into Tauri. Keep your archive backups.

## Offline reader reference

## Quick start

1. Extract the whole ZIP into a folder.
2. Open **index.html** in a modern browser (Chrome, Edge or Firefox recommended).
3. Choose **Import**, select one or more archives, and give the collection a title, default language and reading format.
4. Click **Import to library**. In browser mode all available chapters are cached in IndexedDB on that browser origin. In desktop mode they are written to mangas/offline-library.
5. Open the series and read.

All CSS, ZIP handling, RAR/7z/TAR extraction and PDF rendering code are embedded in the index. Direct file mode has no network dependencies. The manifest and icon files are for installable PWA mode.

### Import formats

- ZIP, CBZ (including ZIPs containing chapter folders and nested archives)
- CBR, RAR (unencrypted RAR v4/v5 are supported by the included libarchive engine)
- CB7, 7Z; CBT, TAR, TAR.GZ, TGZ
- image-based EPUB (reads embedded images in spine order when possible, otherwise uses image filename order)
- PDF (renders each page locally into an image, including text; does not preserve selectable PDF text)
- PNG, JPG/JPEG, WebP, GIF, AVIF and BMP images, and folders of images
- previously made Chapter-29 Color-Reader ZIP (recognizes its embedded, JSON-only page manifest without running the old HTML)

Password-protected or DRM-restricted archives/books are not supported. Browser-native image decoding capabilities vary. A text-only EPUB belongs in an EPUB reader rather than MangaKa. Some browsers do not support the directory picker; select its images or ZIP the folder instead.

## Language organization

Keep one series per import or select an existing collection from the Import dialog. The default language applies to every chapter without a recognized language folder. You can import a second ZIP with a different default language into the same collection.

For automatic detection, structure the archive like:

    Series Name/
      English/
        Chapter 1/
          001.webp
          002.webp
        Chapter 2.cbz
      Japanese/
        Chapter 1/
          001.png
        Chapter 2.cbz

Language folders can use names or codes, e.g. English/en, Japanese/ja, Hindi/hi, Urdu/ur, Arabic/ar. The picker also supports a custom language name. Matching chapter numbers, including decimals, allow switching translations from inside the reader. If the target language has no matching chapter, MangaKa stays on the current chapter and tells you. This switches imported editions; it does not translate the pages itself.

Optional paired editions in chapter folders:

    English/
      Chapter 1/
        original/
          001.png
        colored/
          001.png

If you import original and colored together, the reader offers an edition switch. Replacing an existing chapter overwrites that chapter's stored editions; by default existing chapter/language matches are skipped.

## Reader controls

- Reading modes: Single page, Double page, Vertical and Webtoon (gapless).
- RTL/LTR direction, first-page standalone spread, width, fit, brightness, spacing, immersive and browser fullscreen.
- Tap the side of a single or double page to navigate; tap the center to hide/show chrome. Touch swipes work in paged mode. In scroll mode, read vertically.
- Left/Right arrows follow reading direction; Home/End jump to beginning/end; F fullscreen.
- Chapter and language selectors are available while reading; page progress is automatically saved per chapter and language.
- Graphite, Light, and Sepia interface themes; searchable library, list/grid views, local storage management.

## Install as an app / PWA

**The important distinction:** opening index.html directly is offline, but browsers do not reliably permit service workers or PWA installation on file:// URLs. Use an HTTPS origin or localhost for a true installed PWA. A browser may also disable persistent local storage in direct-file mode; MangaKa will display a session-only warning if IndexedDB is unavailable.

**Windows** (Python installed): double-click Start-MangaKa.bat, or run python serve.py. It opens http://localhost:8765/index.html. Install through the browser's address bar or menu. After the service worker caches MangaKa, its app shell works without the server being online; keeping the server available is still useful for first launch and updates.

**Android:** for reliable PWA installation, host the root app files together on an HTTPS static site (index.html, sw.js, manifest.webmanifest and icons/). Open the HTTPS address in Chrome, then use Install app / Add to Home screen. Once the shell has loaded and cached successfully, it works offline and imported pages stay on the phone. Direct file opening may work with a capable browser, but Android file viewers are not guaranteed to execute JavaScript or support archives and storage.

Your local-file library, localhost library and HTTPS library are separate browser origins. Import the files on each device/origin you want to use. The app requests persistent storage where supported, but you can always lose cached data by clearing browser storage. Keep the original archives as backups. A large library is limited by the device/browser storage quota.

## Developer source

The source-project folder has the Tailwind input, HTML template, app JavaScript, build script, dependency versions and test scripts. To build:

    cd source-project
    npm ci
    npm run build

Output is generated in source-project/public/. The ready-to-use root index is already compiled; no Node.js installation is needed for normal reading.

## Compatibility and test scope

The original v1 offline reader was tested with Chromium desktop and mobile-sized direct-file contexts:
- ZIP containing nested CBZs and English/Japanese chapters
- decimal chapter names, on-the-fly language selection, reading modes and offline shell reload
- CBR/RAR4, CB7/7z, CBT/TAR, EPUB, and PDF fixtures
- folder import and paired original/color editions, language switching
- IndexedDB persistence

Current GitHub Actions validate Chromium archive imports and offline reload, and the real Windows Tauri/WebView2 GUI using controlled synthetic connector fixtures. Live third-party source reliability is not guaranteed. The Chromium mobile viewport is not a physical Android device; iOS/Safari and device-specific storage/install behavior have not been fully tested. Large archives, malformed books, and image codec support vary. The app uses defensive per-import page/entry/expanded-size limits and may ask for smaller batches.

For developer browser tests, install Playwright separately, provide a compatible Chromium binary via CHROMIUM_PATH, and run the test scripts after building. The included synthetic fixtures are for tests only.

## Collection dashboard (beta)

Open **Offline → Dashboard**. Reading progress shows the number of distinct
local series, all downloaded chapters read, partly read, and not started.
A completed publication can still be unread, and an ongoing publication can
have every currently downloaded chapter read. The two classifications are separate.

Select a format or publication status to open the filtered collection. In
**Categories**, select any category to include every series tagged with it;
turn on **Only this genre** for titles with that single tag. Uncategorized and
unknown counts are intentional. Edit an imported series via its **Series**
dialog; new imports also accept comma-separated categories and publication status.
The desktop dashboard can switch to saved online series independently, including
manual metadata editing in the saved series' Updates dialog.

On new online saves/downloads, MangaKa uses explicitly provided catalogue and
connector metadata, or bounded genre/status/type labels from the clicked card.
It does not send the content to a classifier, scan unrelated pages, or
automatically retag existing entries. Missing labels remain unknown; duplicate
saves do not replace metadata. A manual edit is the way to classify an existing series.

**Settings → Privacy & reading statistics** enables the optional local graph.
It is off initially. Active reading is estimated in the focused visible reader,
excluding idle periods after two minutes; a chapter reaching its end counts
once per local date, with a short dwell for single-spread chapters. Charts show
7 or 30 days, with up to 365 days retained while recording. Disable to stop
recording; Clear reading statistics deletes the aggregate history without
removing library files, bookmarks, or normal chapter progress. The desktop
stores the aggregate in its local manga library and the hosted PWA uses local
browser storage. No data is sent to MangaKa servers.
