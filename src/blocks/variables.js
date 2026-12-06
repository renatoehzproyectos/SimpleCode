import { registerBlock } from "./registry.js";

const firstVar = (p) => (p.variables[0] || {}).name || "var1";

registerBlock({
  type: "setVar", label: "Set Variable",
  create: (p) => ({ name: firstVar(p), value: { kind: "number", value: 1 } }),
  compile: (b, c) => `v_${b.name} = ${c.op(b.value)};`,
  render: (b, row, h) => row.append(h.lbl("Set variable"), h.variable(), h.lbl("to"), h.operand(b.value)),
});

registerBlock({
  type: "changeVar", label: "Change Variable (+=)",
  create: (p) => ({ name: firstVar(p), value: { kind: "number", value: 1 } }),
  compile: (b, c) => `v_${b.name} += ${c.op(b.value)};`,
  render: (b, row, h) => row.append(h.lbl("Change variable"), h.variable(), h.lbl("by"), h.operand(b.value)),
});
