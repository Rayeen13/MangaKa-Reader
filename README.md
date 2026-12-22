# MangaKa Reader 2.5.0-beta.2

![Beta](https://img.shields.io/badge/status-beta-orange)
![License](https://img.shields.io/badge/original_code-MIT-blue)

**A single, local-first manga reader with Offline and Online workspaces.**

> **Desktop: 2.5.0-beta.2 · Browser/PWA: 2.1.0-beta.1.** Beta software. Keep your archives backed up. Native Windows and physical
> Android runtime validation is ongoing.

## Screenshots

![Offline workspace in the original Windows Tauri beta (cropped)](docs/screenshots/desktop-v2.0-workspace.webp)

Original v2.0 Windows prototype; the screenshot is cropped to show the workspace.

![Import dialog controls in the Windows v2.0 prototype (cropped)](docs/screenshots/desktop-v2.0-import-controls.webp)

Historical screenshot of the import picker area. Both screenshots are from the
original Windows beta; new 2.1 screenshots require a Windows runtime test.

## Quick start (Windows 11)

- **Offline only:** Extract the ZIP and open `index.html`. Import archives or folders. To install as a PWA, use the local launcher or host the app on HTTPS; a file URL does not support a service worker.
- **Full desktop experience (Tauri 2):** Install Rust/Cargo with the Windows MSVC toolchain, Visual Studio C++ Build Tools, Windows SDK, WebView2 and Node.js. Obtain the **command-line** (not GUI) version of [manga-downloader v29.0.0](https://github.com/elboletaire/manga-downloader/releases/tag/v29.0.0) and copy `manga-downloader.exe` beside the launchers (or add it to PATH). Double-click `Start-MangaKa-Desktop.bat`. On first launch Cargo builds the app; its first build requires internet and disk space for the Rust dependencies. Subsequent launches open `MangaKa-Reader.exe` directly. Use `Build-MangaKa-Desktop.bat` to rebuild. No Electron, Node.js, npm or Python runtime is required for the native desktop edition. The app uses your installed WebView2.
- The Windows executable is not included: run the build on the Windows machine. The native build was not compiled or executed in the preparation environment.
- **Desktop storage:** physical chapter image files and JSON metadata in `mangas/`, beside the launcher/executable. See `mangas/README.md`. The desktop app uses direct native IPC, not localhost.
- **Desktop layouts:** Cards, List, Grid and Fluid for the offline library, bookmarks and MangaDex catalogue. Search results show provider cover art and available translation languages where supplied. Online language filtering applies to the current catalogue result page. Source-specific chapter language selection is supported in the chapter list and reader. Other sites open in the embedded browser; the downloader has no universal catalogue API.
- **Browser experience:** `Start-MangaKa.bat` starts the same app at `http://localhost:8765/index.html` with the Python connector. Online catalogues and chapter downloading work here; websites open in normal browser tabs instead of the embedded view. The shell and already-cached chapter pages remain available offline.
- Android: offline import/reading and PWA on HTTPS. The embedded desktop browser and local Python/CLI connector are desktop features. An Android-hosted online connector would need a separately secured deployment; it is not included.

### Update from Git (Windows)

Close the desktop application. From an existing clone on the `main` branch,
run `Update-MangaKa-Desktop.bat`. This fast-forwards the local branch from
`origin/main` and rebuilds the executable; it never resets local work or
removes the private manga library. If the update reports a conflict, resolve
it before rebuilding. On its first use, run `git pull --ff-only origin main`
to download this launcher.

## What's new in 2.5.0-beta.2

- Eleven original, bundled SVG motifs for the existing theme families. Sakura blossoms, botanical ornaments, constellations, geometric lines, waves and other illustrations require no internet access.
- Choose **Plain**, **Header art** or **Illustrated** in desktop Settings or the optional welcome tour. Graphite Dark / Plain remains the default. The artwork preference is independent of light/dark switching and remains local.
- Decorations are restricted to the application chrome and workspace backgrounds, not manga pages or third-party website content. Print uses a clean layout.
- Browser/PWA remains unchanged.

## What's new in 2.5.0-beta.1

- Graphite Dark stays the default. All eleven theme families have paired light and dark appearances (22 choices); press U to switch within a pair.
- Optional first-launch tour, theme and page-fit setup, and a local profile with original illustrated avatars or a photo chosen from your device. Settings can replay the tour; existing collections are not interrupted.
- Profile photos are cropped and resized on-device; no upload or account is required. Reset profile removes the saved name and avatar.
- **Privacy:** MangaKa does not collect personal information, analytics or telemetry. Your library, reading history, bookmarks, preferences and profile remain on your device. Online websites, search providers and the external downloader may make requests under their own policies. Offline use requires no network.
- The onboarding and profile use platform-neutral web controls; Windows is the current native validation target. Linux/macOS and Tauri Android releases still require platform-specific integration and testing. Browser/PWA build remains unchanged in this release.

## What's new in 2.4.0-beta.3

- Exit the desktop reader with Escape; dialogs retain their normal Escape behavior.
- Reader shortcuts: W/A/S/D mirror arrows (only W/A in Vertical and Webtoon modes), T/B first/last page, J/L previous/next chapter, Space/Shift+Space scroll down/up, U switches a paired light/dark theme. RTL page direction is respected. Open Menu → Keyboard shortcuts → Print / Save as PDF for a print-only reference.
- Fix card injection scheduling and use an in-card overlay for positioned Owl Carousel slides without modifying slide dimensions. If a card has no controls, open its series page and use the browser toolbar. Custom sources are not automatically compatible with the downloader.

## What's new in 2.4.0-beta.2

- Reconcile website actions by actual card, eliminating duplicate controls for nested cover/title links while preserving separate occurrences.
- Compact shared portrait layouts (176px Cards, 152px Grid, 164px Fluid; 2:3 covers) for Popular titles, Find titles, saved series and offline collections.
- Persistent theme-accent highlight and checkmark for saved titles, with active bookmark states.
- Advisory language-aware chapter numbering gap warnings, automatic comparison of up to three matching enabled saved titles and optional website searches. Search results do not guarantee complete releases; nothing is replaced, removed or downloaded automatically.

## What's new in 2.4.0-beta.1

- End-of-chapter confirmation with optional remembered Yes/No per comic type. Reset in reader settings.
- Right-side chapter navigation displays the actual chapter label and its position within available chapters; unavailable directions are disabled.
- Online Read opens the current chapter in memory without adding its images to the offline library. Cached chapters retain their normal local progress. Uncached page bookmarks require downloading first.
- Saved-series Updates settings check new available chapter numbers per language while MangaKa is running. Metadata-only checking is the default; automatic downloads are opt-in per series and language. Existing releases establish the baseline, ambiguous releases are left for manual selection, and new badges clear when read. The desktop checks saved titles sequentially, one per minute; Check now requests an immediate check when the connector is idle.

## What's new in 2.3.0-beta.1

- Separate window fullscreen and immersive reader controls.
- Always-accessible LTR/RTL switch, short mode descriptions, and optional automatic chapter advance (off by default).
- Original and Color editions can coexist in the same local chapter. Select either from the chapter list or reader.
- For newly imported files, use explicit edition markers, e.g. `My Manga [Color] - Chapter 1.cbz` and `My Manga [Original] - Chapter 1.cbz`. Folder markers and the import edition selector also work. Unmarked pages default to Original; explicit internal edition folders take precedence. Matching uses collection, chapter number and language, not fuzzy title similarity.
- Choose an existing collection explicitly when importing a differently named edition. Replacing matching editions is opt-in and retains the other edition. Back up your library first.
- Automatic advance occurs when moving forward beyond the final page; in vertical modes, scroll/swipe further after reaching the bottom. It does not download missing chapters.

## What's new in 2.2.0-beta.2

- Align portrait cards at their cover tops, reserve up to three title lines, and reveal long titles using a theme-aware hover/focus tooltip.

## What's new in 2.2.0-beta.1

- Native queued thumbnails in catalogue, saved cards and downloaded series.
- Bounded portrait card sizes, including fluid layout, and shared control tokens.
- App-wide screen history: Back, Backspace and Alt+Left; site history is separate.
- Embedded browser adds forward, duplicate tab and per-site cosmetic hide/undo/reset tools.
- uBlock Origin Lite is still the bundled network blocker; MangaKa's own picker is not the original uBlock extension popup.

## What's new in 2.1.0-beta.7

- Saved online cards retain the source cover, cached as a small local thumbnail.
- Downloaded manga reuse the source cover; unavailable images retain the placeholder or first page.
- Re-save older references from a source card to populate missing art.

## What's new in 2.1.0-beta.6

- Select individual releases or all downloadable releases in the desktop chapter list, then Download selected. The chapter-wise dialog also has Select all. Cached, locked and unnumbered releases are excluded, and language/group filters limit selection. Desktop downloads stay sequential, including selections above 100 releases.

## What's new in 2.1.0-beta.5

- Return from desktop chapter selection to the same embedded browser tab without reloading the page. Normal Sources navigation remains available.

## What's new in 2.1.0-beta.4

- Generated desktop assets in `desktop/frontend/` are no longer tracked in Git.
  Rebuilds therefore cannot create merge conflicts on those files.
- The Cargo build script prepares the frontend from the tracked sources on
  clean checkouts and when its inputs change.
- Browser/PWA assets, bookmarks, libraries and the local downloader are
  unchanged.

If upgrading from beta.3 or earlier and Git reports modified generated frontend
files, preserve a backup if desired and restore **only** those generated files
before pulling. Never reset the entire repository or manga library:

    git restore --source=HEAD --staged --worktree -- desktop/frontend
    git pull --ff-only origin main
    ./Build-MangaKa-Desktop.bat

## What's new in 2.1.0-beta.3

- Windows native multi-file imports recover original long filenames rather
  than 8.3 aliases (such as `TH0CB7~1.CBZ`).
- For `Series 3.1 - Chapter 3.1.cbz`, the inferred collection is `Series`,
  and the chapter label is `Chapter 3.1`. Chapters are sorted numerically.
- Affected imports from older builds are kept as-is. Re-import the originals
  into a new collection, verify its title and chapter numbers, then delete
  the incorrect collection if desired.

## What's new in 2.1.0-beta.2

- Windows Git checkouts with CRLF line endings now prepare desktop assets
  correctly. The browser/PWA source remains unchanged.
- New one-click Git update and rebuild launcher.

## What's new in 2.1.0-beta.1

- Native file/folder picker, including directories of CBZ archives.
- Natural numeric chapter ordering, decimal chapters and ComicInfo.xml fallback.
- Embedded **uBlock Origin Lite** (Manifest V3) and supplementary privacy rules on supported Windows WebView2 runtimes.
- Non-blocking app-native confirmations, suppressed website dialogs and injected title-card actions.
- Logical in-app tabs for user-activated new-tab navigation, with a single active guest webview.
- Hide installation affordances in desktop and installed PWA mode.

See [the update guide](UPDATE.md) for installation and known limitations. The
connector protocol remains 2.0, independently of the application version.

## Online workspace

1. Choose Online → Sources. The Enabled list starts with MangaDex and ArenaScan. All sources lists the repository-derived directory. Enable/disable, search, add/edit/delete custom source links; no mass prefetching.
2. Click a source card to open the actual website in the desktop browser. Browse or search the site normally, then open a series or chapter page. The MangaKa toolbar and page overlay offer **Read in MangaKa**, **Add to Library**, and **Download**. Recognized title cards also gain injected actions for that specific title; unsupported layouts retain the toolbar. The controls pass the current URL to the local downloader, never the remote site's JavaScript.
3. The chapter list supports source language/group filtering, an available-language reload, format choice, read/cache, and individual downloads. The Download menu offers chapter selection, numerical range, volume selection where the source supplies volume metadata, and all filtered eligible chapters (up to 100).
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

For v2, the synthetic connector and source identity/cascade-deletion model tests have been run; live website access and the Tauri native GUI could not be tested in this execution environment. The Chromium mobile viewport is not a physical Android device; iOS/Safari and device-specific storage/install behavior have not been fully tested. Large archives, malformed books, and image codec support vary. The app uses defensive per-import page/entry/expanded-size limits and may ask for smaller batches.

For developer browser tests, install Playwright separately, provide a compatible Chromium binary via CHROMIUM_PATH, and run the test scripts after building. The included synthetic fixtures are for tests only.


## Credits and acknowledgements

- **[Riyan (Rayeen13)](https://github.com/Rayeen13)** — project creator,
  product direction, feature decisions, testing and maintainer.
- **[ChatGPT by OpenAI](https://chatgpt.com/)** — collaborative research and
  development, UI/UX design and refinement, feature planning, implementation
  and coding assistance, debugging, testing support, and documentation.
- **[Tauri](https://tauri.app/), [Wry](https://github.com/tauri-apps/wry),
  [Rust](https://www.rust-lang.org/)** and the Microsoft WebView2 team —
  lightweight native desktop foundation.
- **[Tailwind CSS](https://tailwindcss.com/)**, **[JSZip](https://stuk.github.io/jszip/)**,
  **[libarchive.js](https://github.com/nika-begiashvili/libarchivejs)**,
  **[libarchive](https://github.com/libarchive/libarchive)** and
  **[Mozilla PDF.js](https://mozilla.github.io/pdf.js/)** — styling and local
  archive/document reading.
- **[Òscar Casajuana Alonso (elboletaire)](https://github.com/elboletaire)** —
  [manga-downloader](https://github.com/elboletaire/manga-downloader), the optional
  upstream CLI and original supported-source directory.
- **[MangaDex](https://mangadex.org/)** — public catalogue data and API.
- **[uBlock Origin Lite](https://github.com/uBlockOrigin/uBOL-home)** by Raymond
  Hill (gorhill), its maintainers and the filter-list communities — default
  embedded ad/tracker blocking. The upstream extension is GPL-3.0 and retains
  its license; see [the extension notice](desktop/UBLOCK-NOTICE.md).
- **[rfd](https://github.com/PolyMeilex/rfd)** — native file and folder dialogs.
- Thanks to the maintainers of **Node.js, npm, Python, esbuild, Playwright**,
  Rust crates and all transitive dependencies, and the wider open-source community.

## License

MangaKa Reader's original code is released under the [MIT License](LICENSE).
Third-party components retain their own licenses; see
[Third-party notices](THIRD_PARTY_NOTICES.md) for links and detailed attribution.
No manga content or separately installed downloader executable is included.
See [Contributing](CONTRIBUTING.md) and the [Changelog](CHANGELOG.md).
