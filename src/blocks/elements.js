// Blocks that act on a page element (target = element id).
import { registerBlock } from "./registry.js";
import { numOp, strOp, boolOp } from "./operands.js";

const G = "Elements";
const target = (p, sel) => ({ target: sel ?? p.rootId });

registerBlock({
  type: "setText", label: "Set Text", group: G,
  create: (p, sel) => ({ ...target(p, sel), value: strOp("Hello") }),
  compile: (b, c) => c.guard(b.target, `t.textContent = ${c.op(b.value)};`),
  render: (b, row, h) => row.append(h.lbl("Set Text of"), h.target(), h.lbl("to"), h.operand(b.value)),
});

registerBlock({
  type: "appendText", label: "Add Text at end", group: G,
  create: (p, sel) => ({ ...target(p, sel), value: strOp(" more") }),
  compile: (b, c) => c.guard(b.target, `t.textContent += ${c.op(b.value)};`),
  render: (b, row, h) => row.append(h.lbl("Add to text of"), h.target(), h.lbl(":"), h.operand(b.value)),
});

registerBlock({
  type: "setHTML", label: "Set HTML", group: G,
  create: (p, sel) => ({ ...target(p, sel), value: strOp("<b>Hello</b>") }),
  compile: (b, c) => c.guard(b.target, `t.innerHTML = ${c.op(b.value)};`),
  render: (b, row, h) => row.append(h.lbl("Set HTML of"), h.target(), h.lbl("to"), h.operand(b.value)),
});

registerBlock({
  type: "setValue", label: "Set Input Value", group: G,
  create: (p, sel) => ({ ...target(p, sel), value: strOp("Hello") }),
  compile: (b, c) => c.guard(b.target, `t.value = ${c.op(b.value)};`),
  render: (b, row, h) => row.append(h.lbl("Set Value of"), h.target(), h.lbl("to"), h.operand(b.value)),
});

registerBlock({
  type: "setChecked", label: "Check / Uncheck", group: G,
  create: (p, sel) => ({ ...target(p, sel), value: boolOp(true) }),
  compile: (b, c) => c.guard(b.target, `t.checked = !!(${c.op(b.value)});`),
  render: (b, row, h) => row.append(h.lbl("Set checked of"), h.target(), h.lbl("to"), h.operand(b.value)),
});

const STYLE_PROPS = ["background-color", "color", "width", "height", "opacity", "display", "font-size", "border-radius", "transform", "left", "top", "visibility", "border", "box-shadow", "custom"];
registerBlock({
  type: "setStyle", label: "Set Style Property", group: G,
  create: (p, sel) => ({ ...target(p, sel), prop: "background-color", customProp: "", value: strOp("#ff0000") }),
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
    type, label, group: G,
    create: (p, sel) => ({ ...target(p, sel), className: "active" }),
    compile: (b, c) => `${c.el(b.target)}.classList.${method}(${c.str(b.className)});`,
    render: (b, row, h) => row.append(h.lbl(verb), h.target(), h.text("className", { placeholder: "class-name", style: "width:90px" })),
  });
classBlock("addClass", "Add Class", "Add class to", "add");
classBlock("removeClass", "Remove Class", "Remove class from", "remove");
classBlock("toggleClass", "Toggle Class", "Toggle class on", "toggle");

// "hidden" can come from the stylesheet (display:none set in the inspector) → look at the computed style, not only inline
const REVEAL = "t.style.display = ''; if (getComputedStyle(t).display === 'none') t.style.display = t.dataset.shown || 'block';";
registerBlock({
  type: "show", label: "Show Element", group: G, create: target,
  compile: (b, c) => c.guard(b.target, REVEAL),
  render: (b, row, h) => row.append(h.lbl("Show"), h.target()),
});
registerBlock({
  type: "hide", label: "Hide Element", group: G, create: target,
  compile: (b, c) => c.guard(b.target, "if (getComputedStyle(t).display !== 'none') t.dataset.shown = getComputedStyle(t).display; t.style.display = 'none';"),
  render: (b, row, h) => row.append(h.lbl("Hide"), h.target()),
});
registerBlock({
  type: "toggleVisible", label: "Show / Hide (toggle)", group: G, create: target,
  compile: (b, c) => c.guard(b.target,
    `if (getComputedStyle(t).display === 'none') { ${REVEAL} } else { t.dataset.shown = getComputedStyle(t).display; t.style.display = 'none'; }`),
  render: (b, row, h) => row.append(h.lbl("Toggle visibility of"), h.target()),
});

registerBlock({
  type: "setAttr", label: "Set Attribute", group: G,
  create: (p, sel) => ({ ...target(p, sel), attrName: "data-x", value: strOp("") }),
  compile: (b, c) => `${c.el(b.target)}.setAttribute(${c.str(b.attrName)}, ${c.op(b.value)});`,
  render: (b, row, h) =>
    row.append(h.lbl("Set attribute of"), h.target(), h.text("attrName", { placeholder: "attr", style: "width:70px" }), h.lbl("to"), h.operand(b.value)),
});

registerBlock({
  type: "focus", label: "Focus Element", group: G, create: target,
  compile: (b, c) => c.guard(b.target, "t.focus();"),
  render: (b, row, h) => row.append(h.lbl("Focus"), h.target()),
});
registerBlock({
  type: "scrollTo", label: "Scroll to Element", group: G, create: target,
  compile: (b, c) => c.guard(b.target, "t.scrollIntoView({ behavior: 'smooth', block: 'center' });"),
  render: (b, row, h) => row.append(h.lbl("Scroll to"), h.target()),
});

registerBlock({
  type: "createEl", label: "Create Element inside", group: G,
  create: (p, sel) => ({ ...target(p, sel), tag: "li", value: strOp("New item"), className: "", removeOnClick: false }),
  compile: (b, c) => {
    const tag = /^[a-z][a-z0-9]*$/.test(b.tag) ? b.tag : "div";
    return c.guard(b.target,
      `const n = document.createElement('${tag}'); n.textContent = ${c.op(b.value)};` +
      (b.className ? ` n.className = ${c.str(b.className)};` : "") +
      (b.removeOnClick ? " n.style.cursor = 'pointer'; n.addEventListener('click', function(){ n.remove(); });" : "") +
      " t.appendChild(n);");
  },
  render: (b, row, h) => row.append(
    h.lbl("Create"), h.choice("tag", ["li", "p", "div", "span", "h2", "button", "a"]), h.lbl("inside"), h.target(),
    h.lbl("with text"), h.operand(b.value), h.text("className", { placeholder: "class (opt.)", style: "width:90px" }),
    h.bool("removeOnClick", "click removes it")),
});

registerBlock({
  type: "removeEl", label: "Remove Element", group: G, create: target,
  compile: (b, c) => c.guard(b.target, "t.remove();"),
  render: (b, row, h) => row.append(h.lbl("Remove"), h.target()),
});
registerBlock({
  type: "clearChildren", label: "Empty Element (remove contents)", group: G, create: target,
  compile: (b, c) => c.guard(b.target, "t.innerHTML = '';"),
  render: (b, row, h) => row.append(h.lbl("Empty contents of"), h.target()),
});

const ANIMS = {
  "fade-in": [{ opacity: 0 }, { opacity: 1 }],
  "fade-out": [{ opacity: 1 }, { opacity: 0 }],
  bounce: [{ transform: "translateY(0)" }, { transform: "translateY(-24px)" }, { transform: "translateY(0)" }],
  shake: [{ transform: "translateX(0)" }, { transform: "translateX(-10px)" }, { transform: "translateX(10px)" }, { transform: "translateX(-10px)" }, { transform: "translateX(0)" }],
  pulse: [{ transform: "scale(1)" }, { transform: "scale(1.15)" }, { transform: "scale(1)" }],
  spin: [{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }],
  zoom: [{ transform: "scale(0)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }],
  "slide-left": [{ transform: "translateX(100%)", opacity: 0 }, { transform: "translateX(0)", opacity: 1 }],
  "slide-right": [{ transform: "translateX(-100%)", opacity: 0 }, { transform: "translateX(0)", opacity: 1 }],
};
registerBlock({
  type: "animate", label: "Animate", group: G,
  create: (p, sel) => ({ ...target(p, sel), anim: "bounce", ms: 600 }),
  compile: (b, c) => c.guard(b.target, `t.animate(${JSON.stringify(ANIMS[b.anim] || ANIMS.pulse)}, { duration: ${parseInt(b.ms) || 600}, easing: 'ease-in-out' });`),
  render: (b, row, h) => row.append(h.lbl("Animate"), h.target(), h.choice("anim", Object.keys(ANIMS)), h.number("ms", { style: "width:70px" }), h.lbl("ms")),
});

registerBlock({
  type: "moveBy", label: "Move Element by (px)", group: G,
  create: (p, sel) => ({ ...target(p, sel), dx: numOp(10), dy: numOp(0) }),
  compile: (b, c) => c.guard(b.target,
    "if (getComputedStyle(t).position === 'static') t.style.position = 'relative';" +
    ` t.style.left = ((parseFloat(t.style.left) || 0) + Number(${c.op(b.dx)})) + 'px';` +
    ` t.style.top = ((parseFloat(t.style.top) || 0) + Number(${c.op(b.dy)})) + 'px';`),
  render: (b, row, h) => row.append(h.lbl("Move"), h.target(), h.lbl("x"), h.operand(b.dx), h.lbl("y"), h.operand(b.dy)),
});

registerBlock({
  type: "playMedia", label: "Play / Pause audio-video", group: G,
  create: (p, sel) => ({ ...target(p, sel), action: "toggle" }),
  compile: (b, c) => c.guard(b.target, b.action === "play" ? "t.play();" : b.action === "pause" ? "t.pause();" : "if (t.paused) t.play(); else t.pause();"),
  render: (b, row, h) => row.append(h.choice("action", [["play", "Play"], ["pause", "Pause"], ["toggle", "Toggle"]]), h.target()),
});
