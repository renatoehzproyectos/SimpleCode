// Blocks that talk to the browser: dialogs, navigation, storage, network, speech, custom code.
import { registerBlock } from "./registry.js";
import { strOp, numOp } from "./operands.js";

const G = "System & network";
const firstVar = (p) => (p.variables[0] || {}).name || "";

registerBlock({
  type: "alert", label: "Show Alert", group: G,
  create: () => ({ value: strOp("Hello") }),
  compile: (b, c) => `alert(${c.op(b.value)});`,
  render: (b, row, h) => row.append(h.lbl("Show alert:"), h.operand(b.value)),
});
registerBlock({
  type: "log", label: "Console Log", group: G,
  create: () => ({ value: strOp("Hello") }),
  compile: (b, c) => `console.log(${c.op(b.value)});`,
  render: (b, row, h) => row.append(h.lbl("Console log:"), h.operand(b.value)),
});
registerBlock({
  type: "navigate", label: "Navigate to URL", group: G,
  create: () => ({ value: strOp("https://example.com") }),
  compile: (b, c) => `window.location.href = ${c.op(b.value)};`,
  render: (b, row, h) => row.append(h.lbl("Navigate to:"), h.operand(b.value)),
});
registerBlock({
  type: "openUrl", label: "Open URL in new tab", group: G,
  create: () => ({ value: strOp("https://example.com") }),
  compile: (b, c) => `window.open(${c.op(b.value)}, '_blank');`,
  render: (b, row, h) => row.append(h.lbl("Open new tab:"), h.operand(b.value)),
});
registerBlock({
  type: "reload", label: "Reload page", group: G, create: () => ({}),
  compile: () => "location.reload();",
  render: (b, row, h) => row.append(h.lbl("Reload page")),
});
registerBlock({
  type: "back", label: "Go back", group: G, create: () => ({}),
  compile: () => "history.back();",
  render: (b, row, h) => row.append(h.lbl("Go back")),
});
registerBlock({
  type: "scrollTop", label: "Scroll to top", group: G, create: () => ({}),
  compile: () => "window.scrollTo({ top: 0, behavior: 'smooth' });",
  render: (b, row, h) => row.append(h.lbl("Scroll to top")),
});
registerBlock({
  type: "setTitle", label: "Set page title", group: G,
  create: () => ({ value: strOp("New title") }),
  compile: (b, c) => `document.title = String(${c.op(b.value)});`,
  render: (b, row, h) => row.append(h.lbl("Set page title:"), h.operand(b.value)),
});
registerBlock({
  type: "copy", label: "Copy to clipboard", group: G,
  create: () => ({ value: strOp("Copied text") }),
  compile: (b, c) => `if (navigator.clipboard) navigator.clipboard.writeText(String(${c.op(b.value)}));`,
  render: (b, row, h) => row.append(h.lbl("Copy:"), h.operand(b.value)),
});
registerBlock({
  type: "speak", label: "Speak text (voice)", group: G,
  create: () => ({ value: strOp("Hello") }),
  compile: (b, c) => `if ('speechSynthesis' in window) speechSynthesis.speak(new SpeechSynthesisUtterance(String(${c.op(b.value)})));`,
  render: (b, row, h) => row.append(h.lbl("Say:"), h.operand(b.value)),
});
registerBlock({
  type: "vibrate", label: "Vibrate (phone)", group: G,
  create: () => ({ ms: 200 }),
  compile: (b) => `if (navigator.vibrate) navigator.vibrate(${parseInt(b.ms) || 200});`,
  render: (b, row, h) => row.append(h.lbl("Vibrate"), h.number("ms", { style: "width:70px" }), h.lbl("ms")),
});
registerBlock({
  type: "playSound", label: "Play sound from URL", group: G,
  create: () => ({ value: strOp("https://actions.google.com/sounds/v1/alarms/beep_short.ogg") }),
  compile: (b, c) => `try { new Audio(${c.op(b.value)}).play(); } catch (err) {}`,
  render: (b, row, h) => row.append(h.lbl("Play sound:"), h.operand(b.value)),
});
registerBlock({
  type: "fullscreen", label: "Toggle fullscreen", group: G, create: () => ({}),
  compile: () => "if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen();",
  render: (b, row, h) => row.append(h.lbl("Toggle fullscreen")),
});
registerBlock({
  type: "download", label: "Download text file", group: G,
  create: () => ({ filename: "notes.txt", value: strOp("Hello") }),
  compile: (b, c) =>
    `(function(){ var blob = new Blob([String(${c.op(b.value)})], { type: 'text/plain' }); var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ${c.str(b.filename)}; a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); }, 1000); })();`,
  render: (b, row, h) => row.append(h.lbl("Download file"), h.text("filename", { style: "width:90px" }), h.lbl("with"), h.operand(b.value)),
});

registerBlock({
  type: "storageSave", label: "Save variable (stays after closing)", group: G,
  create: (p) => ({ name: firstVar(p), key: "my-data" }),
  compile: (b, c) => `try { localStorage.setItem(${c.str(b.key)}, typeof v_${b.name} === 'object' ? JSON.stringify(v_${b.name}) : String(v_${b.name})); } catch (err) {}`,
  render: (b, row, h) => row.append(h.lbl("Save"), h.variable("name"), h.lbl("as"), h.text("key", { style: "width:90px" })),
});
registerBlock({
  type: "storageLoad", label: "Load saved variable", group: G,
  create: (p) => ({ name: firstVar(p), key: "my-data" }),
  compile: (b, c) =>
    `try { const s = localStorage.getItem(${c.str(b.key)}); if (s !== null) v_${b.name} = (typeof v_${b.name} === 'number') ? Number(s) : (typeof v_${b.name} === 'boolean') ? (s === 'true') : Array.isArray(v_${b.name}) ? JSON.parse(s) : s; } catch (err) {}`,
  render: (b, row, h) => row.append(h.lbl("Load"), h.text("key", { style: "width:90px" }), h.lbl("into"), h.variable("name")),
});

registerBlock({
  type: "fetchJson", label: "Fetch data from URL (API)", group: G, control: true,
  create: (p) => ({ value: strOp("https://api.github.com/zen"), name: firstVar(p), path: "", then: [], els: [] }),
  compile: (b, c) => {
    const path = String(b.path || "").split(".").map((x) => x.trim()).filter(Boolean).map((x) => (/^\d+$/.test(x) ? Number(x) : x));
    const pick = path.length ? `${JSON.stringify(path)}.reduce(function(o, k){ return o == null ? o : o[k]; }, data)` : "data";
    // plain text responses (like /zen) aren't JSON → fall back to text
    const save = b.name ? `v_${b.name} = ${pick};\n` : "";
    return `fetch(${c.op(b.value)}).then(function(r){ return r.text(); }).then(function(txt){\n` +
      c.indent(`var data; try { data = JSON.parse(txt); } catch (err) { data = txt; }\n${save}${c.blocks(b.then)}`) +
      `\n}).catch(function(err){\n${c.indent("console.error(err);\n" + c.blocks(b.els))}\n});`;
  },
  render: (b, row, h) => {
    h.stacked();
    row.append(
      h.headRow(h.lbl("Fetch"), h.operand(b.value)),
      h.headRow(h.lbl("save"), h.text("path", { placeholder: "path e.g. data.0.name (opt.)", style: "width:150px" }), h.lbl("in"), h.variable("name")),
      ...h.nested(b.then, "When it arrives:"), ...h.nested(b.els, "If it fails:"));
  },
});

registerBlock({
  type: "customJS", label: "Custom JavaScript", group: G,
  create: () => ({ code: "// Your code here. Variables are v_name, elements: document.getElementById('el_ID')\nconsole.log('hello');" }),
  compile: (b) => `try {\n${b.code || ""}\n} catch (err) { console.error(err); }`,
  render: (b, row, h) => { h.stacked(); row.append(h.lbl("Custom JavaScript:"), h.area("code")); },
});
