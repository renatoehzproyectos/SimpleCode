// Drawing blocks for <canvas> elements (games, charts, art). Combine with "Every N ms" for animation.
import { registerBlock } from "./registry.js";
import { numOp, strOp } from "./operands.js";

const G = "Canvas & games";
const base = (p, sel) => ({ target: sel ?? p.rootId });
const ctx2d = (c, b, code) => c.guard(b.target, `const g = t.getContext && t.getContext('2d'); if (g) { ${code} }`);
const paint = (b, c) => `g.fillStyle = g.strokeStyle = ${c.str(b.color)};`;

registerBlock({
  type: "canvasClear", label: "Canvas: clear", group: G,
  create: base,
  compile: (b, c) => ctx2d(c, b, "g.clearRect(0, 0, t.width, t.height);"),
  render: (b, row, h) => row.append(h.lbl("Clear canvas"), h.target()),
});

registerBlock({
  type: "canvasRect", label: "Canvas: rectangle", group: G,
  create: (p, sel) => ({ ...base(p, sel), x: numOp(20), y: numOp(20), w: numOp(60), h: numOp(40), color: "#e5534b", mode: "fill" }),
  compile: (b, c) => ctx2d(c, b, `${paint(b, c)} g.${b.mode === "stroke" ? "strokeRect" : "fillRect"}(${c.op(b.x)}, ${c.op(b.y)}, ${c.op(b.w)}, ${c.op(b.h)});`),
  render: (b, row, h) => { h.stacked(); row.append(
    h.headRow(h.lbl("Rectangle on"), h.target(), h.color("color"), h.choice("mode", [["fill", "filled"], ["stroke", "outline"]])),
    h.headRow(h.lbl("x"), h.operand(b.x), h.lbl("y"), h.operand(b.y)),
    h.headRow(h.lbl("w"), h.operand(b.w), h.lbl("h"), h.operand(b.h))); },
});

registerBlock({
  type: "canvasCircle", label: "Canvas: circle", group: G,
  create: (p, sel) => ({ ...base(p, sel), x: numOp(80), y: numOp(60), r: numOp(25), color: "#3a8fd9", mode: "fill" }),
  compile: (b, c) => ctx2d(c, b, `${paint(b, c)} g.beginPath(); g.arc(${c.op(b.x)}, ${c.op(b.y)}, ${c.op(b.r)}, 0, Math.PI * 2); g.${b.mode === "stroke" ? "stroke" : "fill"}();`),
  render: (b, row, h) => { h.stacked(); row.append(
    h.headRow(h.lbl("Circle on"), h.target(), h.color("color"), h.choice("mode", [["fill", "filled"], ["stroke", "outline"]])),
    h.headRow(h.lbl("x"), h.operand(b.x), h.lbl("y"), h.operand(b.y), h.lbl("radius"), h.operand(b.r))); },
});

registerBlock({
  type: "canvasLine", label: "Canvas: line", group: G,
  create: (p, sel) => ({ ...base(p, sel), x1: numOp(10), y1: numOp(10), x2: numOp(120), y2: numOp(80), color: "#222222", width: 3 }),
  compile: (b, c) => ctx2d(c, b, `${paint(b, c)} g.lineWidth = ${parseFloat(b.width) || 1}; g.beginPath(); g.moveTo(${c.op(b.x1)}, ${c.op(b.y1)}); g.lineTo(${c.op(b.x2)}, ${c.op(b.y2)}); g.stroke();`),
  render: (b, row, h) => { h.stacked(); row.append(
    h.headRow(h.lbl("Line on"), h.target(), h.color("color"), h.lbl("width"), h.number("width", { style: "width:55px" })),
    h.headRow(h.lbl("from"), h.operand(b.x1), h.operand(b.y1), h.lbl("to"), h.operand(b.x2), h.operand(b.y2))); },
});

registerBlock({
  type: "canvasText", label: "Canvas: text", group: G,
  create: (p, sel) => ({ ...base(p, sel), value: strOp("Score: 0"), x: numOp(10), y: numOp(30), color: "#111111", size: 20 }),
  compile: (b, c) => ctx2d(c, b, `${paint(b, c)} g.font = '${parseInt(b.size) || 20}px Arial'; g.fillText(String(${c.op(b.value)}), ${c.op(b.x)}, ${c.op(b.y)});`),
  render: (b, row, h) => { h.stacked(); row.append(
    h.headRow(h.lbl("Text on"), h.target(), h.color("color"), h.lbl("size"), h.number("size", { style: "width:55px" })),
    h.headRow(h.operand(b.value)),
    h.headRow(h.lbl("x"), h.operand(b.x), h.lbl("y"), h.operand(b.y))); },
});
