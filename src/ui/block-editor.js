// Block editor primitives used by every block's render() and by the script stacks.
import { h, selectEl, inputEl } from "./dom.js";
import { state, pushHistory } from "../core/state.js";
import { allElementsList } from "../core/elements.js";
import { emit } from "../core/bus.js";
import { blockList, getBlock } from "../blocks/registry.js";
import "../blocks/index.js";

export const refreshViewport = () => emit("viewport");
export const rerenderScripts = () => emit("scripts");

/** Option lists for selects */
export const elementOptions = () => allElementsList().map((e) => ({ v: e.id, l: `${e.name} (#${e.id})` }));
export const variableOptions = () => {
  const vars = state.project.variables;
  return vars.length ? vars.map((v) => ({ v: v.name, l: v.name })) : [{ v: "", l: "(no variables yet)" }];
};

const PROP_OPTIONS = [
  ["text", "Text"], ["value", "Input Value"], ["style-background-color", "Style: BG Color"], ["style-color", "Style: Text Color"],
  ["style-width", "Style: Width"], ["style-height", "Style: Height"], ["style-opacity", "Style: Opacity"],
  ["class-has", "Has Class"], ["attribute", "Attribute"],
];
const KIND_OPTIONS = [["number", "123"], ["string", "Text"], ["boolean", "Bool"], ["variable", "Variable"], ["prop", "Element Prop"]];

/** Editor for an operand {kind, value|name|target+prop+arg}. Mutates `op`, calls onChange(). */
export function operandEditor(op, onChange) {
  const rest = h("span");
  const wrap = h("span", { class: "op-editor" });

  function buildRest() {
    rest.replaceChildren();
    if (op.kind === "number") {
      rest.append(inputEl(op.value != null ? op.value : 0, (v) => { op.value = parseFloat(v) || 0; onChange(); }, { type: "number" }));
    } else if (op.kind === "string") {
      rest.append(inputEl(op.value || "", (v) => { op.value = v; onChange(); }, { placeholder: "text" }));
    } else if (op.kind === "boolean") {
      rest.append(selectEl(["true", "false"], String(!!op.value), (v) => { op.value = v === "true"; onChange(); }));
    } else if (op.kind === "variable") {
      rest.append(selectEl(variableOptions(), op.name, (v) => { op.name = v; onChange(); }));
    } else if (op.kind === "prop") {
      rest.append(
        selectEl(elementOptions(), op.target, (v) => { op.target = parseInt(v); onChange(); }),
        selectEl(PROP_OPTIONS, op.prop, (v) => { op.prop = v; onChange(); buildRest(); })
      );
      if (op.prop === "class-has" || op.prop === "attribute") {
        rest.append(inputEl(op.arg || "", (v) => { op.arg = v; onChange(); },
          { placeholder: op.prop === "class-has" ? "class name" : "attr name", style: "width:70px" }));
      }
    }
  }

  wrap.append(
    selectEl(KIND_OPTIONS, op.kind, (v) => {
      op.kind = v;
      if (v === "prop") { op.target = state.project.rootId; op.prop = "text"; }
      buildRest();
      onChange();
    }),
    rest
  );
  buildRest();
  return wrap;
}

/** Helpers passed as `h` to block.render(b, row, h). */
function makeHelpers(b, row, list, idx) {
  const markDirty = () => { pushHistory(); refreshViewport(); };
  const helpers = {
    markDirty,
    rerender: rerenderScripts,
    lbl: (t) => h("span", { class: "blk-lbl" }, t),
    /** select bound to b.target */
    target: () => selectEl(elementOptions(), b.target, (v) => { b.target = parseInt(v); markDirty(); }),
    /** select bound to b[field] from a variable list */
    variable: (field = "name") => selectEl(variableOptions(), b[field], (v) => { b[field] = v; markDirty(); }),
    operand: (op) => operandEditor(op, markDirty),
    /** text input bound to b[field] */
    text: (field, props) => inputEl(b[field] || "", (v) => { b[field] = v; markDirty(); }, props),
    /** integer input bound to b[field] */
    number: (field, props) => inputEl(b[field], (v) => { b[field] = parseInt(v) || 0; markDirty(); }, { type: "number", ...props }),
    /** select bound to (opts.obj || b)[field]; rerender:true redraws the stack (use when the choice changes the layout) */
    choice: (field, options, { obj = b, rerender = false } = {}) =>
      selectEl(options, obj[field], (v) => { obj[field] = v; markDirty(); if (rerender) rerenderScripts(); }),
    /** for control blocks: lay out vertically */
    stacked: () => { row.style.flexDirection = "column"; row.style.alignItems = "stretch"; },
    /** a flex header line */
    headRow: (...kids) => h("div", { style: { display: "flex", gap: "4px", alignItems: "center", flexWrap: "wrap" } }, kids),
    /** nested block list (then/else/children) */
    nested: (arr, caption) => {
      const box = h("div", { class: "blk-children" });
      renderBlockList(arr, box);
      return [caption ? h("div", { class: "blk-lbl" }, caption) : null, box];
    },
  };
  return helpers;
}

export function renderBlockRow(b, list, idx) {
  const def = getBlock(b.type);
  const row = h("div", { class: "blk" + (def?.control ? " ctrl" : "") });
  if (def) def.render(b, row, makeHelpers(b, row, list, idx));
  row.append(
    h("button", {
      class: "del", title: "Delete block",
      onClick: () => { pushHistory(); list.splice(idx, 1); rerenderScripts(); },
    }, "✕")
  );
  return row;
}

export function renderBlockList(list, container) {
  container.replaceChildren();
  list.forEach((b, idx) => container.append(renderBlockRow(b, list, idx)));

  const menu = h("select", {}, [h("option", { value: "" }, "+ Add block…"), ...blockList().map((d) => h("option", { value: d.type }, d.label))]);
  menu.addEventListener("change", () => {
    if (!menu.value) return;
    pushHistory();
    list.push(createBlock(menu.value));
    rerenderScripts();
  });
  container.append(h("div", { class: "add-blk-row" }, menu));
}

export function createBlock(type) {
  const def = getBlock(type);
  return { id: "b" + Math.random().toString(36).slice(2, 9), type, ...def.create(state.project) };
}
