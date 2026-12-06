import { h, $ } from "./dom.js";
import { state, pushHistory } from "../core/state.js";
import { TAGS, isLeafTag, tagIcon } from "../core/tags.js";
import { deleteElementRec, reparent } from "../core/elements.js";
import { selectElement } from "../core/selection.js";
import { on, emit } from "../core/bus.js";

const tree = $("#hierarchyTree");

function node(id) {
  const e = state.project.elements[id];
  const isRoot = id === state.project.rootId;
  const hasKids = e.children && e.children.length > 0;

  const row = h("div", { class: "tree-row" + (state.selectedId === id ? " selected" : ""), draggable: !isRoot, "data-id": id },
    h("span", { class: "twisty" }, hasKids ? "▾" : ""),
    h("span", { class: "tag-icon" }, tagIcon(e.tag)),
    h("span", {}, e.name)
  );
  row.addEventListener("click", (ev) => { ev.stopPropagation(); selectElement(id); });
  row.addEventListener("dragstart", (ev) => { ev.dataTransfer.setData("text/plain", String(id)); ev.stopPropagation(); });
  row.addEventListener("dragover", (ev) => { if (!isLeafTag(e.tag)) { ev.preventDefault(); row.classList.add("dragover"); } });
  row.addEventListener("dragleave", () => row.classList.remove("dragover"));
  row.addEventListener("drop", (ev) => {
    ev.preventDefault(); ev.stopPropagation(); row.classList.remove("dragover");
    const dragged = parseInt(ev.dataTransfer.getData("text/plain"));
    if (!isNaN(dragged)) { pushHistory(); reparent(dragged, id, null); emit("all"); }
  });

  if (!isRoot) {
    row.append(h("button", {
      title: "Delete", style: { marginLeft: "auto", padding: "0 5px" },
      onClick: (ev) => {
        ev.stopPropagation();
        pushHistory();
        deleteElementRec(id);
        if (state.selectedId === id) state.selectedId = state.project.rootId;
        emit("all");
      },
    }, "✕"));
  }

  const wrap = h("div", {}, row);
  if (hasKids) wrap.append(h("div", { class: "tree-children" }, e.children.map(node)));
  return wrap;
}

export function renderHierarchy() {
  tree.replaceChildren(node(state.project.rootId));
  $("#statElCount").textContent = Object.keys(state.project.elements).length;
  $("#statScCount").textContent = state.project.scripts.length;
}

export function initHierarchy() {
  // "+ Add" dropdown is generated from the TAGS table
  $("#newElTag").replaceChildren(...Object.entries(TAGS).map(([k, t]) => h("option", { value: k }, t.label)));
  // dropping on the empty area of the tree → move to root
  tree.addEventListener("dragover", (ev) => ev.preventDefault());
  tree.addEventListener("drop", (ev) => {
    if (ev.target !== tree) return;
    const dragged = parseInt(ev.dataTransfer.getData("text/plain"));
    if (!isNaN(dragged)) { pushHistory(); reparent(dragged, state.project.rootId, null); emit("all"); }
  });
  on("hierarchy", renderHierarchy);
}
