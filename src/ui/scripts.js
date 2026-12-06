// Bottom panel: event stacks (each = "When <event> → blocks").
import { h, $, selectEl, inputEl } from "./dom.js";
import { state, pushHistory } from "../core/state.js";
import { on } from "../core/bus.js";
import { isCompact } from "../core/layout.js";
import { elementOptions, renderBlockList, rerenderScripts } from "./block-editor.js";

// Add a new trigger: add a line here (and handle it in compiler/blocks.js compileScripts if it isn't an element event).
const EVENTS = [
  ["click", "Click"], ["mouseenter", "Mouse Enter"], ["mouseleave", "Mouse Leave"], ["change", "Change"], ["input", "Input"],
  ["keydown", "Key Pressed"], ["load", "Page Loaded"], ["interval", "Every N ms"],
];
const ELEMENT_EVENTS = ["click", "mouseenter", "mouseleave", "change", "input"];

function stackCard(s) {
  const head = h("div", { class: "stack-head" },
    h("span", { class: "blk-lbl", style: { color: "#dbe9f5" } }, "When"),
    selectEl(EVENTS, s.event, (v) => { pushHistory(); s.event = v; rerenderScripts(); })
  );
  if (ELEMENT_EVENTS.includes(s.event)) {
    head.append(selectEl(elementOptions(), s.target, (v) => { pushHistory(); s.target = parseInt(v); }));
  }
  if (s.event === "keydown") {
    head.append(inputEl(s.key || "", (v) => { pushHistory(); s.key = v; }, { placeholder: "e.g. Enter", style: "width:70px" }));
  }
  if (s.event === "interval") {
    head.append(inputEl(s.ms || 1000, (v) => { pushHistory(); s.ms = parseInt(v) || 1000; }, { type: "number", style: "width:70px" }));
  }
  head.append(h("button", {
    style: { marginLeft: "auto" },
    onClick: () => { pushHistory(); state.project.scripts = state.project.scripts.filter((x) => x !== s); rerenderScripts(); },
  }, "✕"));

  const body = h("div", { class: "stack-body" });
  renderBlockList(s.children, body);
  return h("div", { class: "stack" }, head, body);
}

export function renderScripts() {
  $("#scriptBody").replaceChildren(...state.project.scripts.map(stackCard));
  $("#statScCount").textContent = state.project.scripts.length;
}

export function initScripts() {
  $("#btnAddStack").addEventListener("click", () => {
    pushHistory();
    state.project.scripts.push({ event: "click", target: state.project.rootId, key: "", ms: 1000, children: [] });
    rerenderScripts();
  });
  $("#scriptHeader").addEventListener("click", (e) => {
    if (!isCompact() && e.target.tagName !== "BUTTON") $("#scriptPanel").classList.toggle("collapsed");
  });
  on("scripts", renderScripts);
}
