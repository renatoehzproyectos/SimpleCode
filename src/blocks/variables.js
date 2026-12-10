import { registerBlock } from "./registry.js";
import { numOp, strOp } from "./operands.js";

const G = "Variables & lists";
const firstVar = (p, type) => (p.variables.find((v) => !type || v.type === type) || {}).name || "";

registerBlock({
  type: "setVar", label: "Set Variable", group: G,
  create: (p) => ({ name: firstVar(p) || "var1", value: numOp(1) }),
  compile: (b, c) => `v_${b.name} = ${c.op(b.value)};`,
  render: (b, row, h) => row.append(h.lbl("Set variable"), h.variable("name"), h.lbl("to"), h.operand(b.value)),
});
registerBlock({
  type: "changeVar", label: "Change Variable (+=)", group: G,
  create: (p) => ({ name: firstVar(p) || "var1", value: numOp(1) }),
  compile: (b, c) => `v_${b.name} += ${c.op(b.value)};`,
  render: (b, row, h) => row.append(h.lbl("Change variable"), h.variable("name"), h.lbl("by"), h.operand(b.value)),
});
registerBlock({
  type: "toggleVar", label: "Toggle true/false", group: G,
  create: (p) => ({ name: firstVar(p, "boolean") }),
  compile: (b) => `v_${b.name} = !v_${b.name};`,
  render: (b, row, h) => row.append(h.lbl("Toggle"), h.variable("name", { type: "boolean" })),
});
registerBlock({
  type: "askPrompt", label: "Ask user (prompt)", group: G,
  create: (p) => ({ name: firstVar(p) || "var1", value: strOp("Your name?") }),
  compile: (b, c) => `v_${b.name} = (prompt(${c.op(b.value)}) || '');`,
  render: (b, row, h) => row.append(h.lbl("Ask"), h.operand(b.value), h.lbl("→ save in"), h.variable("name")),
});

registerBlock({
  type: "listAdd", label: "List: add item", group: G,
  create: (p) => ({ name: firstVar(p, "list"), value: strOp("item") }),
  compile: (b, c) => `v_${b.name}.push(${c.op(b.value)});`,
  render: (b, row, h) => row.append(h.lbl("Add"), h.operand(b.value), h.lbl("to list"), h.variable("name", { type: "list" })),
});
registerBlock({
  type: "listRemoveAt", label: "List: remove item #", group: G,
  create: (p) => ({ name: firstVar(p, "list"), value: numOp(0) }),
  compile: (b, c) => `v_${b.name}.splice(Number(${c.op(b.value)}), 1);`,
  render: (b, row, h) => row.append(h.lbl("Remove item #"), h.operand(b.value), h.lbl("from"), h.variable("name", { type: "list" })),
});
registerBlock({
  type: "listClear", label: "List: clear", group: G,
  create: (p) => ({ name: firstVar(p, "list") }),
  compile: (b) => `v_${b.name}.length = 0;`,
  render: (b, row, h) => row.append(h.lbl("Clear list"), h.variable("name", { type: "list" })),
});
