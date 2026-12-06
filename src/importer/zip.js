import JSZip from "jszip";
import { buildProjectFromParts } from "./dom-to-project.js";

const isExternal = (u) => /^https?:\/\//i.test(u) || u.startsWith("//");

/** Old BootstrapCDN hosts are dead; rewrite them to jsDelivr so imports of old projects keep working. */
function normalizeExternalUrl(u) {
  const full = u.startsWith("//") ? "https:" + u : u;
  const m = full.match(/^https?:\/\/(?:netdna\.)?bootstrapcdn\.com\/bootstrap\/([\d.]+)\/(css|js)\/(bootstrap[^/]*)$/i);
  return m ? `https://cdn.jsdelivr.net/npm/bootstrap@${m[1]}/dist/${m[2]}/${m[3]}` : full;
}

function resolveZipPath(baseDir, href) {
  if (isExternal(href) || href.startsWith("data:")) return null;
  const stack = [];
  (baseDir + href).split("/").forEach((seg) => {
    if (seg === "" || seg === ".") return;
    if (seg === "..") stack.pop(); else stack.push(seg);
  });
  return stack.join("/");
}

/** .zip → { project, label } */
export async function projectFromZip(file) {
  const zip = await JSZip.loadAsync(file);
  let htmlPath = null;
  zip.forEach((p) => { if (!htmlPath && /(^|\/)index\.html?$/i.test(p)) htmlPath = p; });
  if (!htmlPath) zip.forEach((p) => { if (!htmlPath && /\.html?$/i.test(p)) htmlPath = p; });
  if (!htmlPath) throw new Error("No se encontró ningún archivo .html dentro del ZIP.");

  const html = await zip.file(htmlPath).async("string");
  const baseDir = htmlPath.includes("/") ? htmlPath.slice(0, htmlPath.lastIndexOf("/") + 1) : "";
  const doc = new DOMParser().parseFromString(html, "text/html");

  const cssTexts = [], externalCssUrls = [];
  for (const link of doc.querySelectorAll('link[rel="stylesheet"]')) {
    const href = link.getAttribute("href");
    if (!href) continue;
    // External CSS/JS stay real <link>/<script> tags (no fetch → no CORS problems).
    if (isExternal(href)) externalCssUrls.push(normalizeExternalUrl(href));
    else {
      const r = resolveZipPath(baseDir, href);
      if (r && zip.file(r)) cssTexts.push(await zip.file(r).async("string"));
    }
  }
  doc.querySelectorAll("style").forEach((s) => cssTexts.push(s.textContent || ""));

  const jsTexts = [], externalJsUrls = [];
  for (const s of doc.querySelectorAll("script")) {
    const src = s.getAttribute("src");
    if (src) {
      if (isExternal(src)) externalJsUrls.push(normalizeExternalUrl(src));
      else {
        const r = resolveZipPath(baseDir, src);
        if (r && zip.file(r)) jsTexts.push(await zip.file(r).async("string"));
      }
    } else if (s.textContent && s.textContent.trim()) jsTexts.push(s.textContent);
  }

  const project = await buildProjectFromParts({
    html, css: cssTexts.join("\n"), js: jsTexts.join("\n;\n"),
    name: (file.name || "Proyecto importado").replace(/\.zip$/i, ""), externalCssUrls, externalJsUrls,
  });
  return { project, label: htmlPath };
}
