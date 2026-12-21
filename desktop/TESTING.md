# MangaKa Reader v2.0 — desktop migration checks

Executed while preparing the package:
- Browser index, manifest, service worker, Python connector and modular sources match the original browser build (excluding node_modules).
- Desktop generated JavaScript parsed with Node.
- `node desktop/tests/host-bridge-test.cjs`: passed mock native IPC binary-page/metadata ordering, state-write ordering and delete/download transport.
- `node source-project/tests/online-model-test.cjs`: passed source-specific identities, source name search and isolated cascade deletion.
- `python tests/test_connector.py`: passed original browser connector synthetic list/download and rejection cases.
- Generated desktop view-model checks: passed covers, translation language badges, bookmark layout and reader menu.

Not tested here: Windows Tauri compilation, WebView2 host/guest runtime, real native CLI requests and disk performance. No Rust toolchain or Windows GUI was available. Rust unit tests are included in the backend.

From the Git checkout, before running standalone frontend tests:

```sh
node desktop/prepare.cjs
node desktop/tests/prepare-line-endings-test.cjs
node desktop/tests/generated-frontend-test.cjs
node desktop/tests/import-order-test.cjs
node desktop/tests/host-bridge-test.cjs
node desktop/tests/browser-return-test.cjs
node desktop/tests/chapter-selection-test.cjs
```

The generated desktop assets are ignored by Git; this keeps updates clean.
Cargo also prepares them automatically before native compilation.

On Windows:
1. Run Build-MangaKa-Desktop.bat. On failure, retain the compiler output.
2. Run `cargo test --manifest-path desktop/src-tauri/Cargo.toml`.
3. Start the native executable. Import a small legal CBZ, CBR, PDF or folder with two languages. Confirm images appear in mangas/offline-library; close/reopen, verify chapter progress/bookmarks.
4. Import or download an authorized title from two different sources; confirm two separate IDs. Delete one and verify the other remains.
5. Try every layout, cover art, language switch, reader modes, chapter/page bookmarks, and all supported themes.
6. Check guest website navigation and local-only actions; repeat with the downloader missing or a source unavailable. From a scrolled browser page, use both the toolbar Download button and a card's Download button; close the selection dialog and use Back to browser. Confirm the same page, scroll position, active tab and browser history are retained, including after a listing error. Use Sources separately to verify the dashboard is still reachable.
7. Select individual chapters, then select/deselect all. Check the partial-selection state, current-language/group scope, cached/locked exclusions and selection counter. Repeat in the chapter-wise dialog and verify range and volume selectors.
8. Test the browser using Start-MangaKa.bat or index.html. Browser storage is independent.
