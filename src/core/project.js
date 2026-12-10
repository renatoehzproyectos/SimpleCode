// Project data shape + helpers that don't depend on app state.
//
// Project = {
//   name, nextId, rootId,                       // rootId = root of the FIRST page (kept for compatibility)
//   pages:    [{ id, name, title, description, rootId }],   // name = file name without .html ("index", "about")
//   elements: { [id]: Element },                // ALL pages' elements live here; each page has its own root element
//   variables:[{ name, type: "string"|"number"|"boolean"|"list", initial }],
//   scripts:  [{ event, page, target, key, ms, name, children: Block[] }],   // page = page id (null = every page)
//   settings: { lang, favicon, themeColor, headHtml, fonts: [] },
//   extraCss, rawScript, externalCssUrls, externalJsUrls     // preserved from imports / editable in Assets
// }
// Element = { id, tag, name, parent, children: id[], style: {}, variants?: { hover|active|focus|tablet|mobile: {} },
//             attrs: {}, classes: [], text, rawTag? }
// Block   = { id, type, ...fields }   (fields defined per block in src/blocks/*)

export const rootStyle = () => ({ "min-height": "100vh", padding: "24px", "background-color": "#ffffff", "font-family": "Arial, sans-serif" });

export const defaultSettings = () => ({ lang: "es", favicon: "", themeColor: "", headHtml: "", fonts: [] });

export function defaultProject() {
  return {
    name: "Untitled Project",
    nextId: 1,
    rootId: 0,
    pages: [{ id: "p1", name: "index", title: "", description: "", rootId: 0 }],
    elements: {
      0: { id: 0, tag: "container", name: "Root", parent: null, children: [], style: rootStyle(), attrs: {}, classes: [], text: "" },
    },
    variables: [],
    scripts: [],
    settings: defaultSettings(),
    extraCss: "",
    rawScript: "",
    externalCssUrls: [],
    externalJsUrls: [],
  };
}

/** Fill in fields that older saved projects may lack. Always call on anything loaded from storage/disk. */
export function normalizeProject(p) {
  const base = defaultProject();
  const out = { ...base, ...p };
  for (const k of ["variables", "scripts", "externalCssUrls", "externalJsUrls"]) if (!Array.isArray(out[k])) out[k] = [];
  for (const k of ["extraCss", "rawScript"]) if (typeof out[k] !== "string") out[k] = "";
  out.settings = { ...defaultSettings(), ...(p.settings || {}) };
  if (!Array.isArray(out.settings.fonts)) out.settings.fonts = [];
  // look at the INPUT: `out` already has the default page (which would hide an old project's real root)
  if (!Array.isArray(p.pages) || !p.pages.length) {
    out.pages = [{ id: "p1", name: "index", title: "", description: "", rootId: p.rootId ?? 0 }];
  }
  out.rootId = out.pages[0].rootId;
  return out;
}

export const newBlockId = () => "b" + Math.random().toString(36).slice(2, 9);

/** ids of an element and all its descendants */
export function reachableIds(project, rootId) {
  const seen = new Set();
  const walk = (id) => {
    const e = project.elements[id];
    if (!e || seen.has(id)) return;
    seen.add(id);
    (e.children || []).forEach(walk);
  };
  walk(rootId);
  return seen;
}

export const isPageRoot = (project, id) => project.pages.some((p) => p.rootId === id);

/** "About us!" → "about-us" (safe file name) */
export const slug = (s) =>
  String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "page";

export const pageFile = (page) => `${page.name}.html`;
