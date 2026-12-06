// Left "Assets" tab: variables, saved projects, imported CSS/JS.
import { h, $, selectEl, inputEl } from "./dom.js";
import { state, pushHistory, setProject, setStatus } from "../core/state.js";
import { getSavedProjects, deleteSaved, loadSaved } from "../storage.js";
import { on, emit } from "../core/bus.js";

function renderVars() {
  $("#varList").replaceChildren(
    ...state.project.variables.map((v, idx) =>
      h("div", { class: "var-row" },
        inputEl(v.name, (val) => { pushHistory(); v.name = val.replace(/[^a-zA-Z0-9_]/g, ""); emit("assets"); emit("scripts"); }, { placeholder: "name" }),
        selectEl(["string", "number", "boolean"], v.type, (val) => { pushHistory(); v.type = val; }),
        inputEl(v.initial, (val) => { pushHistory(); v.initial = val; }, { placeholder: "initial value" }),
        h("button", { onClick: () => { pushHistory(); state.project.variables.splice(idx, 1); emit("assets"); emit("scripts"); } }, "✕")
      )
    )
  );
}

function renderImported() {
  const css = $("#extraCssBox"), js = $("#rawJsBox");
  css.value = state.project.extraCss || "";
  js.value = state.project.rawScript || "";
  css.onchange = () => { pushHistory(); state.project.extraCss = css.value; emit("viewport"); };
  js.onchange = () => { pushHistory(); state.project.rawScript = js.value; emit("viewport"); };
}

function renderSaved() {
  $("#savedList").replaceChildren(
    ...Object.keys(getSavedProjects()).map((name) =>
      h("div", { class: "asset-item" },
        h("span", {}, name),
        h("span", {},
          h("button", { style: { marginRight: "4px" }, onClick: () => loadByName(name) }, "Load"),
          h("button", { onClick: () => { deleteSaved(name); renderSaved(); } }, "✕")
        )
      )
    )
  );
}

export function loadByName(name) {
  const p = loadSaved(name);
  if (!p) return;
  setProject(p);
  $("#projName").value = p.name;
  setStatus(`Loaded '${name}'.`);
}

export function renderAssets() {
  renderVars();
  renderImported();
  renderSaved();
}

export function initAssets() {
  $("#btnAddVar").addEventListener("click", () => {
    pushHistory();
    state.project.variables.push({ name: "var" + (state.project.variables.length + 1), type: "string", initial: "" });
    emit("assets");
  });
  on("assets", renderAssets);
}
