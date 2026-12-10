// Interactive app / game templates that showcase blocks.
import { defineTemplate, make, stack, blk, variable, cond, numOp, strOp, boolOp, varOp, propOp } from "./kit.js";
import { state } from "../core/state.js";

const BTN = { padding: "10px 20px", "background-color": "#3a8fd9", color: "#fff", border: "none", "border-radius": "8px", cursor: "pointer", "font-size": "15px" };
const INPUT = { padding: "10px", border: "1px solid #ccc", "border-radius": "8px", "font-size": "15px" };
const CARD = { border: "1px solid #e3e3e3", padding: "20px", "border-radius": "14px", "max-width": "380px", "background-color": "#fff" };

export const todoTpl = defineTemplate("Lista de tareas (To-Do)", "Escribe una tarea, pulsa Añadir y aparece en la lista; toca una tarea para borrarla.", (root) => {
  const ids = {};
  const card = make(root, { tag: "container", name: "ToDo", style: CARD, children: [
    { tag: "heading", text: "Mis tareas", style: { margin: "0 0 12px" } },
    { tag: "container", style: { border: "none", padding: "0", display: "flex", gap: "8px" }, children: [
      { tag: "input", key: "input", attrs: { type: "text", placeholder: "Nueva tarea..." }, style: { ...INPUT, flex: "1", "min-width": "0" } },
      { tag: "button", key: "add", text: "Añadir", style: BTN },
    ] },
    { tag: "list", key: "list", name: "Tareas", children: [], style: { "padding-left": "20px", "line-height": "2" } },
  ] }, ids);
  stack("click", ids.add, [
    blk("if", { condition: cond(propOp(ids.input, "value"), "TRUTHY", null), then: [
      blk("createEl", { target: ids.list, tag: "li", value: propOp(ids.input, "value"), className: "", removeOnClick: true }),
      blk("setValue", { target: ids.input, value: strOp("") }),
      blk("focus", { target: ids.input }),
    ], els: [blk("animate", { target: ids.input, anim: "shake", ms: 400 })] }),
  ]);
  return card;
});

export const stopwatchTpl = defineTemplate("Cronómetro", "Iniciar / Pausar / Reiniciar usando una variable y el evento “Cada N ms”.", (root) => {
  variable("segundos", "number", 0); variable("corriendo", "boolean", "false");
  const ids = {};
  const card = make(root, { tag: "container", name: "Cronometro", style: { ...CARD, "text-align": "center" }, children: [
    { tag: "heading", key: "time", text: "0", style: { "font-size": "64px", margin: "0 0 12px" } },
    { tag: "container", style: { border: "none", padding: "0", display: "flex", gap: "8px", "justify-content": "center" }, children: [
      { tag: "button", key: "go", text: "▶ / ⏸", style: BTN },
      { tag: "button", key: "reset", text: "↺ Reiniciar", style: { ...BTN, "background-color": "#6b7785" } },
    ] },
  ] }, ids);
  stack("interval", null, [blk("if", { condition: cond(varOp("corriendo"), "TRUTHY", null), then: [
    blk("changeVar", { name: "segundos", value: numOp(1) }), blk("setText", { target: ids.time, value: varOp("segundos") }),
  ], els: [] })], { ms: 1000 });
  stack("click", ids.go, [blk("toggleVar", { name: "corriendo" })]);
  stack("click", ids.reset, [blk("setVar", { name: "segundos", value: numOp(0) }), blk("setText", { target: ids.time, value: numOp(0) })]);
  return card;
});

export const calculatorTpl = defineTemplate("Calculadora simple", "Dos números, una operación y el resultado (usa Math y If anidados).", (root) => {
  const ids = {};
  const card = make(root, { tag: "container", name: "Calculadora", style: { ...CARD, display: "flex", "flex-direction": "column", gap: "10px" }, children: [
    { tag: "heading", text: "Calculadora", style: { margin: "0" } },
    { tag: "input", key: "a", attrs: { type: "number", placeholder: "A", value: "6" }, style: INPUT },
    { tag: "select", key: "op", attrs: { options: "+, -, *, /" }, style: INPUT },
    { tag: "input", key: "b", attrs: { type: "number", placeholder: "B", value: "3" }, style: INPUT },
    { tag: "button", key: "eq", text: "=", style: BTN },
    { tag: "heading", key: "res", text: "Resultado", style: { margin: "0", color: "#3a8fd9" } },
  ] }, ids);
  const calc = (op) => blk("setText", { target: ids.res, value: { kind: "math", a: propOp(ids.a, "value"), op, b: propOp(ids.b, "value") } });
  const is = (op) => cond(propOp(ids.op, "value"), "==", strOp(op));
  stack("click", ids.eq, [blk("if", { condition: is("+"), then: [calc("+")], els: [
    blk("if", { condition: is("-"), then: [calc("-")], els: [blk("if", { condition: is("*"), then: [calc("*")], els: [calc("/")] })] }),
  ] })]);
  return card;
});

export const guessTpl = defineTemplate("Juego: adivina el número", "El juego piensa un número del 1 al 100 y te dice si es más alto o más bajo.", (root) => {
  variable("secreto", "number", 0); variable("intentos", "number", 0);
  const ids = {};
  const card = make(root, { tag: "container", name: "Adivina", style: { ...CARD, "text-align": "center", display: "flex", "flex-direction": "column", gap: "10px" }, children: [
    { tag: "heading", text: "Adivina el número (1-100)", style: { margin: "0", "font-size": "22px" } },
    { tag: "input", key: "guess", attrs: { type: "number", placeholder: "Tu número" }, style: INPUT },
    { tag: "button", key: "ok", text: "Probar", style: BTN },
    { tag: "text", key: "msg", text: "¡Empieza!", style: { "font-size": "18px", margin: "0" } },
  ] }, ids);
  const pick = blk("setVar", { name: "secreto", value: { kind: "random", min: numOp(1), max: numOp(100) } });
  stack("load", null, [pick]);
  const say = (t) => blk("setText", { target: ids.msg, value: strOp(t) });
  const g = propOp(ids.guess, "value");
  stack("click", ids.ok, [
    blk("changeVar", { name: "intentos", value: numOp(1) }),
    blk("if", { condition: cond(g, "==", varOp("secreto")), then: [say("🎉 ¡Correcto!"), blk("animate", { target: ids.msg, anim: "pulse", ms: 600 }), pick, blk("setVar", { name: "intentos", value: numOp(0) })],
      els: [blk("if", { condition: cond(g, "<", varOp("secreto")), then: [say("⬆️ Más alto")], els: [say("⬇️ Más bajo")] })] }),
  ]);
  return card;
});

export const bouncingBallTpl = defineTemplate("Canvas: pelota rebotando", "Animación con un canvas, variables y el evento “Cada N ms”.", (root) => {
  ["bx:150", "by:75", "dx:3", "dy:2"].forEach((s) => { const [n, v] = s.split(":"); variable(n, "number", v); });
  const cv = make(root, { tag: "canvas", name: "Escenario", attrs: { width: "300", height: "150" }, style: { "background-color": "#101820", "border-radius": "10px", display: "block" } });
  const flip = (axis, size) => blk("if", {
    condition: { ...cond(varOp("b" + axis), ">", numOp(size - 10)), more: [{ join: "||", left: varOp("b" + axis), op: "<", right: numOp(10) }] },
    then: [blk("setVar", { name: "d" + axis, value: { kind: "math", a: varOp("d" + axis), op: "*", b: numOp(-1) } })], els: [],
  });
  stack("interval", null, [
    blk("canvasClear", { target: cv }),
    blk("canvasCircle", { target: cv, x: varOp("bx"), y: varOp("by"), r: numOp(10), color: "#ffcc00", mode: "fill" }),
    blk("changeVar", { name: "bx", value: varOp("dx") }), blk("changeVar", { name: "by", value: varOp("dy") }),
    flip("x", 300), flip("y", 150),
  ], { ms: 20 });
  return cv;
});

export const apiTpl = defineTemplate("Datos desde una API (fetch)", "Un botón que pide una frase a internet y la muestra. Cambia la URL por tu API.", (root) => {
  variable("frase", "string", "");
  const ids = {};
  const card = make(root, { tag: "container", name: "API", style: { ...CARD, display: "flex", "flex-direction": "column", gap: "12px" }, children: [
    { tag: "heading", text: "Consejo del día", style: { margin: "0" } },
    { tag: "text", key: "out", text: "Pulsa el botón…", style: { margin: "0", "min-height": "40px" } },
    { tag: "button", key: "btn", text: "Obtener consejo", style: BTN },
  ] }, ids);
  stack("click", ids.btn, [
    blk("setText", { target: ids.out, value: strOp("Cargando…") }),
    blk("fetchJson", { value: strOp("https://api.github.com/zen"), name: "frase", path: "",
      then: [blk("setText", { target: ids.out, value: varOp("frase") })], els: [blk("setText", { target: ids.out, value: strOp("No se pudo cargar 😕") })] }),
  ]);
  return card;
});

export const savedNoteTpl = defineTemplate("Nota que se guarda sola", "Lo que escribes se guarda en el dispositivo y reaparece al volver a abrir la página.", (root) => {
  variable("nota", "string", "");
  const ids = {};
  const card = make(root, { tag: "container", name: "Nota", style: { ...CARD, display: "flex", "flex-direction": "column", gap: "10px" }, children: [
    { tag: "heading", text: "Mi nota", style: { margin: "0" } },
    { tag: "textarea", key: "area", attrs: { placeholder: "Escribe aquí…", rows: "5" }, style: { ...INPUT, width: "100%" } },
    { tag: "text", key: "st", text: "", style: { margin: "0", color: "#4caf50", "font-size": "13px" } },
  ] }, ids);
  stack("load", null, [blk("storageLoad", { name: "nota", key: "mi-nota" }), blk("setValue", { target: ids.area, value: varOp("nota") })]);
  stack("input", ids.area, [
    blk("setVar", { name: "nota", value: propOp(ids.area, "value") }), blk("storageSave", { name: "nota", key: "mi-nota" }),
    blk("setText", { target: ids.st, value: strOp("✓ Guardado") }),
  ]);
  return card;
});
