// "Proyecto y SEO" card in Assets: page title/description, language, favicon, fonts, head HTML, external libraries.
import { h, $, inputEl, selectEl } from "./dom.js";
import { state, pushHistory, currentPage } from "../core/state.js";
import { on, emit } from "../core/bus.js";

const LANGS = [["es", "Español"], ["en", "English"], ["pt", "Português"], ["fr", "Français"], ["de", "Deutsch"], ["it", "Italiano"], ["ja", "日本語"], ["zh", "中文"]];

const lines = (s) => s.split("\n").map((x) => x.trim()).filter(Boolean);

export function renderSettings() {
  const p = state.project, st = p.settings, page = currentPage();
  const edit = (fn) => { pushHistory(); fn(); emit("viewport"); };
  const row = (label, control) => h("div", { class: "field-row" }, h("label", {}, label), control);
  const area = (value, onChange, props) => {
    const ta = h("textarea", { class: "code-area", rows: "3", spellcheck: "false", ...props });
    ta.value = value;
    ta.addEventListener("change", () => onChange(ta.value));
    return ta;
  };

  $("#settingsBox").replaceChildren(
    h("div", { class: "mini", style: { margin: "2px 0 6px" } }, `Página actual: ${page.title || page.name}`),
    row("Título (pestaña/Google)", inputEl(page.title, (v) => edit(() => { page.title = v; }))),
    row("Descripción SEO", inputEl(page.description, (v) => edit(() => { page.description = v; }), { placeholder: "Resumen para buscadores" })),
    h("div", { class: "mini", style: { margin: "10px 0 6px" } }, "Todo el sitio"),
    row("Idioma", selectEl(LANGS, st.lang, (v) => edit(() => { st.lang = v; }))),
    row("Favicon (emoji)", inputEl(st.favicon, (v) => edit(() => { st.favicon = v.trim(); }), { placeholder: "🚀", maxlength: "4" })),
    row("Color del navegador", inputEl(st.themeColor || "#ffffff", (v) => edit(() => { st.themeColor = v; }), { type: "color" })),
    h("div", { class: "mini", style: { margin: "8px 0 2px" } }, "Google Fonts (una por línea, p. ej. Inter:wght@400;700). Luego úsala en Font Family."),
    area(st.fonts.join("\n"), (v) => edit(() => { st.fonts = lines(v); })),
    h("div", { class: "mini", style: { margin: "8px 0 2px" } }, "Librerías CSS externas (URL por línea: Bootstrap, Tailwind CDN, Animate.css…)"),
    area(p.externalCssUrls.join("\n"), (v) => edit(() => { p.externalCssUrls = lines(v); })),
    h("div", { class: "mini", style: { margin: "8px 0 2px" } }, "Librerías JS externas (URL por línea: jQuery, Chart.js, Three.js, Alpine…)"),
    area(p.externalJsUrls.join("\n"), (v) => edit(() => { p.externalJsUrls = lines(v); })),
    h("div", { class: "mini", style: { margin: "8px 0 2px" } }, "HTML extra para el <head> (analytics, meta tags…)"),
    area(st.headHtml, (v) => edit(() => { st.headHtml = v; }))
  );
}

export function initSettings() {
  on("assets", renderSettings);
}
