# Web Page Studio — notes for Claude

Visual web-page editor (elements tree + inspector + block scripting → real HTML/CSS/JS).
Single maintainer: Claude. Vanilla JS (ES modules) + Vite. Deployed on Vercel (preset Vite, `npm run build`, output `dist`).
No framework, no TypeScript: keep it that way unless asked.

## Commands
- `npm run dev` — dev server · `npm run build` — production build · `npm test` — unit tests (vitest + jsdom)
- E2E (Playwright, Python): `tests/e2e/smoke.py` (desktop basics), `mobile.py` (phone layouts), `features.py` (every template playable, pages, ZIP, variants). Run after touching UI wiring, preview, importer or templates.
- ALWAYS run `npm test` and `npm run build` before declaring a change done.

## Map (read only the folder you need)
```
index.html              static layout (ids used by ui/* and editor/*). No inline JS.
src/main.js             wires modules; "all" event = re-render everything
src/core/               bus (pub/sub) · state (+undo/redo, current page) · project (data shape, normalize, slug) · tags (element kinds)
                        elements (add/delete/reparent/move) · pages (add/rename/delete page) · selection · layout (desktop/compact)
src/compiler/           PURE functions, no DOM/state: project → HTML/CSS/JS string
                        blocks.js (blocks→JS) · html.js · css.js (+hover/responsive variants) · document.js (edit/play/export, genSiteFiles for ZIP)
src/blocks/             registries: registry.js (blocks) · operands.js (value kinds) · events.js (triggers) · conditions.js
                        block files by theme: elements, variables, control, system, canvas
src/editor/             preview.js (iframe sync, placing, move/resize) · bridge-iframe.js (runs INSIDE the iframe)
src/ui/                 panels: hierarchy, pages, inspector, scripts (event stacks), assets, settings (SEO/fonts/libs), templates, code-view, toolbar, block-editor, upload, dom helpers
src/importer/           zip.js · loose.js · dom-to-project.js (uses hidden sandboxed iframe + browser CSSOM)
src/templates/          kit.js (declarative helpers) · site.js, apps.js, + classic files · index.js list
src/storage.js          localStorage ("studio_projects" — same key as the original app)
```

## Conventions
- State is one mutable object (`core/state.js`). Pattern for any edit: `pushHistory()` → mutate → `emit("viewport" | "inspector" | "hierarchy" | "scripts" | "assets" | "all")`. Never forget pushHistory BEFORE mutating.
- Modules talk through `core/bus.js` events, not by importing each other's render functions (keeps imports acyclic).
- Compiler files must stay pure (tests rely on it). Never write a literal closing script tag inside a JS string (see `SCRIPT_CLOSE`).
- Element DOM ids are `el_<id>`; the project root is the `<body>` (`el_0`). Variables compile to `v_<name>`.
- Block `type` strings, element `tag` strings and the localStorage key are persisted data → never rename; add migrations in `normalizeProject` if the shape changes.
- UI is built with `h()` from `ui/dom.js`; no innerHTML with user data.

## Data model highlights
- Multi-page: `project.pages[]`, each with its own root element (all elements share `project.elements`). `state.pageId` = page being edited; use `currentRootId()`, never `project.rootId`, in UI code. Scripts carry `page` (null = every page). `genDocument(project, mode, pageId)`; `genSiteFiles()` → ZIP.
- Per-element `variants: {hover|active|focus|tablet|mobile: {css}}` compiled by `compiler/css.js`; the inspector edits `state.variant`.
- Block fields: `create(project, selectedId)` (new blocks target the selected element). Operands are recursive (`math`, `join`, `convert`… hold sub-operands). Conditions = first comparison + `more[]` (and/or).
- Undo: editors that mutate BEFORE reporting (block editor fields) use `capturePreEdit()` on focus + `commitEdit()`; everything else calls `pushHistory()` before mutating.
- Element-guarding: new blocks use `c.guard(target, "…t…")` so a deleted/missing element never throws.

## How to add things
- **Element kind**: one entry in `core/tags.js` (+ optional fields in `ui/inspector.js` ATTR_FIELDS).
- **CSS control in the inspector**: one line in `STYLE_SECTIONS` (`ui/inspector.js`).
- **Block**: `registerBlock({type,label,group,create,compile,render})` in `src/blocks/*.js` (menu grouped by `group`, order = import order in `blocks/index.js`). Tests iterate the registry, so it is covered automatically.
- **Operand (value kind)**: `registerOperand({kind,label,create,compile,render})` in `blocks/operands.js`.
- **Event trigger**: `registerEvent({id,label,group,needs,compile})` in `blocks/events.js` (`needs` = header fields the stack shows). No other file changes.
- **Template**: `defineTemplate(title, desc, (rootId) => selectedId)` with `make()/stack()/blk()` from `templates/kit.js`, list it in `templates/index.js`.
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
