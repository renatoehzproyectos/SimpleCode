// Blocks that talk to the browser (alert, console, navigation).
import { registerBlock } from "./registry.js";

registerBlock({
  type: "alert", label: "Show Alert",
  create: () => ({ value: { kind: "string", value: "Hello" } }),
  compile: (b, c) => `alert(${c.op(b.value)});`,
  render: (b, row, h) => row.append(h.lbl("Show alert:"), h.operand(b.value)),
});

registerBlock({
  type: "log", label: "Console Log",
  create: () => ({ value: { kind: "string", value: "Hello" } }),
  compile: (b, c) => `console.log(${c.op(b.value)});`,
  render: (b, row, h) => row.append(h.lbl("Console log:"), h.operand(b.value)),
});

registerBlock({
  type: "navigate", label: "Navigate to URL",
  create: () => ({ value: { kind: "string", value: "https://example.com" } }),
  compile: (b, c) => `window.location.href = ${c.op(b.value)};`,
  render: (b, row, h) => row.append(h.lbl("Navigate to:"), h.operand(b.value)),
});
