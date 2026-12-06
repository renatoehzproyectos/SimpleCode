// Blocks that act on a page element (target = element id).
import { registerBlock } from "./registry.js";

const rootTarget = (p) => ({ target: p.rootId });
const str = (value) => ({ kind: "string", value });

registerBlock({
  type: "setText", label: "Set Text",
  create: (p) => ({ ...rootTarget(p), value: str("Hello") }),
  compile: (b, c) => `${c.el(b.target)}.textContent = ${c.op(b.value)};`,
  render: (b, row, h) => row.append(h.lbl("Set Text of"), h.target(), h.lbl("to"), h.operand(b.value)),
});

registerBlock({
  type: "setValue", label: "Set Input Value",
  create: (p) => ({ ...rootTarget(p), value: str("Hello") }),
  compile: (b, c) => `${c.el(b.target)}.value = ${c.op(b.value)};`,
  render: (b, row, h) => row.append(h.lbl("Set Value of"), h.target(), h.lbl("to"), h.operand(b.value)),
});

const STYLE_PROPS = ["background-color", "color", "width", "height", "opacity", "display", "font-size", "border-radius", "transform", "left", "top", "custom"];
registerBlock({
  type: "setStyle", label: "Set Style Property",
  create: (p) => ({ ...rootTarget(p), prop: "background-color", customProp: "", value: str("#ff0000") }),
  compile: (b, c) => {
    const prop = b.prop === "custom" ? b.customProp : b.prop;
    return `${c.el(b.target)}.style.setProperty(${c.str(prop)}, ${c.op(b.value)});`;
  },
  render: (b, row, h) => {
    row.append(h.lbl("Set style of"), h.target(), h.choice("prop", STYLE_PROPS, { rerender: true }));
    if (b.prop === "custom") row.append(h.text("customProp", { placeholder: "prop-name", style: "width:80px" }));
    row.append(h.lbl("to"), h.operand(b.value));
  },
});

const classBlock = (type, label, verb, method) =>
  registerBlock({
    type, label,
    create: (p) => ({ ...rootTarget(p), className: "active" }),
    compile: (b, c) => `${c.el(b.target)}.classList.${method}(${c.str(b.className)});`,
    render: (b, row, h) => row.append(h.lbl(verb), h.target(), h.text("className", { placeholder: "class-name", style: "width:90px" })),
  });
classBlock("addClass", "Add Class", "Add class to", "add");
classBlock("removeClass", "Remove Class", "Remove class from", "remove");
classBlock("toggleClass", "Toggle Class", "Toggle class on", "toggle");

registerBlock({
  type: "show", label: "Show Element",
  create: rootTarget,
  compile: (b, c) => `${c.el(b.target)}.style.display = '';`,
  render: (b, row, h) => row.append(h.lbl("Show"), h.target()),
});

registerBlock({
  type: "hide", label: "Hide Element",
  create: rootTarget,
  compile: (b, c) => `${c.el(b.target)}.style.display = 'none';`,
  render: (b, row, h) => row.append(h.lbl("Hide"), h.target()),
});

registerBlock({
  type: "setAttr", label: "Set Attribute",
  create: (p) => ({ ...rootTarget(p), attrName: "data-x", value: str("") }),
  compile: (b, c) => `${c.el(b.target)}.setAttribute(${c.str(b.attrName)}, ${c.op(b.value)});`,
  render: (b, row, h) =>
    row.append(h.lbl("Set attribute of"), h.target(), h.text("attrName", { placeholder: "attr", style: "width:70px" }), h.lbl("to"), h.operand(b.value)),
});
