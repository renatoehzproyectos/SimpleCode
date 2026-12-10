// Right panel. Style tab is DATA-DRIVEN: to add a CSS control, add a line to STYLE_SECTIONS.
// Attributes tab: per-kind extra fields come from ATTR_FIELDS; any attribute can be added in "Custom attributes".
import { h, $, selectEl, inputEl } from "./dom.js";
import { state, pushHistory, setStatus } from "../core/state.js";
import { isLeafTag, hasOwnText } from "../core/tags.js";
import { VARIANTS } from "../compiler/css.js";
import { pickDataUrl } from "./upload.js";
import { on, emit } from "../core/bus.js";

const styleTab = $("#styleTab");
const attrsTab = $("#attrsTab");

// [label, css-prop, kind?, options?]   kind: undefined → text | "color" | "select" | "image" (text + 📎 upload)
const SIZES = [["Width", "width"], ["Height", "height"], ["Min W", "min-width"], ["Max W", "max-width"], ["Min H", "min-height"], ["Max H", "max-height"]];
const STYLE_SECTIONS = [
  ["Layout", [
    ["Display", "display", "select", ["block", "inline-block", "inline", "flex", "inline-flex", "grid", "none"]],
    ["Position", "position", "select", ["static", "relative", "absolute", "fixed", "sticky"]],
    ["Top", "top"], ["Left", "left"], ["Right", "right"], ["Bottom", "bottom"], ["Z-index", "z-index"],
    ["Overflow", "overflow", "select", ["visible", "hidden", "auto", "scroll"]],
    ...SIZES,
    ["Aspect ratio", "aspect-ratio"],
  ]],
  ["Flex / Grid", [
    ["Direction", "flex-direction", "select", ["row", "column", "row-reverse", "column-reverse"]],
    ["Wrap", "flex-wrap", "select", ["nowrap", "wrap", "wrap-reverse"]],
    ["Justify", "justify-content", "select", ["flex-start", "center", "flex-end", "space-between", "space-around", "space-evenly"]],
    ["Align items", "align-items", "select", ["stretch", "flex-start", "center", "flex-end", "baseline"]],
    ["Align self", "align-self", "select", ["auto", "stretch", "flex-start", "center", "flex-end"]],
    ["Flex", "flex"], ["Gap", "gap"],
    ["Grid columns", "grid-template-columns"], ["Grid rows", "grid-template-rows"],
  ]],
  ["Spacing", [["Margin", "margin"], ["Padding", "padding"]]],
  ["Appearance", [
    ["Background", "background-color", "color"], ["Gradient / BG", "background"], ["BG Image", "background-image", "image"],
    ["BG Size", "background-size", "select", ["cover", "contain", "auto", "100% 100%"]],
    ["BG Position", "background-position", "select", ["center", "top", "bottom", "left", "right"]],
    ["BG Repeat", "background-repeat", "select", ["no-repeat", "repeat", "repeat-x", "repeat-y"]],
    ["Text Color", "color", "color"],
    ["Border", "border"], ["Border Radius", "border-radius"], ["Outline", "outline"],
    ["Box Shadow", "box-shadow"], ["Opacity", "opacity"], ["Filter", "filter"], ["Backdrop", "backdrop-filter"],
    ["Cursor", "cursor", "select", ["pointer", "default", "text", "move", "not-allowed", "grab"]],
  ]],
  ["Typography", [
    ["Font Size", "font-size"], ["Font Weight", "font-weight", "select", ["300", "400", "500", "600", "700", "800", "900"]],
    ["Font Style", "font-style", "select", ["normal", "italic"]],
    ["Text Align", "text-align", "select", ["left", "center", "right", "justify"]],
    ["Font Family", "font-family"], ["Line Height", "line-height"], ["Letter Spacing", "letter-spacing"],
    ["Decoration", "text-decoration", "select", ["none", "underline", "line-through"]],
    ["Transform", "text-transform", "select", ["none", "uppercase", "lowercase", "capitalize"]],
    ["White space", "white-space", "select", ["normal", "nowrap", "pre", "pre-wrap"]],
  ]],
  ["Images / Video", [
    ["Object fit", "object-fit", "select", ["cover", "contain", "fill", "none"]], ["Object position", "object-position"],
  ]],
  ["Transform / Animation", [
    ["Transform", "transform"], ["Origin", "transform-origin"], ["Transition", "transition"], ["Animation", "animation"],
  ]],
];

const IMAGE_ACCEPT = "image/*", VIDEO_ACCEPT = "video/*", AUDIO_ACCEPT = "audio/*";
// Extra Attributes-tab fields per element kind.
//   { label, attr }                  → el.attrs[attr]
//   { label, attr, options }         → select
//   { label, attr, upload }          → text + 📎 upload button (accept string)
//   { label, text: true }            → el.text
const FORM_NAME = { label: "Name (form field)", attr: "name" };
const ATTR_FIELDS = {
  image: [{ label: "Src (URL)", attr: "src", upload: IMAGE_ACCEPT }, { label: "Alt text", attr: "alt" }, { label: "Lazy load", attr: "loading", options: ["", "lazy", "eager"] }],
  input: [
    { label: "Placeholder", attr: "placeholder" }, { label: "Default value", attr: "value" },
    { label: "Input Type", attr: "type", options: ["text", "number", "email", "password", "tel", "url", "search", "date", "time", "datetime-local", "color", "file", "range"] },
    FORM_NAME, { label: "Required", attr: "required", options: ["", "true"] }, { label: "Min", attr: "min" }, { label: "Max", attr: "max" },
  ],
  textarea: [{ label: "Placeholder", attr: "placeholder" }, { label: "Default text", text: true }, FORM_NAME, { label: "Rows", attr: "rows" }],
  select: [{ label: "Options (comma separated)", attr: "options" }, FORM_NAME],
  checkbox: [FORM_NAME, { label: "Checked", attr: "checked", options: ["", "true"] }],
  radio: [FORM_NAME, { label: "Value", attr: "value" }, { label: "Checked", attr: "checked", options: ["", "true"] }],
  range: [FORM_NAME, { label: "Min", attr: "min" }, { label: "Max", attr: "max" }, { label: "Step", attr: "step" }, { label: "Value", attr: "value" }],
  progress: [{ label: "Value", attr: "value" }, { label: "Max", attr: "max" }],
  form: [{ label: "Action (URL)", attr: "action" }, { label: "Method", attr: "method", options: ["", "get", "post"] }],
  button: [{ label: "Type", attr: "type", options: ["", "button", "submit", "reset"] }],
  link: [{ label: "Href (URL / page.html / #id)", attr: "href", list: "pageFiles" }, { label: "Target", attr: "target", options: ["", "_blank", "_self"] }],
  video: [{ label: "Src (URL)", attr: "src", upload: VIDEO_ACCEPT }, { label: "Poster", attr: "poster", upload: IMAGE_ACCEPT },
    { label: "Controls", attr: "controls", options: ["true", ""] }, { label: "Autoplay", attr: "autoplay", options: ["", "true"] },
    { label: "Loop", attr: "loop", options: ["", "true"] }, { label: "Muted", attr: "muted", options: ["", "true"] }],
  audio: [{ label: "Src (URL)", attr: "src", upload: AUDIO_ACCEPT }, { label: "Controls", attr: "controls", options: ["true", ""] },
    { label: "Autoplay", attr: "autoplay", options: ["", "true"] }, { label: "Loop", attr: "loop", options: ["", "true"] }],
  iframe: [{ label: "Src (URL)", attr: "src" }, { label: "Title", attr: "title" }],
  canvas: [{ label: "Width (px)", attr: "width" }, { label: "Height (px)", attr: "height" }],
  label: [{ label: "For (element id)", attr: "for" }],
};
const KINDS_WITHOUT_TEXT_ROW = new Set(["image", "input", "checkbox", "radio", "range", "progress", "select", "divider", "iframe", "video", "audio", "canvas"]);
const COMMON_TAGS = ["div", "section", "article", "aside", "main", "header", "footer", "nav", "span", "p", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "button", "a", "strong", "em", "small", "code", "pre", "blockquote", "figure", "figcaption", "label", "details", "summary"];

const commit = (fn) => { pushHistory(); fn(); emit("viewport"); };

/* ---------- Style tab ---------- */
/** style object being edited: base style, or a variant (hover / tablet…) */
function targetStyle(el, create) {
  if (state.variant === "base") return el.style;
  if (create) { el.variants ||= {}; el.variants[state.variant] ||= {}; }
  return el.variants?.[state.variant] || {};
}

function styleRow(el, [label, prop, kind, options]) {
  const cur = targetStyle(el, false)[prop];
  const apply = (v) => commit(() => {
    const st = targetStyle(el, true);
    if (v === "") delete st[prop]; else st[prop] = v;
  });
  let control;
  if (kind === "select") {
    control = selectEl([{ v: "", l: state.variant === "base" ? "(default)" : (el.style[prop] ? `(${el.style[prop]})` : "(default)") }, ...options.map((o) => ({ v: o, l: o }))], cur || "", apply);
  } else {
    control = inputEl(cur !== undefined ? cur : "", apply, { type: kind === "color" ? "color" : "text", placeholder: state.variant !== "base" ? el.style[prop] || "" : "" });
    if (kind === "color" && !control.value) control.value = "#000000";
  }
  const row = h("div", { class: "field-row" }, h("label", {}, label), control);
  if (kind === "image") {
    row.append(h("button", {
      title: "Subir imagen", class: "upload-btn",
      onClick: async () => {
        const url = await pickDataUrl(IMAGE_ACCEPT);
        if (url) { apply(`url("${url}")`); emit("inspector"); }
      },
    }, "📎"));
  }
  return row;
}

function variantBar() {
  const opts = [["base", "Normal (siempre)"], ...Object.entries(VARIANTS).map(([k, v]) => [k, v.label])];
  const el = selectEl(opts, state.variant, (v) => { state.variant = v; emit("inspector"); });
  const note = state.variant === "base" ? null
    : h("div", { class: "mini variant-note" }, state.variant === "hover" || state.variant === "active" || state.variant === "focus"
      ? "Solo se aplica en este estado. Se ve en Play." : "Solo se aplica en pantallas de este tamaño o menores. Cambia el dispositivo arriba para verlo.");
  return h("div", { class: "variant-bar" }, h("label", {}, "Editar estilo para"), el, note);
}

function renderStyleTab(el) {
  styleTab.append(variantBar());
  STYLE_SECTIONS.forEach(([title, fields]) => styleTab.append(h("h4", {}, title), ...fields.map((f) => styleRow(el, f))));

  // free-form CSS property
  const st = targetStyle(el, false);
  const pname = h("input", { placeholder: "property (e.g. z-index)", style: { width: "45%" } });
  const pval = h("input", { placeholder: "value" });
  styleTab.append(
    h("h4", {}, "Custom CSS property"),
    h("div", { class: "field-row" }, pname, pval, h("button", {
      onClick: () => { if (!pname.value) return; pushHistory(); targetStyle(el, true)[pname.value] = pval.value; emit("inspector"); emit("viewport"); },
    }, "+")),
    ...Object.keys(st).map((k) =>
      h("div", { class: "field-row" },
        h("label", { style: { width: "auto", flex: "1" } }, `${k}: ${String(st[k]).slice(0, 60)}`),
        h("button", { onClick: () => { pushHistory(); delete targetStyle(el, true)[k]; emit("inspector"); emit("viewport"); } }, "✕")
      )
    )
  );
}

/* ---------- Attributes tab ---------- */
function renderAttrsTab(el) {
  const row = (label, control, extra) => attrsTab.append(h("div", { class: "field-row" }, h("label", {}, label), control, extra));
  const textRow = (label, value, set, extra, props) =>
    row(label, inputEl(value, (v) => { commit(() => set(v)); emit("hierarchy"); }, props), extra);

  textRow("Name (editor)", el.name, (v) => { el.name = v; });
  row("CSS Classes", inputEl((el.classes || []).join(" "), (v) => commit(() => { el.classes = v.split(/\s+/).filter(Boolean); })));

  // advanced: swap the real HTML tag (div → section, h2 → h1…)
  const tagInput = inputEl(el.rawTag || "", (v) => commit(() => { v = v.trim().toLowerCase(); if (v) el.rawTag = v; else delete el.rawTag; }), { list: "htmlTags", placeholder: "(default)" });
  row("HTML tag", tagInput);

  const fields = ATTR_FIELDS[el.tag] || [];
  const showText = (isLeafTag(el.tag) || hasOwnText(el.tag)) && !KINDS_WITHOUT_TEXT_ROW.has(el.tag) && !fields.some((f) => f.text);
  if (showText) textRow("Text Content", el.text, (v) => { el.text = v; });

  el.attrs = el.attrs || {};
  fields.forEach((f) => {
    if (f.text) return textRow(f.label, el.text, (v) => { el.text = v; });
    if (f.options) {
      const cur = el.attrs[f.attr] === true ? "true" : (el.attrs[f.attr] ?? "");
      return row(f.label, selectEl(f.options.map((o) => ({ v: o, l: o || "(none)" })), cur, (v) => commit(() => { if (v === "") delete el.attrs[f.attr]; else el.attrs[f.attr] = v; })));
    }
    const upload = f.upload && h("button", {
      class: "upload-btn", title: "Subir archivo",
      onClick: async () => {
        const url = await pickDataUrl(f.upload);
        if (url) { pushHistory(); el.attrs[f.attr] = url; emit("inspector"); emit("viewport"); setStatus("Archivo incrustado en el proyecto."); }
      },
    }, "📎");
    textRow(f.label, el.attrs[f.attr], (v) => { el.attrs[f.attr] = v; }, upload, f.list ? { list: f.list } : undefined);
  });

  // any other attribute (data-*, aria-*, title, name, id-less hooks…)
  const known = new Set(fields.map((f) => f.attr));
  attrsTab.append(h("h4", {}, "Custom attributes"));
  Object.keys(el.attrs).filter((k) => !known.has(k)).forEach((k) => {
    const shown = typeof el.attrs[k] === "string" && el.attrs[k].startsWith("data:") ? "(embedded file)" : el.attrs[k];
    attrsTab.append(h("div", { class: "field-row" },
      h("label", { style: { width: "auto", flex: "1" } }, `${k} = ${String(shown).slice(0, 40)}`),
      h("button", { onClick: () => { pushHistory(); delete el.attrs[k]; emit("inspector"); emit("viewport"); } }, "✕")));
  });
  const an = h("input", { placeholder: "attribute (e.g. title)", style: { width: "45%" } });
  const av = h("input", { placeholder: "value" });
  attrsTab.append(h("div", { class: "field-row" }, an, av, h("button", {
    onClick: () => { if (!an.value.trim()) return; pushHistory(); el.attrs[an.value.trim()] = av.value; emit("inspector"); emit("viewport"); },
  }, "+")));
  attrsTab.append(h("datalist", { id: "pageFiles" }, state.project.pages.map((pg) => h("option", { value: `${pg.name}.html` }))));
  attrsTab.append(h("datalist", { id: "htmlTags" }, COMMON_TAGS.map((t) => h("option", { value: t }))));
}

export function renderInspector() {
  styleTab.replaceChildren();
  attrsTab.replaceChildren();
  const el = state.project.elements[state.selectedId];
  if (!el) {
    styleTab.append(h("div", { class: "empty-msg" }, "Select an element in the Hierarchy or Canvas to edit its style."));
    return;
  }
  renderStyleTab(el);
  renderAttrsTab(el);
}

export function initInspector() {
  on("inspector", renderInspector);
}
