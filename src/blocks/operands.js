// Operand (value) registry. An operand is the "value slot" of a block: { kind, ...fields }.
//
// registerOperand({
//   kind:    "math",                             // stored in project JSON — never rename
//   label:   "Math",                             // text in the kind selector
//   create:  () => ({ ...fields }),              // defaults when the user picks this kind
//   compile: (op, c) => "js expression",         // c = { op(sub), el(id), str(s) }
//   render:  (op, row, h) => void,               // h = helpers, see ui/block-editor.js makeHelpers
// })
const registry = new Map();

export function registerOperand(def) {
  if (registry.has(def.kind)) throw new Error("Duplicate operand kind: " + def.kind);
  registry.set(def.kind, def);
}
export const getOperand = (kind) => registry.get(kind);
export const operandList = () => [...registry.values()];

/** constructors used all over the blocks */
export const numOp = (value = 0) => ({ kind: "number", value });
export const strOp = (value = "") => ({ kind: "string", value });
export const boolOp = (value = true) => ({ kind: "boolean", value });
export const createOperand = (kind) => ({ kind, ...registry.get(kind).create() });

/* ---------- basic ---------- */
registerOperand({
  kind: "number", label: "123", create: () => ({ value: 0 }),
  compile: (op) => String(parseFloat(op.value) || 0),
  render: (op, row, h) => row.append(h.number("value", { float: true })),
});
registerOperand({
  kind: "string", label: "Text", create: () => ({ value: "" }),
  compile: (op, c) => c.str(op.value),
  render: (op, row, h) => row.append(h.text("value", { placeholder: "text" })),
});
registerOperand({
  kind: "boolean", label: "Bool", create: () => ({ value: true }),
  compile: (op) => (op.value ? "true" : "false"),
  render: (op, row, h) => row.append(h.bool("value")),
});
registerOperand({
  kind: "variable", label: "Variable", create: () => ({ name: "" }),
  compile: (op) => "v_" + op.name,
  render: (op, row, h) => row.append(h.variable("name")),
});

/* ---------- element properties ---------- */
const PROPS = {
  text: (t) => `${t}.textContent`,
  html: (t) => `${t}.innerHTML`,
  value: (t) => `${t}.value`,
  checked: (t) => `${t}.checked`,
  "style-background-color": (t) => `${t}.style.backgroundColor`,
  "style-color": (t) => `${t}.style.color`,
  "style-width": (t) => `${t}.style.width`,
  "style-height": (t) => `${t}.style.height`,
  "style-opacity": (t) => `${t}.style.opacity`,
  "style-display": (t) => `${t}.style.display`,
  "style-left": (t) => `${t}.style.left`,
  "style-top": (t) => `${t}.style.top`,
  offsetLeft: (t) => `${t}.offsetLeft`,
  offsetTop: (t) => `${t}.offsetTop`,
  offsetWidth: (t) => `${t}.offsetWidth`,
  offsetHeight: (t) => `${t}.offsetHeight`,
  "class-has": (t, op, c) => `${t}.classList.contains(${c.str(op.arg)})`,
  attribute: (t, op, c) => `${t}.getAttribute(${c.str(op.arg)})`,
};
const PROP_LABELS = [
  ["text", "Text"], ["html", "HTML"], ["value", "Input Value"], ["checked", "Checked"],
  ["style-background-color", "Style: BG Color"], ["style-color", "Style: Text Color"], ["style-width", "Style: Width"],
  ["style-height", "Style: Height"], ["style-opacity", "Style: Opacity"], ["style-display", "Style: Display"],
  ["style-left", "Style: Left"], ["style-top", "Style: Top"],
  ["offsetLeft", "Position X"], ["offsetTop", "Position Y"], ["offsetWidth", "Real width"], ["offsetHeight", "Real height"],
  ["class-has", "Has Class"], ["attribute", "Attribute"],
];
registerOperand({
  kind: "prop", label: "Element prop", create: () => ({ target: 0, prop: "text", arg: "" }),
  compile: (op, c) => {
    const get = PROPS[op.prop];
    const fallback = op.prop === "class-has" || op.prop === "checked" ? "false" : "''";
    return get ? `(${c.el(op.target)} ? ${get(c.el(op.target), op, c)} : ${fallback})` : "''";
  },
  render: (op, row, h) => {
    row.append(h.target(), h.choice("prop", PROP_LABELS, { rerender: true }));
    if (op.prop === "class-has" || op.prop === "attribute") {
      row.append(h.text("arg", { placeholder: op.prop === "class-has" ? "class name" : "attr name", style: "width:70px" }));
    }
  },
});

/* ---------- computed ---------- */
const MATH_OPS = [["+", "+"], ["-", "−"], ["*", "×"], ["/", "÷"], ["%", "mod"], ["**", "^"]];
registerOperand({
  kind: "math", label: "Math (a ○ b)", create: () => ({ a: numOp(0), op: "+", b: numOp(0) }),
  compile: (op, c) => `(Number(${c.op(op.a)}) ${MATH_OPS.some((m) => m[0] === op.op) ? op.op : "+"} Number(${c.op(op.b)}))`,
  render: (op, row, h) => row.append(h.operand(op.a), h.choice("op", MATH_OPS), h.operand(op.b)),
});

registerOperand({
  kind: "join", label: "Join text", create: () => ({ a: strOp(""), b: strOp("") }),
  compile: (op, c) => `(String(${c.op(op.a)}) + String(${c.op(op.b)}))`,
  render: (op, row, h) => row.append(h.operand(op.a), h.lbl("+"), h.operand(op.b)),
});

const CONVERT = {
  upper: (x) => `String(${x}).toUpperCase()`, lower: (x) => `String(${x}).toLowerCase()`, trim: (x) => `String(${x}).trim()`,
  length: (x) => `String(${x}).length`, toNumber: (x) => `Number(${x})`, round: (x) => `Math.round(Number(${x}))`,
  floor: (x) => `Math.floor(Number(${x}))`, abs: (x) => `Math.abs(Number(${x}))`, toText: (x) => `String(${x})`,
};
registerOperand({
  kind: "convert", label: "Convert / text tools", create: () => ({ fn: "upper", a: strOp("") }),
  compile: (op, c) => `(${(CONVERT[op.fn] || CONVERT.toText)(c.op(op.a))})`,
  render: (op, row, h) => row.append(
    h.choice("fn", [["upper", "UPPERCASE"], ["lower", "lowercase"], ["trim", "trim spaces"], ["length", "text length"],
      ["toNumber", "to number"], ["round", "round"], ["floor", "round down"], ["abs", "absolute"], ["toText", "to text"]]),
    h.operand(op.a)),
});

registerOperand({
  kind: "random", label: "Random number", create: () => ({ min: numOp(1), max: numOp(10) }),
  compile: (op, c) => `(Math.floor(Math.random() * (Number(${c.op(op.max)}) - Number(${c.op(op.min)}) + 1)) + Number(${c.op(op.min)}))`,
  render: (op, row, h) => row.append(h.lbl("between"), h.operand(op.min), h.lbl("and"), h.operand(op.max)),
});

/* ---------- lists ---------- */
registerOperand({
  kind: "listLength", label: "List length", create: () => ({ name: "" }),
  compile: (op) => `v_${op.name}.length`,
  render: (op, row, h) => row.append(h.lbl("length of"), h.variable("name", { type: "list" })),
});
registerOperand({
  kind: "listItem", label: "List item #", create: () => ({ name: "", index: numOp(0) }),
  compile: (op, c) => `v_${op.name}[Number(${c.op(op.index)})]`,
  render: (op, row, h) => row.append(h.lbl("item"), h.operand(op.index), h.lbl("of"), h.variable("name", { type: "list" })),
});
registerOperand({
  kind: "listJoin", label: "List → text", create: () => ({ name: "", sep: ", " }),
  compile: (op, c) => `v_${op.name}.join(${c.str(op.sep)})`,
  render: (op, row, h) => row.append(h.variable("name", { type: "list" }), h.lbl("joined by"), h.text("sep", { style: "width:50px" })),
});
registerOperand({
  kind: "loopItem", label: "Loop: item / index", create: () => ({ which: "item" }),
  compile: (op) => (op.which === "index" ? "__index" : "__item"),
  render: (op, row, h) => row.append(h.lbl("current"), h.choice("which", [["item", "item"], ["index", "index"]])),
});

/* ---------- environment ---------- */
const TIME = {
  timestamp: "Date.now()", hour: "new Date().getHours()", minute: "new Date().getMinutes()", second: "new Date().getSeconds()",
  day: "new Date().getDate()", month: "(new Date().getMonth() + 1)", year: "new Date().getFullYear()", weekday: "new Date().getDay()",
  time: "new Date().toLocaleTimeString()", date: "new Date().toLocaleDateString()",
};
registerOperand({
  kind: "time", label: "Time / date", create: () => ({ part: "time" }),
  compile: (op) => TIME[op.part] || TIME.time,
  render: (op, row, h) => row.append(h.choice("part", [["time", "Time (text)"], ["date", "Date (text)"], ["timestamp", "Timestamp ms"], ["hour", "Hour"],
    ["minute", "Minute"], ["second", "Second"], ["day", "Day"], ["month", "Month"], ["year", "Year"], ["weekday", "Weekday 0-6"]])),
});

const EVENT_PARTS = {
  key: "e.key", value: "(e.target && e.target.value)", text: "(e.target && e.target.textContent)", x: "e.clientX", y: "e.clientY",
};
registerOperand({
  kind: "event", label: "Event data", create: () => ({ part: "key" }),
  compile: (op) => `(typeof e !== 'undefined' && e ? ${EVENT_PARTS[op.part] || "e.key"} : '')`,
  render: (op, row, h) => row.append(h.lbl("event"), h.choice("part", [["key", "key pressed"], ["value", "target value"], ["text", "target text"], ["x", "mouse X"], ["y", "mouse Y"]])),
});

registerOperand({
  kind: "storage", label: "Saved value", create: () => ({ key: "key1" }),
  compile: (op, c) => `(function(){try{return localStorage.getItem(${c.str(op.key)})||''}catch(x){return ''}})()`,
  render: (op, row, h) => row.append(h.lbl("saved"), h.text("key", { style: "width:80px" })),
});

registerOperand({
  kind: "collides", label: "Elements touching?", create: () => ({ a: 0, b: 0 }),
  compile: (op, c) =>
    `(function(a,b){if(!a||!b)return false;var r=a.getBoundingClientRect(),s=b.getBoundingClientRect();return !(r.right<s.left||r.left>s.right||r.bottom<s.top||r.top>s.bottom)})(${c.el(op.a)},${c.el(op.b)})`,
  render: (op, row, h) => row.append(h.targetOf("a"), h.lbl("touches"), h.targetOf("b")),
});

registerOperand({
  kind: "js", label: "JS expression", create: () => ({ code: "1 + 1" }),
  compile: (op) => `(${String(op.code || "undefined")})`,
  render: (op, row, h) => row.append(h.text("code", { placeholder: "e.g. v_score * 2", style: "width:160px" })),
});
