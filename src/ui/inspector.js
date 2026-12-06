// Right panel. Style tab is DATA-DRIVEN: to add a CSS control, add a line to STYLE_SECTIONS.
// Attributes tab: per-tag extra fields come from ATTR_FIELDS.
import { h, $, selectEl, inputEl } from "./dom.js";
import { state, pushHistory } from "../core/state.js";
import { isLeafTag } from "../core/tags.js";
import { on, emit } from "../core/bus.js";

const styleTab = $("#styleTab");
const attrsTab = $("#attrsTab");

// [label, css-prop, kind?, options?]   kind: undefined → text | "color" | "select"
const STYLE_SECTIONS = [
  ["Layout", [
    ["Display", "display", "select", ["block", "inline-block", "flex", "grid", "none", "inline"]],
    ["Position", "position", "select", ["static", "relative", "absolute", "fixed"]],
    ["Top", "top"], ["Left", "left"], ["Right", "right"], ["Bottom", "bottom"],
    ["Width", "width"], ["Height", "height"],
  ]],
  ["Flex / Grid", [
    ["Direction", "flex-direction", "select", ["row", "column", "row-reverse", "column-reverse"]],
    ["Justify", "justify-content", "select", ["flex-start", "center", "flex-end", "space-between", "space-around"]],
    ["Align items", "align-items", "select", ["stretch", "flex-start", "center", "flex-end"]],
    ["Gap", "gap"],
  ]],
  ["Spacing", [["Margin", "margin"], ["Padding", "padding"]]],
  ["Appearance", [
    ["Background", "background-color", "color"], ["Text Color", "color", "color"],
    ["Border", "border"], ["Border Radius", "border-radius"], ["Box Shadow", "box-shadow"], ["Opacity", "opacity"],
  ]],
  ["Typography", [
    ["Font Size", "font-size"], ["Font Weight", "font-weight"],
    ["Text Align", "text-align", "select", ["left", "center", "right", "justify"]],
    ["Font Family", "font-family"],
  ]],
  ["Transform / Animation", [["Transform", "transform"], ["Transition", "transition"], ["Animation", "animation"]]],
];

// Extra Attributes-tab fields per element kind.
//   { label, attr }                  → el.attrs[attr]
//   { label, attr, options }         → select
//   { label, text: true }            → el.text
const ATTR_FIELDS = {
  image: [{ label: "Src (URL)", attr: "src" }, { label: "Alt text", attr: "alt" }],
  input: [
    { label: "Placeholder", attr: "placeholder" }, { label: "Default value", attr: "value" },
    { label: "Input Type", attr: "type", options: ["text", "number", "email", "password", "checkbox", "date"] },
  ],
  textarea: [{ label: "Placeholder", attr: "placeholder" }, { label: "Default text", text: true }],
  link: [{ label: "Href (URL)", attr: "href" }, { label: "Target (_blank etc)", attr: "target" }],
  video: [{ label: "Src (URL)", attr: "src" }],
  canvas: [{ label: "Width (px)", attr: "width" }, { label: "Height (px)", attr: "height" }],
};

const commit = (fn) => { pushHistory(); fn(); emit("viewport"); };

function styleRow(el, [label, prop, kind, options]) {
  const apply = (v) => commit(() => { if (v === "") delete el.style[prop]; else el.style[prop] = v; });
  let control;
  if (kind === "select") {
    control = selectEl([{ v: "", l: "(default)" }, ...options.map((o) => ({ v: o, l: o }))], el.style[prop] || "", apply);
  } else {
    control = inputEl(el.style[prop] !== undefined ? el.style[prop] : "", apply, { type: kind || "text" });
    if (kind === "color" && !control.value) control.value = "#000000";
  }
  return h("div", { class: "field-row" }, h("label", {}, label), control);
}

function renderStyleTab(el) {
  STYLE_SECTIONS.forEach(([title, fields]) => {
    styleTab.append(h("h4", {}, title), ...fields.map((f) => styleRow(el, f)));
  });

  // free-form CSS property
  const pname = h("input", { placeholder: "property (e.g. z-index)", style: { width: "45%" } });
  const pval = h("input", { placeholder: "value" });
  styleTab.append(
    h("h4", {}, "Custom CSS property"),
    h("div", { class: "field-row" }, pname, pval, h("button", {
      onClick: () => { if (!pname.value) return; pushHistory(); el.style[pname.value] = pval.value; emit("inspector"); emit("viewport"); },
    }, "+")),
    ...Object.keys(el.style).map((k) =>
      h("div", { class: "field-row" },
        h("label", { style: { width: "auto", flex: "1" } }, `${k}: ${el.style[k]}`),
        h("button", { onClick: () => { pushHistory(); delete el.style[k]; emit("inspector"); emit("viewport"); } }, "✕")
      )
    )
  );
}

function renderAttrsTab(el) {
  const row = (label, control) => attrsTab.append(h("div", { class: "field-row" }, h("label", {}, label), control));
  const textRow = (label, value, set) =>
    row(label, inputEl(value, (v) => { commit(() => set(v)); emit("hierarchy"); }));

  textRow("Name (editor)", el.name, (v) => { el.name = v; });
  row("CSS Classes", inputEl((el.classes || []).join(" "), (v) => commit(() => { el.classes = v.split(/\s+/).filter(Boolean); })));

  if (isLeafTag(el.tag) && !ATTR_FIELDS[el.tag]?.some((f) => f.text) && el.tag !== "image" && el.tag !== "input") {
    textRow("Text Content", el.text, (v) => { el.text = v; });
  }
  el.attrs = el.attrs || {};
  (ATTR_FIELDS[el.tag] || []).forEach((f) => {
    if (f.text) return textRow(f.label, el.text, (v) => { el.text = v; });
    if (f.options) return row(f.label, selectEl(f.options, el.attrs[f.attr], (v) => commit(() => { el.attrs[f.attr] = v; })));
    textRow(f.label, el.attrs[f.attr], (v) => { el.attrs[f.attr] = v; });
  });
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
