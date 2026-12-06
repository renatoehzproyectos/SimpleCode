import { buildProjectFromParts } from "./dom-to-project.js";

const readText = (file) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error("No se pudo leer " + file.name));
    r.readAsText(file);
  });

const base = (path) => path.split("/").pop().toLowerCase();

/** One .html (+ optional .css/.js picked alongside it, or everything embedded) → { project, label } */
export async function projectFromLooseFiles(files) {
  const htmlFile = files.find((f) => /\.html?$/i.test(f.name));
  if (!htmlFile) throw new Error("Selecciona al menos un archivo .html (puede incluir su .css y .js junto a él).");

  const fileMap = {}; // lowercase basename → text
  for (const f of files) if (f !== htmlFile) fileMap[f.name.toLowerCase()] = await readText(f);
  const used = {};
  const html = await readText(htmlFile);
  const doc = new DOMParser().parseFromString(html, "text/html");

  const cssTexts = [];
  doc.querySelectorAll('link[rel="stylesheet"]').forEach((l) => {
    const b = base(l.getAttribute("href") || "");
    if (b && fileMap[b] !== undefined) { cssTexts.push(fileMap[b]); used[b] = true; }
  });
  doc.querySelectorAll("style").forEach((s) => cssTexts.push(s.textContent || ""));

  const jsTexts = [];
  doc.querySelectorAll("script").forEach((s) => {
    const src = s.getAttribute("src");
    if (src) {
      const b = base(src);
      if (b && fileMap[b] !== undefined) { jsTexts.push(fileMap[b]); used[b] = true; }
    } else if (s.textContent && s.textContent.trim()) jsTexts.push(s.textContent);
  });
  // any picked .css/.js the HTML didn't reference: include anyway so nothing is lost
  for (const b of Object.keys(fileMap)) {
    if (used[b]) continue;
    if (/\.css$/i.test(b)) cssTexts.push(fileMap[b]);
    else if (/\.js$/i.test(b)) jsTexts.push(fileMap[b]);
  }

  const project = await buildProjectFromParts({
    html, css: cssTexts.join("\n"), js: jsTexts.join("\n;\n"), name: htmlFile.name.replace(/\.html?$/i, ""),
  });
  return { project, label: htmlFile.name };
}
