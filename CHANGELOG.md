# Changelog

Changes follow semantic versioning and Conventional Commits.

## 2.6.0-beta.24 — browser source regression coverage

- Exercise the real browser-only source policy in browser-return tests, including the guard against native chapter access.
- Rebuild desktop assets when the source policy changes.

## 2.6.0-beta.23 — browser-only reader sources

- Add Comicatch to the desktop source directory as an opt-in browser reader without native chapter access.
- Do not offer unsupported title-search, add-to-library or download actions for browser-only sources; preserve ordinary navigation, guest filters and tab tools.
- Keep metadata-only trackers out of the reading-source directory until authorized reading integration is available.

## 2.6.0-beta.22 — real header coverage and web search

- Fix the Liquid Glass background-layer mismatch that rendered the header motif as a tiny centered illustration. Use a larger, clipped, horizontally repeated banner with matching preview.
- Verify actual painted pixels in both outer thirds of the illustrated Sakura header, not merely CSS equality.
- Use DuckDuckGo for site-restricted title and alternative-edition web searches instead of Google; MangaDex native catalogue stays unchanged.

## 2.6.0-beta.21 — source-aware title search

- One search button and Enter dispatch according to the selected source: native MangaDex catalogue or site-restricted web search in the embedded browser.
- Preserve the selected source and query in navigation history; clear stale catalogue cards when switching providers.
- Keep Popular titles explicitly MangaDex-ranked; choosing another website switches to Find titles.

## 2.6.0-beta.20 — full-width header artwork

- Render a continuous, clipped, height-scaled art band across the title bar, including wide and resized workspaces.
- Make the artwork selector and real header share the same SVG crop, scrim and glass lighting. Keep plain mode and the reader page surface undecorated.
- Add regression checks for matching artwork geometry with glass on and off.

## 2.6.0-beta.19 — reversible saved-series actions

- Toggle saved references from catalogue cards and series details; remove from Saved series without deleting downloaded chapters.
- Immediately reflect removals, restore the exact reference on persistence failure, and synchronize the Updates control.
- Test save/remove/re-save and check toast alignment through a real UI action.

## 2.6.0-beta.18 — workspace-relative overlays

- Center modal dialogs, their backdrop and status toasts within the visible workspace rather than the full application window.
- Adapt overlay sizing to sidebar collapse, viewport changes and narrow workspaces; preserve native modal focus and reader-window behavior.
- Share the overlay geometry primitive with the Riyanze UI component lab.

## 2.6.0-beta.17 — contained scrolling and optimistic saves

- Separate the inset workspace header and content scroll region; disable elastic overscroll and scroll chaining on the app shell.
- Immediately reflect online series saves, prevent duplicates during persistence, roll back failed saves, and load optional cover thumbnails in the background.
- Add regression coverage for upward scroll at the upper boundary and failed optimistic saves.

## 2.6.0-beta.16 — stationary inset workspace and component lab

- Keep the desktop and hosted inset frame stationary while workspace content scrolls; preserve document scrolling in classic layout and chapter reading.
- Preserve workspace navigation scroll position on Back, and avoid the initial outer-corner shift when scrolling.
- Component lab uses its own contained content region and a stationary header/navigation, with reusable semantic status pills.

## 2.6.0-beta.15 — private collection dashboard

- Dashboard format, genre, publication status, and local reading-progress counts; genre counts include multi-tag series, with exact-only opt-in. Separate saved online scope.
- New source metadata from catalogue, listing and user-selected guest card labels; duplicate saves leave existing metadata intact, and manual category/status editing remains available.
- Optional local 7/30-day activity charts for completed chapters and active reading time, with disable and clear controls. Existing reading progress is independent.

## 2.6.0-beta.14 — inset workspace and experimental UI primitives

- Default elevated workspace, recessed navigation, compact rail and local layout/radius preferences for desktop and hosted PWA.
- Palette-driven standalone shell, cards, controls, table, dialog and command palette demonstration.
- Keep existing theme art, glass, motion and reader behavior; classic layout remains available.

## 2.6.0-beta.13 — local website visual filters and retained tabs

- Add always-visible browser controls for Allow adult content, Blur and Hide, with per-host settings and ten configurable categories with 69 individually switchable labels. Untagged media is concealed by default; users can opt out for a known site. The filter uses DOM metadata, not image recognition, and is not guaranteed against mislabeled or adversarial pages.
- Apply settings without a reload; new documents start concealed. Filter preferences are stored locally, never uploaded. The embedded browser still makes ordinary network requests to visited websites.
- Retain up to twelve native website tabs during the app session; park hidden tabs and close only explicitly closed tabs. A Browser button returns to them from the workspace.

## 2.6.0-beta.12 — preserve theme artwork under ripples

- Fix the shared ambient image token: a palette color in a background-image list invalidated the entire ripple artwork layer for non-Liquid-Glass themes.
- Keep the selected theme art visible while idle and while ripple refraction is active. Verify all 24 palettes in three artwork modes and capture real Sakura Dark rendered pixels.

## 2.6.0-beta.11 — app-wide ripple material

- Add a dedicated workspace artwork plane that refracts its own pixels without filtering the application subtree or comic pages.
- App-wide ripple switch and independent background, control, card, panel, and navigation overrides. Components can opt in or out using the shared declarative attribute contract.
- Background waves propagate independently from glass controls; motion and transparency accessibility gates still apply.

## 2.6.0-beta.10 — continuous water ripples

- Replaced frame-by-frame displacement PNG swaps with reusable radial normal textures. Expanding concentric waves use smooth onset/decay and keep the underlying glass lens unchanged.
- Waves finish independently when the pointer moves to another glass surface. Bounded simultaneous waves, calm idle glass, softer refraction, and no idle animation.
- Hide the desktop connector Check button when ready; display Retry only if unavailable, with an automatic check when entering the Online workspace.
- Chromium optical and accessibility checks include the stable texture, increasing wave radius and changing rendered pixels.

## 2.6.0-beta.9 — interactive fluid glass

- Pointer movement drives travelling, fading displacement waves in Fluid Ripple mode. Only the active lens animates, with a bounded frame rate and no idle animation.
- Reduced/off animation settings and operating-system motion preferences disable the ripple; non-Chromium engines retain the static frosted fallback.
- Stop accidental text selection on buttons, labels, tabs, navigation and injected MangaKa controls while preserving editable text fields and selectable content.

## 2.6.0-beta.8 — compact settings and optical material

- Wide responsive dialogs, three-column settings on desktop and compact mobile layout.
- Theme carousel and six visual glass preset cards, with current selection retained.
- Nested settings screens provide Back navigation, including Escape.
- Rounded refraction uses independent RGB displacement and recombination, inspired by the public [Hire Digital generator](https://hiredigital.com/tools/liquid-glass-css-generator). Chromium engines use the optical filter; other engines retain the frosted fallback.

## 2.6.0-beta.7 — rounded water-droplet optics

- Replaced the hard normal-direction switch and separate rectangular turbulence filter with one continuous rounded displacement field.
- Six material presets, a live curved lens sample, adjustable corner roundness and Water droplet defaults. Existing custom preferences remain intact.
- Added deep-bezel continuity checks and browser screenshot coverage for every preset.

## 2.6.0-beta.6 — clear optical controls

- Independently refracting active workspace pill; inactive segments have no backdrop filter, fill or shadow.
- Pill-shaped translucent buttons and round icon controls with a stronger specular rim, clear light-mode tint and beveled edge.
- Optical budget prioritizes real controls, including dialog close buttons, with reduced-transparency fallback.

## 2.6.0-beta.5 — full-bleed collection cards and glass controls

- Six-column desktop collection cards with edge-to-edge artwork, fixed whole-card portrait proportions, readable two-line titles and compact overlay actions.
- Local card shape and action visibility preferences (hover/focus or always visible); touch screens retain actions.
- Rounded glass workspace switch and styled select picker on engines with customizable-select support. Older engines retain native menus.

## 2.6.0-beta.4 (2026-12-23) — fluid optics and contrast

- Organic procedural displacement across the surface, with a selectable clear rounded lens profile.
- Adjustable ripple frequency, frost, tint and lens strength; reset restores the complete material default.
- Palette-aware dialog scrim, protected modal contrast, soft inner glass highlights and a richer shared ambient substrate.

## 2.6.0-beta.3 (2026-12-23) — material and collection refinement

- Distinct neutral porcelain/charcoal Liquid Glass palettes, shared specular finishes and refractive control targets; bounded lens-map cache.
- Preview renders the same material on representative controls, with a reset for refraction, depth, frost and tint.
- Six compact columns on wide screens, fewer on narrow screens; square cover frames preserve portrait artwork, compact catalogue actions and readable metadata.
- Shared collection stylesheet used by desktop and hosted browser editions.

## 2.6.0-beta.2 (2026-12-23) — refractive glass and compact cards

- Add an optional Liquid Glass surface material for every theme with local, size-aware SVG displacement, adjustable refraction/bezel depth/frost/tint, and a compatible frosted fallback.
- Compact saved series actions into accessible icon buttons on a single row; prevent vertical button labels. Tone down liquid artwork so it does not dominate the collection.

## 2.6.0-beta.1 (2026-12-22) — Liquid Glass

- Add Liquid Glass Dark and Light with translucent, backdrop-blurred surfaces, reflective rims, original liquid-ribbon artwork and plain/header/illustrated choices. Shared by desktop and hosted offline PWA.
- Maintain neutral comic pages and readable opaque fallbacks on unsupported browsers; reduce blur on compact screens and respect reduced-transparency preferences.
- Add short, shared control transitions, dialog entrances and a one-shot glass highlight, with persistent Reduce animations and Disable animations switches plus system reduced-motion support.
- Light/dark keyboard toggle available in the hosted reader as well as desktop.
- Fix the hosted keyboard shortcut registration so it can access the reader’s private state, with a regression test before Pages deployment.

## 2.5.0-beta.4 (2026-12-22) — scroll and slider polish

- Replace visible window and modal scrollbars with a slim theme-aware horizontal depth indicator, without disabling native scrolling. Reader retains its existing chapter progress bar.
- Restyle range controls with rounded tracks, colored progress, circular handles and keyboard focus. Preserve system controls in forced-colors mode.
- Share page bookmark state across desktop and PWA; filled heart and accessible pressed state follow the current page and series.
- Wait for actual decoded images in hosted screenshot tests to avoid racing asynchronous page loading.

## 2.5.0-beta.3 (2026-12-22) — public demo and distribution

- Generate an allowlisted hosted offline PWA, reusing 22 theme palettes and original artwork. Optional local sample library; no connector or remote content.
- Exercise the hosted subpath, file import summary, populated library, reader modes, offline reload and artwork in Chromium; capture a screenshot gallery during CI.
- Fix tiny file sizes in hosted and native import summaries; show bytes or explicit unavailable metadata.
- Stage a QA-tested Windows x64 artifact with extension licenses and SHA-256; build and launch-test a Linux x86_64 portable archive for the prerelease. Maintainer supplies release Windows x86/x64 packages.
- Replace the long README with focused quick-start and guide links; detailed notes in [release history](docs/RELEASE-HISTORY.md). Pages requires a one-time owner setting.

## 2.5.0-beta.2 (2026-12-22) — optional theme artwork

- Add eleven original offline SVG ornament families and three independent artwork modes.
- Add inline artwork previews to settings and optional first-launch customization.
- Preserve Graphite Dark / Plain as the default, retain artwork across light/dark toggles, and exclude manga pages and print.

## 2.5.0-beta.1 (2026-12-22) — local onboarding and paired themes

- Add optional welcome tour, local profile, original avatars and on-device custom profile photos.
- Keep Graphite Dark default; add paired light/dark palettes and keyboard switching.
- Explain local-only app data and third-party online requests in onboarding and documentation.
- Extend native startup and Chromium regression coverage, including profile photo import and shortcut printing.

## 2.4.0-beta.3 (2026-12-22) — reader shortcuts and custom-source cards

- Escape closes the reader using application navigation; add mode-aware WASD, T/B, J/L Space/Shift+Space and paired-theme U; add a printable keyboard reference to the reader Menu.
- Initialize the guest card scheduler and add layout-safe overlays for positioned carousel tiles.
- Document the series-page toolbar fallback and custom downloader compatibility.
- Extend regression fixtures for carousel clipping, keyboard navigation and native Escape.

## 2.4.0-beta.2 (2026-12-22) — compact cards and source actions

- Deduplicate injected website card controls across nested containers and dynamic page updates.
- Use compact, bounded portrait card sizes in all collection screens, including Popular titles.
- Highlight saved and bookmarked state with the current theme accent.
- Warn about significant chapter numbering gaps by language, automatically check matching enabled saved alternatives and optionally search other websites without changing the library.
- Add browser regression coverage for nested cards, Popular titles and persistent saved states.

## 2.4.0-beta.1 (2026-12-22) — online reading and subscriptions

- Ask before moving beyond a final page and remember Yes/No per comic type.
- Right-aligned chapter position and disabled navigation at series boundaries.
- Read online chapters without adding them to the offline library; opt-in source-specific update downloads and persistent unread New badges.
- Regression coverage for subscription state and native online-only reading.

## 2.3.0-beta.1 (2026-12-22) — reader controls and image editions

- Distinct fullscreen and immersive controls, persistent reading direction pills and mode descriptions.
- Optional automatic next chapter navigation at the end of local reading.
- Explicit color/original import naming and non-destructive edition merging, with chapter-level selection and preservation of reading metadata.
- Add regression tests for edition markers, archive grouping, and Windows native reader interactions.

## 2.2.0-beta.2 (2026-12-22) — aligned covers and title tooltips

- Top-align offline portrait cards regardless of title length.
- Clamp card titles to three lines and reserve a consistent title slot.
- Show complete truncated titles in a reusable, viewport-bounded hover/focus tooltip.

## 2.2.0-beta.1 (2026-12-22) — desktop navigation and reusable UI

- Load catalogue artwork through the bounded native thumbnail connector; reuse saved thumbnails and fallback when the source cannot serve an image.
- Introduce deduplicated screen history, keyboard back, separate browser history and bounded 2:3 cards across layouts.
- Add shared sizing tokens and browser forward, duplicate tab and per-site cosmetic hide/undo/reset tools alongside bundled uBlock Origin Lite.
- Add catalogue artwork, navigation and layout regression coverage; improve QA fixture click targeting.
- Browser/PWA assets remain unchanged.

## 2.1.0-beta.7 (2026-12-21) — desktop library covers

- Preserve source artwork from catalogue and embedded website cards.
- Cache bounded thumbnails in native saved metadata and reuse for downloaded series.
- Retain existing covers when a source does not supply usable artwork.
- Add real Windows QA assertions for saved artwork and chapter cache metadata.
- Keep browser/PWA assets unchanged.

## 2.1.0-beta.6 (2026-12-21) — desktop chapter selection

- Add inline chapter checkboxes, a Select all available master checkbox, a
  selected count and a Download selected action.
- Add Select all to chapter-wise batch selection; preserve range and volume.
- Exclude cached, locked and unnumbered releases and honor current filters.
- Permit explicitly selected desktop batches above 100 releases, using the
  existing sequential downloader and Stop after chapter control.
- Keep browser/PWA assets unchanged.

## 2.1.0-beta.5 (2026-12-21) — desktop browser navigation hotfix

- Preserve the active native browser view when opening chapter selection from
  the embedded site. Back to browser restores the original tab and page
  instead of sending the user to Sources.
- Keep the return action available during chapter-list loading and errors.
- Keep normal Sources navigation and standalone chapter lists unchanged.

## 2.1.0-beta.4 (2026-12-21) — desktop build hotfix

- Stop tracking reproducible desktop frontend artifacts to prevent rebuilds
  from blocking fast-forward updates, especially on Windows Git checkouts.
- Regenerate the desktop frontend before Tauri builds, including a clean
  checkout using Cargo directly.
- Add regression coverage for generated files staying ignored and a clean
  Git working tree after rebuilding.
- No changes to the original web/PWA build or personal library storage.

## 2.1.0-beta.3 (2026-12-21) — desktop import hotfix

- Expand native Windows picker paths to their original long Unicode filenames,
  including legacy 8.3 aliases and long absolute paths. Unresolved aliases now
  fail with an actionable error instead of corrupting chapter identities.
- Infer the series title across selected archives. Support manga-downloader's
  repeated number suffix (e.g. `Series 3.1 - Chapter 3.1.cbz`) while preserving
  punctuation and the explicit chapter number.
- Verify 58 shuffled, synthetic CBZ archives and actual archive grouping with
  filename-derived chapter labels; add Windows-only alias round-trip tests.
- No existing library is automatically renamed, rewritten or deleted.
  Re-import affected archives into a new correctly named collection before
  removing the earlier incorrectly named collection.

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
