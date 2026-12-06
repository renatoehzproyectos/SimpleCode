// Control-flow blocks: they contain other blocks.
import { registerBlock } from "./registry.js";

const COMPARE_OPS = [["==", "="], ["!=", "≠"], [">", ">"], ["<", "<"], [">=", "≥"], ["<=", "≤"], ["TRUTHY", "is truthy"]];

registerBlock({
  type: "if", label: "If / Else", control: true,
  create: () => ({
    condition: { left: { kind: "number", value: 1 }, op: "==", right: { kind: "number", value: 1 } },
    then: [], els: [],
  }),
  compile: (b, c) => {
    let s = `if(${c.cond(b.condition)}){\n${c.indent(c.blocks(b.then))}\n}`;
    if (b.els && b.els.length) s += ` else {\n${c.indent(c.blocks(b.els))}\n}`;
    return s;
  },
  render: (b, row, h) => {
    h.stacked();
    const cond = b.condition;
    const head = h.headRow(h.lbl("If"), h.operand(cond.left), h.choice("op", COMPARE_OPS, { obj: cond, rerender: true }));
    if (cond.op !== "TRUTHY") head.append(h.operand(cond.right));
    row.append(head, ...h.nested(b.then, "Then:"), ...h.nested(b.els, "Else:"));
  },
});

registerBlock({
  type: "repeat", label: "Repeat N times", control: true,
  create: () => ({ count: { kind: "number", value: 3 }, children: [] }),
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
  type: "wait", label: "Wait (ms) then...", control: true,
  create: () => ({ ms: 1000, children: [] }),
  compile: (b, c) => `setTimeout(function(){\n${c.indent(c.blocks(b.children))}\n}, ${parseInt(b.ms) || 0});`,
  render: (b, row, h) => {
    h.stacked();
    row.append(h.headRow(h.lbl("Wait"), h.number("ms", { style: "width:70px" }), h.lbl("ms then:")), ...h.nested(b.children));
  },
});
