# MangaKa Reader 2.1.0-beta.1 — desktop/PWA stability update

This is the next beta version of the existing Tauri edition. It is an in-place upgrade and retains your existing library.

1. Close MangaKa Reader completely.
2. Copy the updated source distribution into the EXISTING MangaKa-Reader directory (the directory that contains Build-MangaKa-Desktop.bat, desktop, index.html, manga-downloader.exe and mangas). Allow replacement of matching files.
3. Run Build-MangaKa-Desktop.bat. This recompiles changed Rust code and downloads the small additional rfd picker dependency if needed. Do not use Start to rebuild, because it intentionally reuses the existing executable.
4. Start MangaKa-Reader.exe or Start-MangaKa-Desktop.bat.

The update does not contain mangas/, manga-downloader.exe, Cargo.lock, the Cargo target directory, node_modules or MangaKa-Reader.exe. Your manga storage, reading/bookmarks, CLI, Rust build cache and current executable are not overwritten by extraction. Back up the mangas folder before major updates. For PWA deployment copy the changed root index.html and sw.js to the same hosting origin, then reopen/reload the PWA online; the service worker refreshes the shell without deleting IndexedDB.

## Changes

- Native Windows folder/file picker reads selected files using opaque, session-only Rust file handles. It supports recursively nested CBZ archives and image folders instead of relying on WebView2 HTML directory upload. Size/entry/depth limits remain.
- Numeric chapter order (including decimal numbers), zero padding, chapter filename detection, legacy labels, and ComicInfo.xml Number fallback for CBZ. CBZ chapter identity comes from the archive name rather than accidental internal chapter folders; normal page names retain natural sort.
- Official uBlock Origin Lite 2026.1218.1630 (Manifest V3) included, unmodified, plus MangaKa's own conservative network filter and DNT/GPC preference signals. See desktop/UBLOCK-NOTICE.md. This is not the full Manifest V2 uBlock Origin, and no tool guarantees zero ads or tracking. Only guest webviews get extensions.
- Website alerts/confirm/prompt and beforeunload dialogs suppressed at document start, with WebView2 native dialog rendering disabled. Website permission prompts/downloads and unsolicited popups remain denied.
- Injected Add to library and Download actions on recognized title-card links, including MangaDex title URLs. Dynamic pages are rescanned. Different sites use different DOM layouts, so unsupported websites still have the original toolbar actions.
- Card action links refer to that exact series. A trusted local MangaKa dialog replaces the blocking WebView2 native confirm; the guest is hidden while confirming and restored on cancellation.
- Links targeting a new tab (including MangaDex), modifier clicks, and user-activated scripted link opens can create logical in-app tabs. Cross-origin/scripted requests require app confirmation. Up to 12 tabs retain their URLs; a single active guest webview keeps memory usage lower. Switching tabs reloads the target, not its full previous page/scroll/history.
- Install app hidden in the Tauri desktop UI. Browser/PWA install actions hidden when running in installed display mode or after install event; if the browser later offers installation again, the recorded install marker is cleared.

## Verification

The Node tests passed for generated desktop JS, native picker binary handles/transport (mock), scrambled chapter ordering, decimal order, legacy labels, install visibility, correct card URL routing, cross-origin restrictions, tab routing and guest hide/restore. The official uBO Lite Chromium archive was downloaded from its upstream release and its SHA-256 matched the published digest.

Windows Tauri compilation, actual WebView2 extension loading, native folder picker and live websites still need to be verified on the user's Windows PC. No Rust compiler or usable Windows runtime was available here. If the previously imported chapters were merged under an incorrect title/chapter identity, re-import from your original archives into a fresh collection after testing; this update does not automatically rewrite or delete your existing library records.
