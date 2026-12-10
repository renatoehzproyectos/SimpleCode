import { h, $ } from "./dom.js";
import { state, pushHistory, currentRootId } from "../core/state.js";
import { isPageRoot, reachableIds } from "../core/project.js";
import { TAGS, isLeafTag, tagIcon } from "../core/tags.js";
import { deleteElementRec, reparent } from "../core/elements.js";
import { selectElement } from "../core/selection.js";
import { on, emit } from "../core/bus.js";

const tree = $("#hierarchyTree");

function node(id) {
  const e = state.project.elements[id];
  const isRoot = isPageRoot(state.project, id);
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
        if (state.selectedId === id) state.selectedId = currentRootId();
        emit("all");
      },
    }, "✕"));
  }

  const wrap = h("div", {}, row);
  if (hasKids) wrap.append(h("div", { class: "tree-children" }, e.children.map(node)));
  return wrap;
}

export function renderHierarchy() {
  tree.replaceChildren(node(currentRootId()));
  $("#statElCount").textContent = reachableIds(state.project, currentRootId()).size;
  $("#statScCount").textContent = state.project.scripts.length;
}

export function initHierarchy() {
  // "+ Add" dropdown is generated from the TAGS table
  const groups = new Map();
  Object.entries(TAGS).forEach(([k, t]) => { if (!groups.has(t.group)) groups.set(t.group, []); groups.get(t.group).push([k, t]); });
  $("#newElTag").replaceChildren(...[...groups].map(([g, items]) => h("optgroup", { label: g }, items.map(([k, t]) => h("option", { value: k }, t.label)))));
  // dropping on the empty area of the tree → move to root
  tree.addEventListener("dragover", (ev) => ev.preventDefault());
  tree.addEventListener("drop", (ev) => {
    if (ev.target !== tree) return;
    const dragged = parseInt(ev.dataTransfer.getData("text/plain"));
    if (!isNaN(dragged)) { pushHistory(); reparent(dragged, currentRootId(), null); emit("all"); }
  });
  on("hierarchy", renderHierarchy);
}
