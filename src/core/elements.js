import { state } from "./state.js";
import { TAGS, isLeafTag, tagHtml, VOID_HTML_TAGS } from "./tags.js";

/** Real HTML tag of an element (imports keep their original tag in `rawTag`). */
export const actualTagName = (e) => (e.rawTag || tagHtml(e.tag)).toLowerCase();
export const isVoidEl = (e) => VOID_HTML_TAGS.includes(actualTagName(e));

export const getEl = (id) => state.project.elements[id];

export function allElementsList(project = state.project) {
  return Object.values(project.elements).sort((a, b) => a.id - b.id);
}

export function newElementDefaults(tag) {
  const def = TAGS[tag];
  return { tag, name: tag.charAt(0).toUpperCase() + tag.slice(1), children: [], classes: [], ...def.defaults() };
}

export function addElement(tag, parentId) {
  const p = getEl(parentId);
  if (!p || isLeafTag(p.tag)) parentId = state.project.rootId;
  const id = state.project.nextId++;
  const e = { ...newElementDefaults(tag), id, parent: parentId };
  state.project.elements[id] = e;
  getEl(parentId).children.push(id);
  return id;
}

export function deleteElementRec(id) {
  const e = getEl(id);
  if (!e) return;
  (e.children || []).slice().forEach(deleteElementRec);
  const p = getEl(e.parent);
  if (p) p.children = p.children.filter((c) => c !== id);
  delete state.project.elements[id];
  state.project.scripts.forEach((s) => { if (s.target == id) s.target = null; });
}

export function reparent(id, newParentId, index) {
  const e = getEl(id);
  if (!e || id === newParentId) return;
  // never move an element inside its own descendant
  for (let cur = newParentId; cur != null; cur = getEl(cur)?.parent) if (cur === id) return;

  const old = getEl(e.parent);
  if (old) old.children = old.children.filter((c) => c !== id);

  let np = getEl(newParentId);
  if (!np || isLeafTag(np.tag)) np = getEl(state.project.rootId);
  if (index == null || index < 0 || index > np.children.length) np.children.push(id);
  else np.children.splice(index, 0, id);
  e.parent = np.id;
}
