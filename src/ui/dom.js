// Minimal DOM helpers (no framework).
export const $ = (sel, root = document) => root.querySelector(sel);

/** h("div", {class:"x", onClick: fn, style:{...}}, child1, [child2, child3], "text") */
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "value") el.value = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid);
  return el;
}

/** <select> from [{v, l}] or [[v, l]] or ["a","b"]; sets the value AFTER options exist. */
export function selectEl(options, value, onChange, props) {
  const norm = options.map((o) => (Array.isArray(o) ? { v: o[0], l: o[1] } : typeof o === "object" ? o : { v: o, l: o }));
  const el = h("select", props, norm.map((o) => h("option", { value: o.v }, o.l)));
  el.value = value == null ? "" : String(value);
  if (onChange) el.addEventListener("change", () => onChange(el.value));
  return el;
}

/** <input> with a change handler. */
export function inputEl(value, onChange, props) {
  const el = h("input", { type: "text", ...props });
  el.value = value == null ? "" : value;
  if (onChange) el.addEventListener("change", () => onChange(el.value));
  return el;
}
