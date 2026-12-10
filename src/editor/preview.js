// The live canvas: an <iframe srcdoc> kept in sync with the project, plus everything that talks to it
// (selection highlight, tap-to-place, double-tap → move/resize toolbar).
//
// Messages FROM the iframe (editor/bridge-iframe.js):
//   select {id}  placed {parentId,x,y}  dblclick {id}  moved {id,left,top}  resized {id,width,height}
// Messages TO the iframe:
//   highlight {id}  setPlacing {tag}  setMode {id, mode:'move'|'resize'|null}
import { state, pushHistory, setStatus, currentRootId } from "../core/state.js";
import { pageFile, isPageRoot } from "../core/project.js";
import { setPage } from "../core/pages.js";
import { addElement } from "../core/elements.js";
import { isLeafTag } from "../core/tags.js";
import { selectElement } from "../core/selection.js";
import { genDocument } from "../compiler/document.js";
import { on, emit } from "../core/bus.js";
import { $ } from "../ui/dom.js";

const frame = $("#viewportFrame");
let pendingHighlight = null;

const idNum = (domId) => parseInt(String(domId).replace("el_", ""));
const el = (id) => state.project.elements[id];

export function postToFrame(msg) {
  try { frame.contentWindow.postMessage({ ...msg, studio: true }, "*"); } catch { /* frame not ready */ }
}

export function updateViewport() {
  const mode = state.mode === "play" ? "play" : "edit";
  frame.srcdoc = genDocument(state.project, mode, state.pageId);
  pendingHighlight = mode === "edit" ? state.selectedId : null;
}

/* ---------- re-apply editor state after each iframe reload ---------- */
frame.addEventListener("load", () => {
  if (state.mode !== "edit") return;
  if (pendingHighlight != null) postToFrame({ type: "highlight", id: "el_" + pendingHighlight });
  if (state.placingTag) postToFrame({ type: "setPlacing", tag: state.placingTag });
  if (state.interactionId != null && state.interactionMode) {
    postToFrame({ type: "setMode", id: "el_" + state.interactionId, mode: state.interactionMode });
  }
});

/* ---------- tap-to-place ---------- */
export function startPlacing(tag) {
  if (state.mode !== "edit") { setStatus("Detén la reproducción para editar el proyecto."); return; }
  closeFloatToolbar();
  emit("ui:closeSheets");
  state.placingTag = tag;
  $("#placeBanner").classList.add("show");
  postToFrame({ type: "setPlacing", tag });
  setStatus("Toca un punto del lienzo para colocar el elemento.");
}

export function cancelPlacing() {
  state.placingTag = null;
  $("#placeBanner").classList.remove("show");
  postToFrame({ type: "setPlacing", tag: null });
}

function placeElement(d) {
  pushHistory();
  let parentId = parseInt(d.parentId);
  if (isNaN(parentId) || !el(parentId) || isLeafTag(el(parentId).tag)) parentId = currentRootId();
  const newId = addElement(state.placingTag, parentId);
  const parent = el(parentId);
  if (!parent.style.position || parent.style.position === "static") parent.style.position = "relative";
  Object.assign(el(newId).style, { position: "absolute", left: d.x + "px", top: d.y + "px" });
  state.placingTag = null;
  state.selectedId = newId;
  $("#placeBanner").classList.remove("show");
  setStatus("Elemento colocado.");
  emit("all");
}

/* ---------- floating move/resize toolbar ---------- */
export function openFloatToolbar(id) {
  state.interactionId = id;
  state.interactionMode = null;
  emit("ui:closeSheets");
  selectElement(id);
  $("#floatToolbarLabel").textContent = "Editando: " + el(id).name;
  $("#floatToolbar").classList.add("show");
  syncFloatButtons();
}

export function closeFloatToolbar() {
  if (state.interactionId != null) postToFrame({ type: "setMode", id: null, mode: null });
  state.interactionId = null;
  state.interactionMode = null;
  $("#floatToolbar").classList.remove("show");
  updateViewport();
}

function setInteractionMode(mode) {
  state.interactionMode = state.interactionMode === mode ? null : mode;
  postToFrame({ type: "setMode", id: state.interactionId != null ? "el_" + state.interactionId : null, mode: state.interactionMode });
  syncFloatButtons();
}

function syncFloatButtons() {
  $("#btnModeMove").classList.toggle("active", state.interactionMode === "move");
  $("#btnModeResize").classList.toggle("active", state.interactionMode === "resize");
}

/* ---------- messages from the iframe ---------- */
window.addEventListener("message", (e) => {
  const d = e.data;
  if (!d || !d.studio) return;
  if (d.type === "gotoPage") { // Play mode: a link to another page of the project was clicked
    const page = state.project.pages.find((p) => pageFile(p) === d.file);
    if (page) setPage(page.id); else setStatus(`No existe la página ${d.file}.`);
    return;
  }
  if (state.mode === "play") return; // the edit bridge only exists in edit mode

  switch (d.type) {
    case "select":
      selectElement(idNum(d.id), { fromFrame: true });
      break;
    case "placed":
      if (state.placingTag) placeElement(d);
      break;
    case "dblclick": {
      const id = idNum(d.id);
      if (el(id) && !isPageRoot(state.project, id)) openFloatToolbar(id);
      break;
    }
    case "moved": {
      const target = el(idNum(d.id));
      if (!target) break;
      pushHistory();
      Object.assign(target.style, { position: "absolute", left: d.left, top: d.top });
      emit("inspector");
      updateViewport();
      break;
    }
    case "resized": {
      const target = el(idNum(d.id));
      if (!target) break;
      pushHistory();
      Object.assign(target.style, { width: d.width, height: d.height });
      emit("inspector");
      updateViewport();
      break;
    }
  }
});

/* ---------- wiring ---------- */
on("viewport", updateViewport);
on("select", ({ id, fromFrame }) => {
  $("#selInfo").textContent = el(id) ? `Selected: ${el(id).name} (#el_${id})` : "No selection";
  if (!fromFrame && state.mode === "edit") postToFrame({ type: "highlight", id: "el_" + id });
});

export function initPreview() {
  $("#btnModeMove").addEventListener("click", () => setInteractionMode("move"));
  $("#btnModeResize").addEventListener("click", () => setInteractionMode("resize"));
  $("#btnFloatDone").addEventListener("click", closeFloatToolbar);
  $("#btnCancelPlace").addEventListener("click", cancelPlacing);
  $("#btnAddEl").addEventListener("click", () => startPlacing($("#newElTag").value));
}
