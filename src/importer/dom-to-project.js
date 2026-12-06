// HTML + CSS + JS text → Studio project.
// Uses a hidden iframe so the browser's real CSS engine resolves which rules match which element.
// Browser-only (needs a real DOM + CSSOM).

const LEAF_MAP = {
  p: "text", h1: "heading", h2: "heading", h3: "heading", h4: "heading", h5: "heading", h6: "heading",
  button: "button", img: "image", input: "input", textarea: "textarea", a: "link", video: "video", canvas: "canvas",
  span: "icon", em: "icon", strong: "icon", small: "icon", label: "icon", i: "icon", b: "icon",
};
const DYNAMIC_PSEUDO_RE = /:(hover|focus|active|visited|focus-within|focus-visible|target)\b/i;

function mapTag(tagName, hasElementChild) {
  if (tagName === "img" || tagName === "input") return LEAF_MAP[tagName];
  if (LEAF_MAP[tagName] && !hasElementChild) return LEAF_MAP[tagName];
  return "container";
}

/** Walk stylesheets: simple rules → per-element declarations; @media/:hover/@keyframes/... → extraOut (kept verbatim). */
function collectStyles(doc, extraOut) {
  const map = new Map();
  const addDecls = (el, cssText) => {
    let arr = map.get(el);
    if (!arr) map.set(el, (arr = []));
    (cssText || "").split(";").forEach((pair) => {
      const idx = pair.indexOf(":");
      if (idx < 0) return;
      const prop = pair.slice(0, idx).trim(), val = pair.slice(idx + 1).trim();
      if (prop && val) arr.push([prop, val]);
    });
  };
  const walk = (rules) => {
    for (const rule of rules) {
      if (rule.type === 1 /* STYLE_RULE */) {
        const sel = rule.selectorText || "";
        if (!sel || sel.includes("::") || DYNAMIC_PSEUDO_RE.test(sel)) { extraOut.push(rule.cssText); continue; }
        let matched;
        try { matched = doc.querySelectorAll(sel); } catch { extraOut.push(rule.cssText); continue; }
        matched.forEach((el) => addDecls(el, rule.style.cssText));
      } else if (rule.cssRules || rule.type === 5 /* KEYFRAMES */ || rule.type === 7 /* FONT_FACE */) {
        extraOut.push(rule.cssText);
      }
    }
  };
  for (const sheet of doc.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch { continue; }
    if (rules) walk(rules);
  }
  return map;
}

const inlineDecls = (el) => {
  const out = [];
  if (el.getAttribute("style")) for (let i = 0; i < el.style.length; i++) { const p = el.style.item(i); out.push([p, el.style.getPropertyValue(p)]); }
  return out;
};

function domToElement(domEl, matchMap) {
  const tagName = domEl.tagName.toLowerCase();
  const hasElementChild = [...domEl.childNodes].some((n) => n.nodeType === 1);
  const classes = [...(domEl.classList || [])];
  const e = {
    tag: mapTag(tagName, hasElementChild), rawTag: tagName, children: [], style: {}, attrs: {}, classes, text: "",
    name: domEl.id || tagName + (classes[0] ? "." + classes[0] : ""),
  };
  for (const attr of domEl.attributes) {
    if (["class", "style", "id"].includes(attr.name)) continue;
    e.attrs[attr.name] = attr.value;
  }
  (matchMap.get(domEl) || []).concat(inlineDecls(domEl)).forEach(([k, v]) => { e.style[k] = v; });
  if (!hasElementChild) e.text = (domEl.textContent || "").trim();
  return e;
}

function importSubtree(domEl, parentId, project, matchMap) {
  const e = domToElement(domEl, matchMap);
  const id = project.nextId++;
  e.id = id; e.parent = parentId;
  project.elements[id] = e;
  project.elements[parentId].children.push(id);
  if (e.tag === "container") [...domEl.children].forEach((c) => importSubtree(c, id, project, matchMap));
}

export async function buildProjectFromParts({ html, css, js, name, externalCssUrls = [], externalJsUrls = [] }) {
  const srcDoc = new DOMParser().parseFromString(html, "text/html");
  // scripts are already collected by the caller (js param); don't let the hidden frame fetch them
  srcDoc.querySelectorAll("script").forEach((s) => s.remove());
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;left:-9999px;top:0;width:1200px;height:900px;visibility:hidden;";
  // allow-same-origin (no allow-scripts): we can read its CSSOM, but imported <script>s never run here
  // and relative <script src>/<img> don't hit our server.
  frame.setAttribute("sandbox", "allow-same-origin");
  document.body.appendChild(frame);
  try {
    const bodyHtml = srcDoc.body ? srcDoc.body.outerHTML : "<body>" + (srcDoc.documentElement ? srcDoc.documentElement.innerHTML : "") + "</body>";
    const linkTags = externalCssUrls.map((u) => `<link rel="stylesheet" href="${u}">`).join("\n");
    const loaded = new Promise((res) => frame.addEventListener("load", res, { once: true }));
    // External <link>s go in too so the CSS engine sees e.g. Bootstrap's real rules.
    frame.srcdoc = `<!DOCTYPE html><html><head>${linkTags}<style>${css}</style></head>${bodyHtml}</html>`;
    await loaded;
    const wdoc = frame.contentDocument;

    const extra = [];
    const matchMap = collectStyles(wdoc, extra);
    const project = {
      name: name || "Proyecto importado", nextId: 1, rootId: 0, elements: {}, variables: [], scripts: [],
      extraCss: extra.join("\n\n"), rawScript: js, externalCssUrls, externalJsUrls,
    };
    const root = { id: 0, tag: "container", name: "Root", parent: null, children: [], style: {}, attrs: {}, classes: [...wdoc.body.classList], text: "" };
    (matchMap.get(wdoc.body) || []).concat(inlineDecls(wdoc.body)).forEach(([k, v]) => { root.style[k] = v; });
    project.elements[0] = root;

    [...wdoc.body.children].forEach((c) => importSubtree(c, 0, project, matchMap));
    return project;
  } finally {
    frame.remove();
  }
}
