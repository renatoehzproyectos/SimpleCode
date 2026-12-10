import { reachableIds } from "../core/project.js";

// Order matters for the cascade: base → pseudo states → tablet → mobile.
export const VARIANTS = {
  hover: { label: "Hover", wrap: (sel, body) => `${sel}:hover{\n${body}\n}` },
  active: { label: "Active (pulsado)", wrap: (sel, body) => `${sel}:active{\n${body}\n}` },
  focus: { label: "Focus", wrap: (sel, body) => `${sel}:focus{\n${body}\n}` },
  tablet: { label: "Tablet (≤768px)", wrap: (sel, body) => `@media (max-width: 768px){\n${sel}{\n${body}\n}\n}` },
  mobile: { label: "Móvil (≤480px)", wrap: (sel, body) => `@media (max-width: 480px){\n${sel}{\n${body}\n}\n}` },
};

const decls = (style) => Object.keys(style).map((k) => `  ${k}: ${style[k]};`).join("\n");

/** CSS for ONE page: only the elements reachable from `rootId` (default: first page). */
export function renderCss(project, rootId = project.pages[0].rootId) {
  const ids = [...reachableIds(project, rootId)].sort((a, b) => a - b);
  const selOf = (id) => (id === rootId ? "body" : "#el_" + id);
  const lines = ["*{box-sizing:border-box;}", "body{margin:0;}"];

  for (const id of ids) {
    const style = project.elements[id].style || {};
    if (Object.keys(style).length) lines.push(`${selOf(id)}{\n${decls(style)}\n}`);
  }
  for (const [key, v] of Object.entries(VARIANTS)) {
    for (const id of ids) {
      const style = project.elements[id].variants?.[key];
      if (style && Object.keys(style).length) lines.push(v.wrap(selOf(id), decls(style)));
    }
  }
  return lines.join("\n");
}
