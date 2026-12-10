// Event / trigger registry: what starts a script stack ("When ... do ...").
//
// registerEvent({
//   id:     "click",                     // stored in project JSON — never rename
//   label:  "Click", group: "Element",   // selector text + <optgroup>
//   needs:  ["target"|"key"|"ms"|"name"],// header fields the UI shows (see ui/scripts.js)
//   order:  0,                           // optional: 0 = variables first, 1 = functions, 2 = listeners (default 2)
//   compile:(s, body, c) => "js code",   // s = the stack, body = compiled blocks, c = { el, str, indent, guard }
// })
const registry = new Map();
export function registerEvent(def) {
  if (registry.has(def.id)) throw new Error("Duplicate event: " + def.id);
  registry.set(def.id, def);
}
export const getEvent = (id) => registry.get(id);
export const eventList = () => [...registry.values()];

/** listener on one element; `pre` runs first inside the handler */
const onElement = (name, pre = "") => (s, body, c) =>
  s.target == null ? "" : `{ const t = ${c.el(s.target)}; if (t) t.addEventListener('${name}', function(e){\n${c.indent(pre + body)}\n}); }`;

const onWindow = (name) => (s, body, c) => `window.addEventListener('${name}', function(e){\n${c.indent(body)}\n});`;

const keyListener = (name) => (s, body, c) => {
  const inner = s.key ? `if(e.key === ${c.str(s.key)}){\n${c.indent(body)}\n}` : body; // empty key = any key
  return `document.addEventListener('${name}', function(e){\n${c.indent(inner)}\n});`;
};

[["click", "Click"], ["dblclick", "Double click"], ["mouseenter", "Mouse enter"], ["mouseleave", "Mouse leave"],
  ["mousedown", "Press down"], ["mouseup", "Release"], ["change", "Change"], ["input", "Typing (input)"],
  ["focus", "Focus"], ["blur", "Blur (lose focus)"]]
  .forEach(([id, label]) => registerEvent({ id, label, group: "Element", needs: ["target"], compile: onElement(id) }));
registerEvent({ id: "submit", label: "Form submit", group: "Element", needs: ["target"], compile: onElement("submit", "e.preventDefault();\n") });

registerEvent({ id: "load", label: "Page loaded", group: "Page", needs: [], compile: (s, body, c) => `window.addEventListener('load', function(){\n${c.indent(body)}\n});` });
registerEvent({ id: "interval", label: "Every N ms", group: "Page", needs: ["ms"], compile: (s, body, c) => `setInterval(function(){\n${c.indent(body)}\n}, ${parseInt(s.ms) || 1000});` });
registerEvent({ id: "timeout", label: "After N ms (once)", group: "Page", needs: ["ms"], compile: (s, body, c) => `setTimeout(function(){\n${c.indent(body)}\n}, ${parseInt(s.ms) || 1000});` });
registerEvent({ id: "keydown", label: "Key pressed", group: "Page", needs: ["key"], compile: keyListener("keydown") });
registerEvent({ id: "keyup", label: "Key released", group: "Page", needs: ["key"], compile: keyListener("keyup") });
registerEvent({ id: "resize", label: "Window resized", group: "Page", needs: [], compile: onWindow("resize") });
registerEvent({ id: "scroll", label: "Page scrolled", group: "Page", needs: [], compile: onWindow("scroll") });

registerEvent({
  id: "function", label: "Define function", group: "Advanced", needs: ["name"], order: 1,
  compile: (s, body, c) => `function fn_${String(s.name || "myFunction").replace(/[^a-zA-Z0-9_]/g, "")}(){\n${c.indent(body)}\n}`,
});
