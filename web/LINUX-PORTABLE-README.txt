MangaKa Reader — Linux x86_64 portable beta
Built on Ubuntu 24.04. Requires a graphical Linux desktop with GTK 3 and
WebKitGTK 4.1. Compatibility with older distributions is not yet verified.

1. Extract the entire tar.gz to a writable folder.
2. On Ubuntu 24.04, if runtime dependencies are absent:
   sudo apt install libgtk-3-0t64 libwebkit2gtk-4.1-0
3. Open a terminal in the extracted directory and run:
   ./MangaKa-Reader
4. Import local files or folders using the available browser file picker.
   No Rust, Node, Python, or downloader is needed for offline reading.

Native WebView2 extensions (including uBlock Origin Lite) and the Windows
native import picker are Windows-specific. Linux functionality is beta.
Optional online downloader: use a compatible upstream Linux CLI executable
named manga-downloader beside the app or on PATH, for authorized downloads only.
Keep a backup of your mangas/ folder, which lives beside the executable.
Compare the archive SHA-256 against the accompanying checksum.
No commercial manga is included. Third-party license notices are supplied.
