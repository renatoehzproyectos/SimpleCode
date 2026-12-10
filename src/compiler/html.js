import { esc } from "./util.js";
import { BOOL_ATTRS, isLeafTag } from "../core/tags.js";
import { actualTagName, isVoidEl } from "../core/elements.js";

const optionsHtml = (csv) =>
  String(csv || "").split(",").map((o) => o.trim()).filter(Boolean).map((o) => `<option>${esc(o)}</option>`).join("");

export function renderElementHtml(project, id) {
  const e = project.elements[id];
  const tag = actualTagName(e);
  const cls = (e.classes || []).join(" ");
  const parts = [`id="el_${e.id}"`];
  if (cls) parts.push(`class="${esc(cls)}"`);

  // sensible fallbacks for elements created from scratch (imports already carry real attrs)
  let a = e.attrs || {};
  if (e.tag === "image" && a.src === undefined) a = { src: "", alt: "", ...a };
  if (e.tag === "input" && a.type === undefined) a = { type: "text", ...a };
  if (e.tag === "link" && a.href === undefined) a = { href: "#", ...a };

  for (const k of Object.keys(a)) {
    if (k === "class" || k === "id" || k === "style") continue;
    if (k === "options" && e.tag === "select") continue; // editor-only: becomes <option>s
    const v = a[k];
    if (v === undefined || v === null || v === false) continue;
    if (BOOL_ATTRS.includes(k)) {
      if (v === true || v === "true" || v === k || v === "") parts.push(esc(k));
      continue;
    }
    parts.push(`${k}="${esc(v)}"`);
  }
  const attrStr = parts.join(" ");

  if (isVoidEl(e)) return `<${tag} ${attrStr} />`;

  let inner;
  if (e.tag === "select" && !(e.children || []).length) inner = optionsHtml(a.options);
  else if (isLeafTag(e.tag)) inner = esc(e.text || "");
  else inner = esc(e.text || "") + (e.children || []).map((c) => renderElementHtml(project, c)).join("");
  return `<${tag} ${attrStr}>${inner}</${tag}>`;
}
