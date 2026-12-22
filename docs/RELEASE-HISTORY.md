# Detailed historical beta notes

For current versions see [CHANGELOG.md](../CHANGELOG.md).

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

See [the update guide](../UPDATE.md) for installation and known limitations. The
connector protocol remains 2.0, independently of the application version.
