// Small declarative kit for writing templates.
//   defineTemplate(title, desc, (rootId, ids) => selectedId)   → { title, desc, apply() }
//   make(parentId, { tag, key?, name?, text?, attrs?, style?, variants?, classes?, children? }, ids)
//   stack(event, target, blocks, extra)  ·  blk(type, fields)  ·  variable(name, type, initial)  ·  css(snippet)
import { state, pushHistory, currentPage, currentRootId } from "../core/state.js";
import { addElement, deleteElementRec } from "../core/elements.js";
import { newBlockId } from "../core/project.js";
import { numOp, strOp, boolOp } from "../blocks/operands.js";
import { defaultCondition } from "../blocks/conditions.js";

export { numOp, strOp, boolOp };

export const varOp = (name) => ({ kind: "variable", name });
export const propOp = (target, prop) => ({ kind: "prop", target, prop, arg: "" });

export function make(parentId, spec, ids = {}) {
  const id = addElement(spec.tag, parentId);
  const e = state.project.elements[id];
  if (spec.children) [...e.children].forEach(deleteElementRec); // drop the kind's default children
  if (spec.name) e.name = spec.name;
  if (spec.text !== undefined) e.text = spec.text;
  if (spec.classes) e.classes = spec.classes;
  if (spec.variants) e.variants = spec.variants;
  Object.assign(e.attrs, spec.attrs || {});
  Object.assign(e.style, spec.style || {});
  if (spec.key) ids[spec.key] = id;
  (spec.children || []).forEach((c) => make(id, c, ids));
  return id;
}

export const blk = (type, fields) => ({ id: newBlockId(), type, ...fields });

export function stack(event, target, children, extra = {}) {
  state.project.scripts.push({ event, page: currentPage().id, target, key: "", ms: 1000, name: "", ...extra, children });
}

export function variable(name, type, initial) {
  const p = state.project;
  if (!p.variables.some((v) => v.name === name)) p.variables.push({ name, type, initial: String(initial) });
}

export function css(snippet) {
  if (!state.project.extraCss.includes(snippet)) state.project.extraCss += (state.project.extraCss ? "\n" : "") + snippet;
}

export const cond = (left, op, right) => ({ ...defaultCondition(), left, op, right });

export function defineTemplate(title, desc, build) {
  return {
    title, desc,
    apply() {
      pushHistory();
      return build(currentRootId(), {});
    },
  };
}
