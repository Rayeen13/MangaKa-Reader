# Embedded browser extensions
MangaKa includes the official, unmodified uBlock Origin Lite (Manifest V3), version 2026.1218.1630. Modern Chromium/WebView2 supports Manifest V3; traditional uBlock Origin (Manifest V2) is not guaranteed to work. Lite is from the same maintainers.

Upstream source and license: https://github.com/uBlockOrigin/uBOL-home and https://github.com/gorhill/uBlock
Official packaged release: https://github.com/uBlockOrigin/uBOL-home/releases/tag/2026.1218.1630
Original zip SHA-256: 2d2e82a714af645f79a7701dc145f4a0bbf75f966df007bc3830b123f62b14c7
The extension directory is an unmodified extraction of that archive. Retain all upstream notices.

MangaKa-Privacy supplements uBO Lite with a small declarative network blocklist and privacy preference headers. Guest extensions are enabled only in the remote-site webview profile. DNT/GPC express a preference; they do not ensure every site honors it. Neither extension guarantees total tracker blocking, fingerprinting protection, or ad elimination.

WebView2 extensions are installed through Tauri/Wry using its unpacked extension directory. Windows runtime support is necessary. If the browser-extension setup fails, the app does not silently report that filters are active.
