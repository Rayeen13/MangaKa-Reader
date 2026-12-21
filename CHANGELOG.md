# Changelog

Changes follow semantic versioning and Conventional Commits.

## 2.1.0-beta.2 (2026-12-21) — desktop hotfix

- Normalize CRLF and LF desktop build inputs in memory, fixing the bookmark
  block lookup on Windows Git checkouts without changing browser source files.
- Add a cross-platform line-ending regression test.
- Add a Windows Git update-and-rebuild launcher that only fast-forwards main.
- Browser/PWA assets and connector protocol are unchanged (2.1.0-beta.1 browser
  build, 2.0 connector protocol).

## 2.1.0-beta.1 (2026-12-21)

### Added

- Native file and directory picker; folders containing CBZ archives supported.
- Official uBlock Origin Lite and supplementary guest privacy controls.
- Injected title-card library/download actions, local confirmations, and
  logical embedded browser tabs.

### Fixed

- Numerical chapter order including decimal chapters, archive-name identity,
  and ComicInfo.xml chapter number fallback.
- Website dialogs blocking mouse interaction.
- Install button visibility in desktop and installed PWA modes.

### Compatibility

- Browser/PWA and desktop remain one project. The connector protocol is still
  2.0, and existing storage identifiers and directories remain unchanged.
- Native Windows, WebView2 extension loading and live-site validation pending.

## 2.0.0 — beta baseline (2026-12-21)

- Initial public source snapshot of the Tauri edition, reconstructed from the
  preceding v2.0 Tauri ZIP.
- Unified local-first and online workspaces, archive/folder imports, language
  switching, native disk library, bookmarks, multiple layouts and themes.
- Browser/PWA edition and optional local CLI connector.
- Windows native compilation and device testing remain beta validation gates.
