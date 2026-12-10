// Compact (phone) UI behaviour: dock, sheets, element palette, ☰ menu, tree move buttons.
// All the visual rules live in styles/mobile.css, scoped under html[data-layout="compact"].
import { h, $ } from "./dom.js";
import { state, pushHistory } from "../core/state.js";
import { TAGS } from "../core/tags.js";
import { moveElement } from "../core/elements.js";
import { isCompact, isRail } from "../core/layout.js";
import { on, emit } from "../core/bus.js";
import { startPlacing } from "../editor/preview.js";

const app = $("#app");
const dockButtons = [...document.querySelectorAll("#dock button")];

/* ---------- sheets ---------- */
const currentSheet = () => app.dataset.sheet || "";

function leftTab() {
  return $("#left .tab.active")?.dataset.tab || "hierarchy";
}

function syncDock() {
  const cur = currentSheet();
  dockButtons.forEach((b) => {
    let active = b.dataset.sheet === cur && !!cur;
    if (active && cur === "left") active = (b.dataset.tab === "hierarchy") === (leftTab() === "hierarchy");
    b.classList.toggle("active", active);
  });
}

export function openSheet(name, tab) {
  closeMenu();
  if (name === "left" && tab) $(`#left .tab[data-tab="${tab}"]`)?.click();
  app.dataset.sheet = name;
  syncDock();
  emit("sheet");
}

export function closeSheet() {
  delete app.dataset.sheet;
  delete app.dataset.tall;
  syncDock();
  emit("sheet");
}

function onDock(b) {
  const name = b.dataset.sheet;
  const wantTab = b.dataset.tab;
  const sameTab = name !== "left" || !wantTab || (wantTab === "hierarchy") === (leftTab() === "hierarchy");
  if (currentSheet() === name && sameTab) closeSheet();
  else openSheet(name, wantTab);
}

/* ---------- sheet headers (title, expand, close, swipe) ---------- */
function sheetHead(title) {
  const head = h("div", { class: "sheet-head" },
    h("span", { class: "grab" }),
    h("span", { class: "sheet-title" }, title),
    h("button", { class: "sheet-expand", title: "Ampliar / reducir", "aria-label": "Ampliar o reducir", onClick: toggleTall }, "⤢"),
    h("button", { class: "sheet-close", title: "Cerrar", "aria-label": "Cerrar", onClick: closeSheet }, "✕")
  );
  let startY = null;
  head.addEventListener("pointerdown", (e) => { if (!e.target.closest("button")) startY = e.clientY; });
  head.addEventListener("pointerup", (e) => {
    if (startY == null || isRail()) { startY = null; return; }
    const dy = e.clientY - startY;
    startY = null;
    if (dy > 50) closeSheet();
    else if (dy < -50) app.dataset.tall = "1";
  });
  return head;
}

function toggleTall() {
  if (app.dataset.tall) delete app.dataset.tall; else app.dataset.tall = "1";
}

/* ---------- ☰ project menu ---------- */
const closeMenu = () => delete app.dataset.menu;

function initMenu() {
  $("#btnMenu").addEventListener("click", (e) => {
    e.stopPropagation();
    if (app.dataset.menu) closeMenu(); else { closeSheet(); app.dataset.menu = "open"; }
  });
  document.addEventListener("click", (e) => {
    if (!app.dataset.menu) return;
    if (e.target.closest("#fileMenu button") || !e.target.closest("#fileMenu")) closeMenu();
  });
}

/* ---------- element palette ---------- */
function initPalette() {
  const groups = new Map();
  Object.entries(TAGS).forEach(([tag, t]) => { if (!groups.has(t.group)) groups.set(t.group, []); groups.get(t.group).push([tag, t]); });
  $("#palette").replaceChildren(
    ...[...groups].flatMap(([group, items]) => [
      h("div", { class: "pal-group" }, group),
      ...items.map(([tag, t]) =>
        h("button", { class: "pal-item", onClick: () => { closeSheet(); startPlacing(tag); } },
          h("span", { class: "pal-ico" }, t.icon),
          h("span", { class: "pal-name" }, t.label)
        )),
    ])
  );
}

/* ---------- hierarchy move buttons (touch has no drag & drop) ---------- */
function initTreeActions() {
  const act = (dir) => () => {
    pushHistory();
    if (moveElement(state.selectedId, dir)) emit("all");
    else state.history.pop(); // nothing moved → don't leave a no-op undo step
  };
  $("#treeUp").addEventListener("click", act("up"));
  $("#treeDown").addEventListener("click", act("down"));
  $("#treeOut").addEventListener("click", act("out"));
  $("#treeIn").addEventListener("click", act("in"));
  const refresh = () => {
    const e = state.project.elements[state.selectedId];
    $("#treeActionsLabel").textContent = e ? "Mover: " + e.name : "Mover";
  };
  on("hierarchy", refresh);
}

export function initMobile() {
  $("#left").prepend(sheetHead("Capas y recursos"));
  $("#right").prepend(sheetHead("Propiedades"));
  $("#addSheet").prepend(sheetHead("Añadir elemento"));
  // script panel already has a header: append the sheet buttons to it
  const sh = sheetHead("");
  $("#scriptHeader").append(h("span", { class: "sheet-title" }, "Bloques"), ...sh.querySelectorAll("button"));

  dockButtons.forEach((b) => b.addEventListener("click", () => onDock(b)));
  $("#left .tabs").addEventListener("click", syncDock);
  initMenu();
  initPalette();
  initTreeActions();

  // placing / move mode need the canvas free
  on("ui:closeSheets", closeSheet);
  // leaving compact layout (rotate to desktop width) → no stale sheet state
  on("layout", () => { if (!isCompact()) { closeSheet(); closeMenu(); } });
}
