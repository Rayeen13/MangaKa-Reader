# MangaKa Reader — portable desktop data

The desktop app creates and manages the following structure beside MangaKa-Reader.exe.
The browser/PWA does not use this folder.

- library/ — saved-series references, preferences, site configuration and reading history JSON.
- offline-library/ — individual series directories with stable IDs, series.json, chapter directories, chapter.json and original/color image pages.
- bookmarks/ — bookmarks.json with series IDs, manga names, source, chapter IDs, languages, editions, saved page numbers (zero-based), and saved dates.
- .incoming/ — temporary page staging during imports.
- .library.lock — prevents concurrent writes from two desktop processes.

Use the in-app Import action to add folders, CBZ/CBR/CB7/CBT/ZIP/RAR/7Z/TAR, PDF, image-based EPUB, and images. Imported archive images keep their existing encodings; PDF pages are rendered into images. Archives are not duplicated in this managed folder. Back up your original archives separately.

Close MangaKa before copying or moving this whole folder. Launch the app from the new location to read the backed-up metadata and pages. Do not manually rename IDs or edit record files while the app is running. Arbitrary loose folders copied here are not auto-indexed: import them through the app. Use Delete manga to delete an entire series and its related records, or Import > Replace to replace chapters.
