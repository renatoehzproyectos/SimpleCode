// project → full HTML document string.
//   mode "edit"   → bridge script + selection CSS injected, user scripts NOT run
//   mode "play"   → user scripts run, no bridge
//   mode "export" → clean standalone page (what the "Export" button downloads)
import { esc } from "./util.js";
import { renderCss } from "./css.js";
import { renderElementHtml } from "./html.js";
import { compileScripts } from "./blocks.js";
import BRIDGE_JS from "../editor/bridge-iframe.js?raw";
import BRIDGE_CSS from "../editor/bridge-iframe.css?raw";

// Never write a literal closing script tag in this file's source/strings.
const SCRIPT_OPEN = "<" + "script>";
const SCRIPT_CLOSE = "<" + "/script>";

export function genDocument(project, mode) {
  const root = project.elements[project.rootId];
  const bodyInner = (root.children || []).map((c) => renderElementHtml(project, c)).join("");
  const rootCls = (root.classes || []).join(" ");

  let style = renderCss(project);
  if (project.extraCss) style += "\n/* --- Imported CSS (media/hover/keyframes...) --- */\n" + project.extraCss;
  if (mode === "edit") style += "\n" + BRIDGE_CSS;

  const script = mode === "edit"
    ? BRIDGE_JS
    : compileScripts(project) + (project.rawScript ? "\n\n/* --- Imported JavaScript --- */\n" + project.rawScript : "");

  const cssLinks = (project.externalCssUrls || []).map((u) => `<link rel="stylesheet" href="${esc(u)}">`).join("\n");
  // External <script src> must come BEFORE our inline script (parser-blocking, runs in document order),
  // so libraries like Angular/jQuery are ready before rawScript runs.
  const jsTags = (project.externalJsUrls || []).map((u) => `<script src="${esc(u)}">${SCRIPT_CLOSE}`).join("\n");

  const html = [
    "<!DOCTYPE html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="UTF-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
    `<title>${esc(project.name)}</title>`,
  ];
  if (cssLinks) html.push(cssLinks);
  html.push(`<style>\n${style}\n</style>`, "</head>");
  html.push(`<body id="el_${project.rootId}"${rootCls ? ` class="${esc(rootCls)}"` : ""}>${bodyInner}</body>`);
  if (jsTags) html.push(jsTags);
  html.push(`${SCRIPT_OPEN}\n${script}\n${SCRIPT_CLOSE}`, "</html>");
  return html.join("\n");
}
