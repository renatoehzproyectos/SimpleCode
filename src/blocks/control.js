// Control-flow blocks: they contain other blocks.
import { registerBlock } from "./registry.js";
import { numOp } from "./operands.js";
import { defaultCondition } from "./conditions.js";

const G = "Control";

registerBlock({
  type: "if", label: "If / Else", group: G, control: true,
  create: () => ({ condition: defaultCondition(), then: [], els: [] }),
  compile: (b, c) => {
    let s = `if(${c.cond(b.condition)}){\n${c.indent(c.blocks(b.then))}\n}`;
    if (b.els && b.els.length) s += ` else {\n${c.indent(c.blocks(b.els))}\n}`;
    return s;
  },
  render: (b, row, h) => {
    h.stacked();
    row.append(h.headRow(h.lbl("If")), h.condition(b.condition), ...h.nested(b.then, "Then:"), ...h.nested(b.els, "Else:"));
  },
});

registerBlock({
  type: "repeat", label: "Repeat N times", group: G, control: true,
  create: () => ({ count: numOp(3), children: [] }),
  // loop var is unique per nesting level so nested repeats don't shadow each other
  compile: (b, c) => {
    const i = "i" + c.depth;
    return `for(let ${i}=0;${i}<${c.op(b.count)};${i}++){\n${c.indent(c.blocks(b.children))}\n}`;
  },
  render: (b, row, h) => {
    h.stacked();
    row.append(h.headRow(h.lbl("Repeat"), h.operand(b.count), h.lbl("times:")), ...h.nested(b.children));
  },
});

registerBlock({
  type: "while", label: "Repeat while…", group: G, control: true,
  create: () => ({ condition: defaultCondition(), children: [] }),
  // hard cap so a forgotten "change variable" can't freeze the page
  compile: (b, c) => {
    const g = "g" + c.depth;
    return `{ let ${g} = 0; while(${c.cond(b.condition)} && ${g}++ < 100000){\n${c.indent(c.blocks(b.children))}\n} }`;
  },
  render: (b, row, h) => {
    h.stacked();
    row.append(h.headRow(h.lbl("Repeat while")), h.condition(b.condition), ...h.nested(b.children, "Do:"));
  },
});

registerBlock({
  type: "forEach", label: "For each item in list", group: G, control: true,
  create: (p) => ({ name: (p.variables.find((v) => v.type === "list") || {}).name || "", children: [] }),
  compile: (b, c) => `v_${b.name}.slice().forEach(function(__item, __index){\n${c.indent(c.blocks(b.children))}\n});`,
  render: (b, row, h) => {
    h.stacked();
    row.append(h.headRow(h.lbl("For each item in"), h.variable("name", { type: "list" }), h.lbl("(use “Loop: item”)")), ...h.nested(b.children));
  },
});

registerBlock({
  type: "wait", label: "Wait (ms) then...", group: G, control: true,
  create: () => ({ ms: 1000, children: [] }),
  compile: (b, c) => `setTimeout(function(){\n${c.indent(c.blocks(b.children))}\n}, ${parseInt(b.ms) || 0});`,
  render: (b, row, h) => {
    h.stacked();
    row.append(h.headRow(h.lbl("Wait"), h.number("ms", { style: "width:70px" }), h.lbl("ms then:")), ...h.nested(b.children));
  },
});

registerBlock({
  type: "stop", label: "Stop this script", group: G,
  create: () => ({}),
  compile: () => "return;",
  render: (b, row, h) => row.append(h.lbl("Stop this script here")),
});

registerBlock({
  type: "callFunction", label: "Call function", group: G,
  create: (p) => ({ name: ((p.scripts.find((s) => s.event === "function") || {}).name) || "" }),
  compile: (b) => {
    const n = String(b.name || "").replace(/[^a-zA-Z0-9_]/g, "");
    return n ? `if (typeof fn_${n} === 'function') fn_${n}();` : "";
  },
  render: (b, row, h) => row.append(h.lbl("Call function"), h.choice("name", h.functionOptions(b.name))),
});
