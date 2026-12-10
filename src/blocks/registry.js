// Block registry. Every block type is ONE registerBlock() call in a src/blocks/*.js file.
//
// registerBlock({
//   type:    "setText",                       // stored in project JSON — never rename once released
//   label:   "Set Text",                      // text in the "+ Add block…" menu
//   group:   "Elements",                      // optional: menu grouping label (cosmetic)
//   control: false,                           // true → drawn with the brown "control" style
//   create:  (project, selectedId) => ({ ...fields }),  // default extra fields (selectedId = element selected in the editor)
//   compile: (b, c) => "js code string",      // c = compile context, see compiler/blocks.js
//   render:  (b, row, h) => void,             // fill `row` with the block's UI, h = helpers, see ui/block-editor.js
// })

const registry = new Map();

export function registerBlock(def) {
  if (registry.has(def.type)) throw new Error("Duplicate block type: " + def.type);
  registry.set(def.type, def);
}

export const getBlock = (type) => registry.get(type);
export const blockList = () => [...registry.values()];
