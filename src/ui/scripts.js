// Bottom panel: event stacks (each = "When <event> → blocks"). Triggers come from blocks/events.js.
import { h, $, selectEl, inputEl } from "./dom.js";
import { state, pushHistory, capturePreEdit, commitEdit, currentPage, currentRootId } from "../core/state.js";
import { on } from "../core/bus.js";
import { isCompact } from "../core/layout.js";
import { eventList, getEvent } from "../blocks/events.js";
import { elementOptions, renderBlockList, rerenderScripts } from "./block-editor.js";

function eventSelect(s) {
  const groups = new Map();
  eventList().forEach((d) => { if (!groups.has(d.group)) groups.set(d.group, []); groups.get(d.group).push(d); });
  const el = h("select", {}, [...groups].map(([g, defs]) => h("optgroup", { label: g }, defs.map((d) => h("option", { value: d.id }, d.label)))));
  el.value = s.event;
  el.addEventListener("change", () => {
    pushHistory();
    s.event = el.value;
    if (getEvent(s.event)?.needs.includes("target") && s.target == null) s.target = currentRootId();
    if (s.event === "function" && !s.name) s.name = "myFunction";
    rerenderScripts();
  });
  return el;
}

function stackCard(s) {
  const def = getEvent(s.event);
  const needs = def ? def.needs : [];
  const head = h("div", { class: "stack-head" }, h("span", { class: "blk-lbl", style: { color: "#dbe9f5" } }, s.event === "function" ? "Function" : "When"), eventSelect(s));

  if (needs.includes("target")) head.append(selectEl(elementOptions(), s.target, (v) => { commitEdit(); s.target = parseInt(v); }));
  if (needs.includes("key")) head.append(inputEl(s.key || "", (v) => { commitEdit(); s.key = v; }, { placeholder: "key (empty = any)", style: "width:110px" }));
  if (needs.includes("ms")) head.append(inputEl(s.ms || 1000, (v) => { commitEdit(); s.ms = parseInt(v) || 1000; }, { type: "number", style: "width:80px" }), h("span", { class: "blk-lbl" }, "ms"));
  if (needs.includes("name")) head.append(inputEl(s.name || "", (v) => { commitEdit(); s.name = v.replace(/[^a-zA-Z0-9_]/g, ""); rerenderScripts(); }, { placeholder: "name", style: "width:110px" }));

  head.append(h("button", {
    style: { marginLeft: "auto" },
    onClick: () => { pushHistory(); state.project.scripts = state.project.scripts.filter((x) => x !== s); rerenderScripts(); },
  }, "✕"));

  const body = h("div", { class: "stack-body" });
  renderBlockList(s.children, body);
  return h("div", { class: "stack" }, head, body);
}

export function renderScripts() {
  const page = currentPage();
  // only this page's stacks (page == null → belongs to every page, shown everywhere)
  const mine = state.project.scripts.filter((s) => s.page == null || s.page === page.id);
  $("#scriptBody").replaceChildren(...mine.map(stackCard));
  $("#statScCount").textContent = state.project.scripts.length;
}

export function initScripts() {
  $("#btnAddStack").addEventListener("click", () => {
    pushHistory();
    state.project.scripts.push({ event: "click", page: currentPage().id, target: state.selectedId, key: "", ms: 1000, name: "", children: [] });
    rerenderScripts();
  });
  $("#scriptHeader").addEventListener("click", (e) => {
    if (!isCompact() && e.target.tagName !== "BUTTON") $("#scriptPanel").classList.toggle("collapsed");
  });
  // block fields mutate first and report after → remember the state when editing starts, so Undo works in one step
  $("#scriptBody").addEventListener("focusin", capturePreEdit);
  on("scripts", renderScripts);
}
