// Blocks → real JavaScript. Pure functions (no DOM, no global state) so they are unit-testable.
import { jsStr, indent } from "./util.js";
import { getBlock } from "../blocks/registry.js";
import { getOperand } from "../blocks/operands.js";
import { getEvent, eventList } from "../blocks/events.js";
import { compileConditionWith } from "../blocks/conditions.js";
import "../blocks/index.js"; // make sure every block / operand / event is registered

export const elGetter = (target) => `document.getElementById('el_'+${JSON.stringify(target)})`;

export function compileOperand(op) {
  if (!op) return "undefined";
  const def = getOperand(op.kind);
  return def ? def.compile(op, { op: compileOperand, el: elGetter, str: jsStr }) : "undefined";
}

export const compileCondition = (c) => compileConditionWith(c, compileOperand);

/** Context handed to every block's compile(b, c). `depth` is the nesting level (use it for unique loop vars). */
function makeCtx(depth) {
  return {
    depth,
    op: compileOperand,
    cond: compileCondition,
    el: elGetter,
    str: jsStr,
    indent,
    blocks: (list) => compileBlocks(list, depth + 1),
    /** run `code` with `t` = the element, only if it exists */
    guard: (target, code) => `{ const t = ${elGetter(target)}; if (t) { ${code} } }`,
  };
}

export function compileBlock(b, depth = 0) {
  const def = getBlock(b.type);
  return def ? def.compile(b, makeCtx(depth)) : "";
}

export function compileBlocks(list, depth = 0) {
  return (list || []).map((b) => compileBlock(b, depth)).filter(Boolean).join("\n");
}

/** list variable initial: JSON array or comma separated text */
function parseList(initial) {
  const s = String(initial == null ? "" : initial).trim();
  if (s.startsWith("[")) { try { const v = JSON.parse(s); if (Array.isArray(v)) return v; } catch { /* fall through */ } }
  return s ? s.split(",").map((x) => x.trim()).filter(Boolean) : [];
}

export function compileScripts(project, pageId) {
  const out = [];
  (project.variables || []).forEach((v) => {
    const val =
      v.type === "number" ? parseFloat(v.initial) || 0
      : v.type === "boolean" ? (v.initial === "true" || v.initial === true)
      : v.type === "list" ? JSON.stringify(parseList(v.initial))
      : jsStr(v.initial || "");
    out.push(`let v_${v.name} = ${val};`);
  });

  const ctx = { el: elGetter, str: jsStr, indent };
  const scripts = project.scripts.filter((s) => s.page == null || pageId == null || s.page === pageId);
  const compiled = scripts.map((s) => {
    const def = getEvent(s.event);
    return { order: def?.order ?? 2, code: def ? def.compile(s, compileBlocks(s.children), ctx) : "" };
  });
  [0, 1, 2].forEach((order) => compiled.filter((x) => x.order === order && x.code).forEach((x) => out.push(x.code)));
  return out.join("\n\n");
}

export { eventList };
