// Project data shape + helpers that don't depend on app state.
//
// Project = {
//   name, nextId, rootId,
//   elements: { [id]: Element },
//   variables: [{ name, type: "string"|"number"|"boolean", initial }],
//   scripts:   [{ event, target, key, ms, children: Block[] }],
//   extraCss, rawScript, externalCssUrls, externalJsUrls   // preserved from imports
// }
// Element = { id, tag, name, parent, children: id[], style: {}, attrs: {}, classes: [], text, rawTag? }
// Block   = { id, type, ...fields }   (fields defined per block in src/blocks/*)

export function defaultProject() {
  return {
    name: "Untitled Project",
    nextId: 1,
    rootId: 0,
    elements: {
      0: {
        id: 0, tag: "container", name: "Root", parent: null, children: [],
        style: { "min-height": "100vh", padding: "24px", "background-color": "#ffffff", "font-family": "Arial, sans-serif" },
        attrs: {}, classes: [], text: "",
      },
    },
    variables: [],
    scripts: [],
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
  return out;
}

export const newBlockId = () => "b" + Math.random().toString(36).slice(2, 9);
