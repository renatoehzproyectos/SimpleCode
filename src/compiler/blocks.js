// Blocks → real JavaScript. Pure functions (no DOM, no global state) so they are unit-testable.
import { jsStr, indent } from "./util.js";
import { getBlock } from "../blocks/registry.js";
import "../blocks/index.js"; // make sure every block is registered

export const elGetter = (target) => `document.getElementById('el_'+${JSON.stringify(target)})`;

const PROP_GETTERS = {
  text: (t) => `(${t} ? ${t}.textContent : '')`,
  value: (t) => `(${t} ? ${t}.value : '')`,
  "style-background-color": (t) => `(${t} ? ${t}.style.backgroundColor : '')`,
  "style-color": (t) => `(${t} ? ${t}.style.color : '')`,
  "style-width": (t) => `(${t} ? ${t}.style.width : '')`,
  "style-height": (t) => `(${t} ? ${t}.style.height : '')`,
  "style-opacity": (t) => `(${t} ? ${t}.style.opacity : '')`,
  "class-has": (t, op) => `(${t} ? ${t}.classList.contains(${jsStr(op.arg)}) : false)`,
  attribute: (t, op) => `(${t} ? ${t}.getAttribute(${jsStr(op.arg)}) : '')`,
};

export function compileOperand(op) {
  if (!op) return "undefined";
  switch (op.kind) {
    case "number": return String(parseFloat(op.value) || 0);
    case "string": return jsStr(op.value);
    case "boolean": return op.value ? "true" : "false";
    case "variable": return "v_" + op.name;
    case "prop": {
      const get = PROP_GETTERS[op.prop];
      return get ? get(elGetter(op.target), op) : "''";
    }
    default: return "undefined";
  }
}

const COMPARE = { "==": "==", "!=": "!=", ">": ">", "<": "<", ">=": ">=", "<=": "<=" };

export function compileCondition(c) {
  if (!c) return "true";
  if (c.op === "TRUTHY") return compileOperand(c.left);
  return `(${compileOperand(c.left)} ${COMPARE[c.op] || "=="} ${compileOperand(c.right)})`;
}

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
  };
}

export function compileBlock(b, depth = 0) {
  const def = getBlock(b.type);
  return def ? def.compile(b, makeCtx(depth)) : "";
}

export function compileBlocks(list, depth = 0) {
  return (list || []).map((b) => compileBlock(b, depth)).join("\n");
}

export function compileScripts(project) {
  const out = [];
  (project.variables || []).forEach((v) => {
    const val =
      v.type === "number" ? parseFloat(v.initial) || 0
      : v.type === "boolean" ? (v.initial === "true" || v.initial === true)
      : jsStr(v.initial || "");
    out.push(`let v_${v.name} = ${val};`);
  });

  project.scripts.forEach((s) => {
    const body = compileBlocks(s.children);
    if (s.event === "load") {
      out.push(`window.addEventListener('load', function(){\n${indent(body)}\n});`);
    } else if (s.event === "interval") {
      out.push(`setInterval(function(){\n${indent(body)}\n}, ${parseInt(s.ms) || 1000});`);
    } else if (s.event === "keydown") {
      const inner = indent(`if(e.key === ${jsStr(s.key)}){\n${indent(body)}\n}`);
      out.push(`document.addEventListener('keydown', function(e){\n${inner}\n});`);
    } else {
      if (s.target == null) return;
      out.push(`${elGetter(s.target)}.addEventListener('${s.event}', function(e){\n${indent(body)}\n});`);
    }
  });
  return out.join("\n\n");
}
