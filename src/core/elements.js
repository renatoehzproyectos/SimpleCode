import { state, currentRootId } from "./state.js";
import { isPageRoot } from "./project.js";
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
  if (!p || isLeafTag(p.tag)) parentId = currentRootId();
  const id = state.project.nextId++;
  const e = { ...newElementDefaults(tag), id, parent: parentId };
  state.project.elements[id] = e;
  getEl(parentId).children.push(id);
  // default children (table rows, nav links, list items…)
  TAGS[tag]?.scaffold?.(id, (t, parent, patch = {}) => {
    const cid = addElement(t, parent);
    const c = getEl(cid);
    if (patch.text !== undefined) c.text = patch.text;
    Object.assign(c.attrs, patch.attrs || {});
    Object.assign(c.style, patch.style || {});
    return cid;
  });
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
  if (!np || isLeafTag(np.tag)) np = getEl(currentRootId());
  if (index == null || index < 0 || index > np.children.length) np.children.push(id);
  else np.children.splice(index, 0, id);
  e.parent = np.id;
}

/**
 * Keyboard/touch-friendly alternative to drag & drop.
 * dir: "up" | "down" (reorder among siblings) · "in" (become last child of the previous sibling)
 *      · "out" (move next to its parent, in the grandparent). Returns true if something moved.
 */
export function moveElement(id, dir) {
  const e = getEl(id);
  if (!e || isPageRoot(state.project, id)) return false;
  const parent = getEl(e.parent);
  const sibs = parent.children;
  const idx = sibs.indexOf(id);
  if (dir === "up" && idx > 0) { [sibs[idx - 1], sibs[idx]] = [sibs[idx], sibs[idx - 1]]; return true; }
  if (dir === "down" && idx < sibs.length - 1) { [sibs[idx + 1], sibs[idx]] = [sibs[idx], sibs[idx + 1]]; return true; }
  if (dir === "in" && idx > 0) {
    const prev = getEl(sibs[idx - 1]);
    if (isLeafTag(prev.tag)) return false;
    reparent(id, prev.id, null);
    return true;
  }
  if (dir === "out" && !isPageRoot(state.project, parent.id)) {
    const gp = getEl(parent.parent);
    reparent(id, gp.id, gp.children.indexOf(parent.id) + 1);
    return true;
  }
  return false;
}
