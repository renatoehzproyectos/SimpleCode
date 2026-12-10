// Block editor primitives used by every block's / operand's render() and by the script stacks.
import { h, selectEl, inputEl } from "./dom.js";
import { state, pushHistory, commitEdit } from "../core/state.js";
import { allElementsList } from "../core/elements.js";
import { emit } from "../core/bus.js";
import { blockList, getBlock } from "../blocks/registry.js";
import { getOperand, operandList, createOperand, numOp } from "../blocks/operands.js";
import { CONDITION_OPS, UNARY_OPS } from "../blocks/conditions.js";
import "../blocks/index.js";

export const refreshViewport = () => emit("viewport");
export const rerenderScripts = () => emit("scripts");

/** Option lists for selects */
export const elementOptions = () => allElementsList().map((e) => ({ v: e.id, l: `${e.name} (#${e.id})` }));

export function variableOptions(type) {
  const vars = state.project.variables.filter((v) => !type || v.type === type);
  return vars.length ? vars.map((v) => ({ v: v.name, l: v.name })) : [{ v: "", l: type ? `(no ${type} variables yet)` : "(no variables yet)" }];
}

export function functionOptions(current) {
  const names = state.project.scripts.filter((s) => s.event === "function" && s.name).map((s) => s.name);
  if (current && !names.includes(current)) names.push(current);
  return names.length ? names.map((n) => ({ v: n, l: n })) : [{ v: "", l: "(define a function first)" }];
}

const dirty = () => { commitEdit(); refreshViewport(); };

/** Operand editor: a kind selector + whatever the kind's render() adds. Mutates `op` in place. */
export function operandEditor(op, onChange = dirty) {
  const wrap = h("span", { class: "op-editor" });
  const body = h("span", { class: "op-body" });

  function build() {
    body.replaceChildren();
    const def = getOperand(op.kind);
    if (def) def.render(op, body, makeHelpers(op, body, { change: onChange, rerender: build }));
  }

  wrap.append(
    selectEl(operandList().map((d) => [d.kind, d.label]), op.kind, (kind) => {
      Object.keys(op).forEach((k) => delete op[k]);
      Object.assign(op, createOperand(kind));
      for (const k of ["target", "a", "b"]) if (kind === "prop" || kind === "collides") if (k in op && typeof op[k] === "number") op[k] = state.selectedId;
      build();
      onChange();
    }),
    body
  );
  build();
  return wrap;
}

/** Helpers passed as `h` to render(obj, row, h). Fields are read/written on `obj` (a block or an operand). */
function makeHelpers(obj, row, { change = dirty, rerender = rerenderScripts } = {}) {
  const helpers = {
    markDirty: change,
    rerender,
    lbl: (t) => h("span", { class: "blk-lbl" }, t),

    /** element select bound to obj[field] (default "target") */
    target: (field = "target") => selectEl(elementOptions(), obj[field], (v) => { obj[field] = parseInt(v); change(); }),
    targetOf: (field) => helpers.target(field),

    /** variable select bound to obj[field]; { type } limits to string|number|boolean|list variables */
    variable: (field = "name", { type } = {}) => {
      const options = variableOptions(type);
      if (!options.some((o) => o.v === obj[field]) && options[0].v !== "") obj[field] = options[0].v; // show what is stored
      return selectEl(options, obj[field], (v) => { obj[field] = v; change(); });
    },

    operand: (op) => operandEditor(op, change),

    text: (field, props) => inputEl(obj[field] || "", (v) => { obj[field] = v; change(); }, props),
    number: (field, { float, ...props } = {}) =>
      inputEl(obj[field], (v) => { obj[field] = float ? parseFloat(v) || 0 : parseInt(v) || 0; change(); }, { type: "number", ...(float ? { step: "any" } : {}), ...props }),
    color: (field) => inputEl(obj[field] || "#000000", (v) => { obj[field] = v; change(); }, { type: "color", style: "width:42px;padding:2px" }),
    area: (field) => {
      const ta = h("textarea", { class: "code-area", rows: "5", spellcheck: "false" });
      ta.value = obj[field] || "";
      ta.addEventListener("change", () => { obj[field] = ta.value; change(); });
      return ta;
    },
    /** checkbox with a label, or (no label) a true/false select */
    bool: (field, label) => {
      if (!label) return selectEl(["true", "false"], String(!!obj[field]), (v) => { obj[field] = v === "true"; change(); });
      const input = h("input", { type: "checkbox" });
      input.checked = !!obj[field];
      input.addEventListener("change", () => { obj[field] = input.checked; change(); });
      return h("label", { class: "chk" }, input, h("span", {}, label));
    },
    /** select bound to (opts.obj || obj)[field]; rerender:true redraws (use when the choice changes the layout) */
    choice: (field, options, { obj: target = obj, rerender: redraw = false } = {}) =>
      selectEl(options, target[field], (v) => { target[field] = v; change(); if (redraw) rerender(); }),

    functionOptions,

    /** layout helpers */
    stacked: () => { row.style.flexDirection = "column"; row.style.alignItems = "stretch"; },
    headRow: (...kids) => h("div", { style: { display: "flex", gap: "4px", alignItems: "center", flexWrap: "wrap" } }, kids),
    /** nested block list (then/else/children) */
    nested: (arr, caption) => {
      const box = h("div", { class: "blk-children" });
      renderBlockList(arr, box);
      return [caption ? h("div", { class: "blk-lbl" }, caption) : null, box];
    },

    /** condition editor: comparison + optional AND / OR comparisons */
    condition: (cond) => {
      cond.more ||= [];
      const box = h("div", { class: "cond-box" });
      const line = (c, idx) => {
        const r = h("div", { class: "cond-row" });
        if (idx !== undefined) r.append(selectEl([["&&", "AND"], ["||", "OR"]], c.join || "&&", (v) => { c.join = v; change(); }));
        r.append(
          operandEditor(c.left, change),
          selectEl(CONDITION_OPS, c.op, (v) => { c.op = v; if (!UNARY_OPS.has(v) && !c.right) c.right = numOp(1); change(); rerender(); })
        );
        if (!UNARY_OPS.has(c.op)) { c.right ||= numOp(1); r.append(operandEditor(c.right, change)); }
        if (idx !== undefined) r.append(h("button", { class: "del", title: "Remove condition", onClick: () => { cond.more.splice(idx, 1); change(); rerender(); } }, "✕"));
        return r;
      };
      box.append(line(cond), ...cond.more.map((m, i) => line(m, i)));
      box.append(h("button", {
        class: "add-cond",
        onClick: () => { cond.more.push({ join: "&&", left: numOp(1), op: "==", right: numOp(1) }); change(); rerender(); },
      }, "+ and / or"));
      return box;
    },
  };
  return helpers;
}

export function renderBlockRow(b, list, idx) {
  const def = getBlock(b.type);
  const row = h("div", { class: "blk" + (def?.control ? " ctrl" : "") });
  if (def) def.render(b, row, makeHelpers(b, row));
  else row.append(h("span", { class: "blk-lbl" }, `Unknown block “${b.type}”`));
  row.append(
    h("button", {
      class: "del", title: "Delete block",
      onClick: () => { pushHistory(); list.splice(idx, 1); rerenderScripts(); },
    }, "✕")
  );
  return row;
}

/** "+ Add block…" menu, grouped by block.group */
function blockMenu(onPick) {
  const groups = new Map();
  blockList().forEach((d) => {
    const g = d.group || "Other";
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(d);
  });
  const menu = h("select", {}, [
    h("option", { value: "" }, "+ Add block…"),
    ...[...groups].map(([g, defs]) => h("optgroup", { label: g }, defs.map((d) => h("option", { value: d.type }, d.label)))),
  ]);
  menu.addEventListener("change", () => { if (menu.value) onPick(menu.value); });
  return menu;
}

export function renderBlockList(list, container) {
  container.replaceChildren();
  list.forEach((b, idx) => container.append(renderBlockRow(b, list, idx)));
  container.append(h("div", { class: "add-blk-row" }, blockMenu((type) => {
    pushHistory();
    list.push(createBlock(type));
    rerenderScripts();
  })));
}

export function createBlock(type) {
  const def = getBlock(type);
  return { id: "b" + Math.random().toString(36).slice(2, 9), type, ...def.create(state.project, state.selectedId) };
}
