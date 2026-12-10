// project → HTML documents.
//   mode "edit"   → bridge script + selection CSS injected, user scripts NOT run
//   mode "play"   → user scripts run + page-link interceptor, no bridge
//   mode "export" → clean standalone page (what "Export" downloads)
//   genSiteFiles  → multi-file site (one .html/.css/.js per page) for the ZIP export
import { esc } from "./util.js";
import { renderCss } from "./css.js";
import { renderElementHtml } from "./html.js";
import { compileScripts } from "./blocks.js";
import { pageFile } from "../core/project.js";
import BRIDGE_JS from "../editor/bridge-iframe.js?raw";
import BRIDGE_CSS from "../editor/bridge-iframe.css?raw";
import PLAY_JS from "../editor/play-iframe.js?raw";

// Never write a literal closing script tag in this file's source/strings.
const SCRIPT_OPEN = "<" + "script>";
const SCRIPT_CLOSE = "<" + "/script>";

const pageById = (project, pageId) => project.pages.find((p) => p.id === pageId) || project.pages[0];

function pageParts(project, mode, page) {
  const root = project.elements[page.rootId];
  let css = renderCss(project, page.rootId);
  if (project.extraCss) css += "\n/* --- Imported / custom CSS --- */\n" + project.extraCss;
  const userJs = compileScripts(project, page.id) + (project.rawScript ? "\n\n/* --- Imported JavaScript --- */\n" + project.rawScript : "");
  return {
    bodyInner: (root.children || []).map((c) => renderElementHtml(project, c)).join(""),
    bodyAttrs: `id="el_${page.rootId}"${(root.classes || []).length ? ` class="${esc(root.classes.join(" "))}"` : ""}`,
    css,
    userJs,
  };
}

const faviconHref = (emoji) =>
  "data:image/svg+xml," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>${emoji}</text></svg>`);

function headTags(project, page, extra) {
  const st = project.settings || {};
  const h = [
    '<meta charset="UTF-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
    `<title>${esc(page.title || project.name)}</title>`,
  ];
  if (page.description) h.push(`<meta name="description" content="${esc(page.description)}">`);
  if (st.themeColor) h.push(`<meta name="theme-color" content="${esc(st.themeColor)}">`);
  if (st.favicon) h.push(`<link rel="icon" href="${esc(faviconHref(st.favicon))}">`);
  (st.fonts || []).filter(Boolean).forEach((f) =>
    h.push(`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${esc(f.trim().replace(/ /g, "+"))}&display=swap">`));
  (project.externalCssUrls || []).forEach((u) => h.push(`<link rel="stylesheet" href="${esc(u)}">`));
  if (st.headHtml) h.push(st.headHtml);
  return h.concat(extra || []);
}

export function genDocument(project, mode, pageId) {
  const page = pageById(project, pageId);
  const { bodyInner, bodyAttrs, css, userJs } = pageParts(project, mode, page);

  let style = css;
  if (mode === "edit") style += "\n" + BRIDGE_CSS;
  const script = mode === "edit" ? BRIDGE_JS : (mode === "play" ? PLAY_JS + "\n" : "") + userJs;

  // External <script src> must come BEFORE our inline script (parser-blocking), so libraries are ready first.
  const jsTags = (project.externalJsUrls || []).map((u) => `<script src="${esc(u)}">${SCRIPT_CLOSE}`);
  const lang = esc((project.settings || {}).lang || "en");

  return [
    "<!DOCTYPE html>",
    `<html lang="${lang}">`,
    "<head>",
    ...headTags(project, page, [`<style>\n${style}\n</style>`]),
    "</head>",
    `<body ${bodyAttrs}>${bodyInner}</body>`,
    ...jsTags,
    `${SCRIPT_OPEN}\n${script}\n${SCRIPT_CLOSE}`,
    "</html>",
  ].join("\n");
}

/** { "index.html":…, "style.css":…, "script.js":…, "about.html":…, "about.css":… } — one trio per page. */
export function genSiteFiles(project) {
  const files = {};
  project.pages.forEach((page, i) => {
    const base = i === 0 ? null : page.name;
    const cssFile = base ? `${base}.css` : "style.css";
    const jsFile = base ? `${base}.js` : "script.js";
    const { bodyInner, bodyAttrs, css, userJs } = pageParts(project, "export", page);
    const jsTags = (project.externalJsUrls || []).map((u) => `<script src="${esc(u)}">${SCRIPT_CLOSE}`);
    files[pageFile(page)] = [
      "<!DOCTYPE html>",
      `<html lang="${esc((project.settings || {}).lang || "en")}">`,
      "<head>",
      ...headTags(project, page, [`<link rel="stylesheet" href="${cssFile}">`]),
      "</head>",
      `<body ${bodyAttrs}>${bodyInner}</body>`,
      ...jsTags,
      `<script src="${jsFile}">${SCRIPT_CLOSE}`,
      "</html>",
    ].join("\n");
    files[cssFile] = css + "\n";
    files[jsFile] = userJs + "\n";
  });
  return files;
}
