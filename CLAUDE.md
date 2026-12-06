# Web Page Studio — notes for Claude

Visual web-page editor (elements tree + inspector + block scripting → real HTML/CSS/JS).
Single maintainer: Claude. Vanilla JS (ES modules) + Vite. Deployed on Vercel (preset Vite, `npm run build`, output `dist`).
No framework, no TypeScript: keep it that way unless asked.

## Commands
- `npm run dev` — dev server · `npm run build` — production build · `npm test` — unit tests (vitest + jsdom)
- E2E: see header of `tests/e2e/smoke.py` (Playwright). Run it after touching UI wiring, preview or importer.
- ALWAYS run `npm test` and `npm run build` before declaring a change done.

## Map (read only the folder you need)
```
index.html              static layout (ids used by ui/* and editor/*). No inline JS.
src/main.js             wires modules; "all" event = re-render everything
src/core/               bus (pub/sub) · state (+undo/redo) · project (data shape, normalize) · tags (element kinds)
                        elements (add/delete/reparent) · selection
src/compiler/           PURE functions, no DOM/state: project → HTML/CSS/JS string
                        blocks.js (blocks→JS) · html.js · css.js · document.js (edit/play/export assembly)
src/blocks/             one registerBlock() per block type (registry.js documents the shape)
src/editor/             preview.js (iframe sync, placing, move/resize) · bridge-iframe.js (runs INSIDE the iframe)
src/ui/                 panels: hierarchy, inspector, scripts (event stacks), assets, templates, toolbar, block-editor, dom helpers
src/importer/           zip.js · loose.js · dom-to-project.js (uses hidden sandboxed iframe + browser CSSOM)
src/templates/          one file per template + index.js list
src/storage.js          localStorage ("studio_projects" — same key as the original app)
```

## Conventions
- State is one mutable object (`core/state.js`). Pattern for any edit: `pushHistory()` → mutate → `emit("viewport" | "inspector" | "hierarchy" | "scripts" | "assets" | "all")`. Never forget pushHistory BEFORE mutating.
- Modules talk through `core/bus.js` events, not by importing each other's render functions (keeps imports acyclic).
- Compiler files must stay pure (tests rely on it). Never write a literal closing script tag inside a JS string (see `SCRIPT_CLOSE`).
- Element DOM ids are `el_<id>`; the project root is the `<body>` (`el_0`). Variables compile to `v_<name>`.
- Block `type` strings, element `tag` strings and the localStorage key are persisted data → never rename; add migrations in `normalizeProject` if the shape changes.
- UI is built with `h()` from `ui/dom.js`; no innerHTML with user data.

## How to add things
- **Element kind**: one entry in `core/tags.js` (+ optional fields in `ui/inspector.js` ATTR_FIELDS).
- **CSS control in the inspector**: one line in `STYLE_SECTIONS` (`ui/inspector.js`).
- **Block**: `registerBlock({type,label,create,compile,render})` in `src/blocks/*.js` (menu order = import order in `blocks/index.js`). Add it to the "every block" test automatically (the test iterates the registry).
- **Event trigger** (e.g. "dblclick"): add to `EVENTS` in `ui/scripts.js`; element events work with no compiler change, others need a branch in `compileScripts`.
- **Template**: new file in `src/templates/`, list in `templates/index.js`.
- **Iframe ↔ editor message**: add in `editor/bridge-iframe.js` AND the switch in `editor/preview.js`; document it in the header comment of preview.js.

## Known limitations (inherited from the original)
- Imports replace element ids with `el_<n>`: imported JS that uses `getElementById("x")` / `#x` selectors won't find its elements (class/tag selectors work). A fix would be an id-alias shim in `compiler/document.js`.
- Block `alert`/`navigate` run in the preview iframe in Play mode.
- Ctrl+Z only works while the focus is outside the preview iframe (use the ↶ button).
- Imports: pseudo-classes, @media, @keyframes and unconvertible JS are kept verbatim in Assets → "CSS extra / JavaScript importado".

## Mobile / compact layout
- `core/layout.js` sets `<html data-layout="desktop|compact" data-orient="bottom|rail">` (one media-query rule, JS + CSS share it).
  compact = width ≤ 820px OR (touch AND height ≤ 600px). rail = landscape phone.
- ALL phone styling lives in `src/styles/mobile.css`, every rule scoped under `html[data-layout="compact"]`. Desktop CSS (`main.css`) must not change for phone tweaks.
- Same DOM as desktop: `#left`, `#right`, `#scriptPanel`, `#addSheet` become bottom sheets (portrait) / side drawers (landscape) via CSS only.
  `ui/mobile.js` handles dock, sheets (`#app[data-sheet=left|right|script|add]`, `data-tall`, `data-menu`), palette, ☰ menu.
  Other modules close sheets with `emit("ui:closeSheets")`.
- `editor/viewport-fit.js` scales the preview iframe to the screen in compact (desktop keeps fixed 1024×700). Device option "Pantalla (auto)" = real screen size.
- HTML5 drag&drop doesn't exist on touch → `moveElement()` (core/elements.js) + ↑ ↓ ⇤ ⇥ buttons in the Hierarchy sheet.
- Status bar is a toast in compact. Anything new must be ≥40px tall touch target and not rely on hover.
- Test phone layouts with Playwright `is_mobile=True, has_touch=True` at 390×780 (portrait) and 932×420 (landscape); `tests/e2e/mobile.py`.
