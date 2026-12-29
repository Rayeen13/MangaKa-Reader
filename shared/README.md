# Experimental UI material and component primitives

MangaKa is the first integration and a real-world testbed. These files are not yet
a separately versioned UI framework. Keep reader/storage/connector behavior out of
this layer so the visual system can be extracted later.

- `liquid-glass.css`: semantic palette tokens, material lighting, optical rim,
  translucency and accessibility fallbacks. Opt in with `data-glass="on"`.
- `glass-material.js`: local procedural flow displacement and rounded-rectangle lens maps, capability
  detection, bounded map cache, per-element filter lifecycle, cursor-driven expanding radial waves using immutable normal textures and numeric SVG transforms (normal motion only), and tuning controls.
  The geometry and defaults are independent of manga metadata; the current
  settings adapter uses MangaKa's `settings`, `saveSettings` and `$` functions.
- `collection-layout.css`: responsive six-column collection geometry, compact
  action slots, contained art and portrait list layout.
- `motion.css`, `motion-settings.js`: shared motion policy and reduced/off modes.
- `reading-controls.css`, `reading-controls.js`: scroll depth and range controls.

The host provides semantic RGB triplets (`--canvas`, `--surface`, `--raised`,
`--stroke`, `--ink`, `--muted`, `--accent`, `--accent-ink`) and component
classes. Preview and application controls share these classes and the same
material tokens. Filters only refract pixels behind their own surface; nested
backdrop roots and flat backgrounds limit what optics can reveal. Chromium uses
SVG backdrop displacement; other engines retain a CSS translucent/specular
fallback. The effect is original web material, not Apple's native compositor.

Before extracting a standalone package: decouple the settings adapter, define
a stable component contract, test keyboard and touch interactions, verify
contrast, measure compositing cost, and validate across WebView2, WebKitGTK,
WKWebView, Chromium and mobile engines. Do not promise identical optical
rendering or native compositor performance on every platform.


### Ripple component contract (experimental)

The global default is `data-ripple-enabled="on|off"` on the root.
Category overrides use `data-ripple-background`, `data-ripple-controls`,
`data-ripple-cards`, `data-ripple-panels`, or `data-ripple-chrome`, with
`on|off|inherit`. A component can declare `data-mk-ripple="on|off|inherit"`
and optionally `data-mk-ripple-group="controls"` (or another category).
An explicit component override wins over the category, then global default;
Liquid Glass capability and normal-motion accessibility gates always win.
The settings adapter persists these choices locally. Existing Fluid Ripple
preferences migrate to the enabled global default without rewriting data.
The workspace background is a separate, noninteractive artwork plane that
uses the same wave primitive with a foreground-only filter. No app subtree,
comic page or native web content is filtered.

### Inset workspace and controls

`inset-shell.css` is a palette-driven, framework-independent starter layer based on
Riyan's supplied Riyanze Dark Dashboard V3 reference. No remote fonts, CSS or
scripts are required. The hosted [component lab](https://rayeen13.github.io/MangaKa-Reader/ui-kit.html)
exercises the shell, compact rail, cards, buttons, fields, segmented controls,
switches, status indicators, table, dialog and command search.

```html
<div class="rui-shell">
  <aside class="rui-rail"><button class="rui-nav" aria-current="page">Library</button></aside>
  <main class="rui-workspace">
    <div class="rui-bento"><article class="rui-card">Content</article></div>
  </main>
</div>
```

Set `data-rail="compact"` on the wrapper and hide secondary labels using
`data-rui-label` (retain accessible names). Set `--rui-curve` and semantic
palette variables to customize the shell. MangaKa persists its own preferences
via `inset-shell.js`; layout defaults to inset, and classic remains available.
The material and motion layers are independently opt-in; this is not yet a
stable published package.

### V6 starter pack — experimental layouts and building blocks

Load `inset-shell.css` and `toolkit-controls.css` in that order. The latter
provides five layout presets on `.rui-layout` via `data-rui-layout`:
`framed`, `split`, `command`, `bento`, and `dock`. Add children with
`.rui-layout-pane`. These layout presets are independent of the existing
MangaKa shell. `toolkit-controls.js` exposes opt-in `RiyanzeControls`
initializers for bulk selection (including partial selection), tag editing,
and step navigation. See the component lab for working markup.
Button sizes, feedback/empty states, loading indicators, searchable list
examples and skeletons use the shared semantic palette. The examples are
local and require no network or analytics. V6's dual-thumb slider, scheduling and rich editor widgets remain future work.
The editable grid and split-pane controls are now experimental APIs described below.

### User-authored themes and extensions

Light/dark are only sample palettes, not the theme API. Supply arbitrary semantic
RGB triplets on the document root; use `color-scheme` to choose the appropriate
native control polarity. Consumers can override public tokens after the base
styles, or add their own component classes without changing the toolkit:

```css
:root {
  color-scheme: dark;
  --canvas: 16 27 30;
  --surface: 24 39 42;
  --raised: 40 56 58;
  --ink: 239 246 243;
  --muted: 169 190 184;
  --accent: 86 221 174;
  --accent-ink: 12 30 25;
  --rui-control-radius: 14px;
  --rui-card-radius: 20px;
  --rui-pane-radius: 16px;
  --rui-layout-radius: 22px;
  --rui-component-gap: 12px;
  --rui-component-padding: 14px;
  --rui-control-height: 40px;
}
.my-widget { background: var(--rui-card); color: var(--rui-ink);
  border: 1px solid var(--rui-border); border-radius: var(--rui-card-radius); }
```

Set `data-motion="reduced|off"` on the root to opt out of motion (the OS
reduced-motion setting also applies). Keep new widgets aligned to the semantic
tokens, keyboard focus and control sizing rather than inventing per-widget
palettes. HTML/custom elements and application-framework wrappers can reuse
these styles and DOM behaviors, but native platform ports have not yet been
implemented. Theme export/import is available through the V1 data contract below; scoped theme inheritance remains future work.

### Theme studio and V1 theme data contract

Load `toolkit-themes.js` after the CSS for portable theme authoring.
`RiyanzeThemes.capture(document.documentElement, "My theme")` returns a
versioned data-only theme, and `serialize(theme)` exports JSON.
`apply(element, parse(json))` validates the entire document before applying
semantic palette, geometry, typography, native color scheme and motion tokens.
The studio uses local file download or pasted JSON; it does not upload or
persist anything automatically. Unknown fonts, invalid colors, unsupported
versions, out-of-range geometry and malformed JSON are rejected.
CSS overrides remain available for values outside the portable schema.
Arbitrary author-chosen palettes should be checked for contrast; the studio
does not guarantee WCAG compliance for all combinations.

### Advanced controls

- `RiyanzeControls.setupSplit(container, {initial:50,min:20,max:80})`
  expects two panes around a focusable `role="separator"` with vertical
  orientation and an accessible label. Drag via pointer or use Arrow keys,
  Home, End (Shift accelerates). Emits `rui-resize`; exposes `set`, `value`
  and `destroy`.
- `RiyanzeControls.setupDataGrid(container,{columns,rows})` expects a native
  table, searchable field, selection checkbox and output as shown in the
  component lab. Columns have key, label and optional editable flag; rows
  have unique IDs and optional details. Provides locale-aware sorting,
  filtering, selected IDs, inline input editing, expandable details and
  `rui-grid-edit` events. It is an in-memory small-data grid, not a virtualized
  enterprise grid; persistence, server pagination and validation belong to
  consumers. Call `destroy` before removing a control.


### Contained application shell and semantic status pills

Set `data-rui-scroll="contained"` on a viewport-level `.rui-shell` for a
stationary navigation rail and workspace chrome. Instead of making the entire
workspace scroll, place its header in `.rui-workspace-header` and its content
in a focusable, labeled `.rui-workspace-scroll` region. The region owns vertical
scrolling; narrow screens retain a separately scrollable horizontal rail.
Omit the flag for traditional document flow.

`.rui-status` uses capsule geometry and a subtle state-tinted surface.
Supported states include neutral, ready/success, warning/pending,
danger/error and active/info. Override `--rui-status-ready`,
`--rui-status-warning`, `--rui-status-danger`, `--rui-status-neutral` or
`--rui-status-radius` to customize the material. Always include a text label
so state does not depend on color alone.
