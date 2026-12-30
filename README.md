# MangaKa Reader

![Beta](https://img.shields.io/badge/status-beta-orange)
![QA](https://github.com/Rayeen13/MangaKa-Reader/actions/workflows/qa.yml/badge.svg)
![License](https://img.shields.io/badge/original_code-MIT-blue)

A lightweight, local-first manga, manhwa and comic reader. Import your own archives, read offline, and organize editions without an account or advertising.

**Desktop 2.6.0-beta.23 · Hosted offline PWA (beta) · Legacy local browser 2.1.0-beta.1**

The desktop embedded browser includes per-website visual filters (Allow adult content, Blur, Hide) and editable metadata categories and individual tags. Hide is the default and conceals unclassified media. This is a local cosmetic filter, not an image classifier or guaranteed workplace safety barrier; sites can mislabel or bypass cosmetic rules. The hosted offline PWA does not control external browser tabs. Filter preferences stay on this device; remote websites still receive ordinary browsing requests.

[Try the hosted PWA](https://rayeen13.github.io/MangaKa-Reader/) · [Desktop downloads](https://github.com/Rayeen13/MangaKa-Reader/releases) · [User guide](docs/USER-GUIDE.md) · [Changelog](CHANGELOG.md)

> Hosted URL becomes live after the repository owner enables GitHub Pages with the GitHub Actions source and a successful deployment. Portable beta assets for Windows and Linux are published only after Riyan approves the exact version and all required QA jobs pass.

## What it does

- Import CBZ, CBR, CB7, CBT, ZIP, RAR, 7z, TAR, image-based EPUB, PDF and image folders.
- Read in single, double, vertical or Webtoon mode; toggle RTL/LTR and resume where you left off.
- Manage language editions, chapter ordering and bookmarks locally.
- Personalize: 24 paired light/dark appearances and 12 original artwork families, including Liquid Glass; optional refractive material for any palette, with plain, header art or illustrated decoration.
- Desktop: offline disk library, flexible card layouts, optional local profile, keyboard navigation, authorized compatible online source access and downloads.

## Screenshots

[View the screenshot gallery](https://rayeen13.github.io/MangaKa-Reader/gallery.html) once Pages is deployed. The hosted workflow captures real populated Graphite and Sakura libraries and Single, Double and Webtoon modes using original procedural sample pages. [Screenshot workflow and artifacts](https://github.com/Rayeen13/MangaKa-Reader/actions/workflows/pages.yml).

The hosted reader includes **Try sample library**, a one-click optional collection generated on-device. No commercial manga is included. Historical v2.0 prototype captures remain in [docs/screenshots](docs/screenshots).

## Quick start

| Edition | Start here | Requirements |
|---|---|---|
| Hosted offline PWA | [Open the reader](https://rayeen13.github.io/MangaKa-Reader/) after deployment | Modern browser; no installation or account |
| Windows portable beta | [Releases](https://github.com/Rayeen13/MangaKa-Reader/releases) after approval and QA | Windows x86/x64, WebView2 Runtime |
| Linux portable beta | [Releases](https://github.com/Rayeen13/MangaKa-Reader/releases) after approval and QA | Linux x86_64, GTK 3 and WebKitGTK 4.1 (Ubuntu 24.04 build) |
| Local/offline browser | Download source ZIP and open `index.html` | Modern browser |
| Developer desktop build | Clone and run `Start-MangaKa-Desktop.bat` | Rust/MSVC, Windows SDK, WebView2, Node.js |

**Hosted PWA:** Click Import or Try sample library. On HTTPS use your browser's Install app / Add to Home screen option; the shell and imported pages work offline after caching. Storage is browser- and origin-specific. Keep backups.

**Windows portable:** Extract the entire release ZIP into a writable folder and launch `MangaKa-Reader.exe`. No Rust, Python or Node required at runtime. This is an unsigned beta; verify the supplied SHA-256. Keep the included browser-extension directory intact. Offline reading requires no downloader. For compatible authorized online downloads only, obtain the separate [upstream CLI v29.0.0](https://github.com/elboletaire/manga-downloader/releases/tag/v29.0.0) and put it beside the executable or on PATH.

**Linux portable:** Extract the archive to a writable directory and run `./MangaKa-Reader`. No compiler required; see the included README for runtime dependencies. Linux native extensions and Windows-native picker are not equivalent yet.

**Developers:** For a fresh source build use `Start-MangaKa-Desktop.bat`; update an existing main clone with `Update-MangaKa-Desktop.bat`. Legacy browser mode may use `Start-MangaKa.bat`/Python loopback connector. See [UPDATE.md](UPDATE.md) and [developer guide](docs/USER-GUIDE.md).

## Privacy and limitations

- No account, telemetry or app-side analytics. Imported pages and profiles stay on the local device; remote website requests are subject to the relevant provider's own policies.
- The public hosted edition is offline-only. It never exposes the Python or desktop connector publicly. Native desktop and loopback libraries are separate from the hosted site.
- Desktop data lives in `mangas/` beside the portable executable. Browser data lives in IndexedDB and may be cleared by browser settings or eviction; keep original archives.
- The Windows build is tested using real WebView2 plus controlled connector fixtures. Third-party sources may change, go offline or require authentication; no universal indexing, lock bypass or guaranteed download availability. Only access material you are authorized to access and save.
- Physical Android, Safari/iOS, Linux feature parity, macOS native builds, very large or malformed archives and device-specific install behavior are not fully validated. DRM-protected and password-protected files are unsupported.

## Documentation

- [User and developer guide](docs/USER-GUIDE.md) — formats, languages, reader, PWA, source architecture.
- [Online connector](ONLINE-CONNECTOR.md) — local-only setup and boundaries.
- [Changelog](CHANGELOG.md) and [detailed release history](docs/RELEASE-HISTORY.md).
- [Desktop QA](desktop/TESTING.md) · [Contribution guide](CONTRIBUTING.md).
- [Publishing guide](docs/PUBLISHING.md) — GitHub Pages and portable automated releases.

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

### Liquid Glass material

An optional material layer for every palette, independently of theme artwork. The original implementation uses a rounded-rectangle displacement map for Chromium refraction, with continuous curved normals, configurable corner roundness, tint, blur, refraction and bezel depth. Six presets (Water droplet, Rounded crystal, Clear glass, Deep lens, Soft frost and Fluid ripple) can be tuned independently. Browsers without SVG backdrop refraction use a frosted fallback; reduced-transparency preferences disable the material effects. Comic pixels and native guest sites are excluded.

Technique references: [Hire Digital's generator](https://hiredigital.com/tools/liquid-glass-css-generator), [Aether CSS](https://aethercss.lovable.app/), [nikdelvin/liquid-glass](https://github.com/nikdelvin/liquid-glass), and [Liquid Glass Design's CSS/SVG explanation](https://liquidglassdesign.com/blog/liquid-glass-css-svg). No third-party generator code or images are bundled.
