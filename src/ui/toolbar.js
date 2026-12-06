// Top toolbar, tabs, keyboard shortcuts, status bar.
import { $ } from "./dom.js";
import { state, undo, redo, setProject, setStatus } from "../core/state.js";
import { defaultProject } from "../core/project.js";
import { genDocument } from "../compiler/document.js";
import { getSavedProjects, saveProject } from "../storage.js";
import { importFiles } from "../importer/index.js";
import { cancelPlacing, closeFloatToolbar } from "../editor/preview.js";
import { loadByName } from "./assets.js";
import { on, emit } from "../core/bus.js";

function setMode(mode) {
  state.mode = mode;
  const playing = mode === "play";
  $("#btnPlay").disabled = playing;
  $("#btnStop").disabled = !playing;
  $("#modeIndicator").textContent = playing ? "▶ PLAYING" : "EDIT MODE";
  emit("viewport");
}

function exportHtml() {
  const blob = new Blob([genDocument(state.project, "export")], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: "index.html" });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  setStatus("Exported standalone index.html");
}

function save() {
  const ok = saveProject(state.project);
  emit("assets");
  setStatus(ok ? `Saved project '${state.project.name}' to browser storage.` : "No se pudo guardar (almacenamiento lleno o bloqueado).");
}

function load() {
  const names = Object.keys(getSavedProjects());
  if (!names.length) return alert("No saved projects found.");
  const name = prompt("Load which project?\n" + names.join("\n"), names[0]);
  if (name && names.includes(name)) loadByName(name);
}

function initTabs() {
  document.querySelectorAll(".tabs").forEach((tabs) => {
    tabs.addEventListener("click", (ev) => {
      const tab = ev.target.closest(".tab");
      if (!tab) return;
      const group = tabs.parentElement;
      group.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t === tab));
      group.querySelectorAll(".tab-content").forEach((c) => c.classList.toggle("active", c.dataset.tab === tab.dataset.tab));
    });
  });
}

function initShortcuts() {
  document.addEventListener("keydown", (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
    if (mod && (e.key === "y" || (e.key === "z" && e.shiftKey))) { e.preventDefault(); redo(); }
    if (mod && e.key === "s") { e.preventDefault(); save(); }
    if (e.key === "Escape") {
      if (state.placingTag) cancelPlacing();
      if (state.interactionId != null) closeFloatToolbar();
    }
  });
}

export function initToolbar() {
  initTabs();
  initShortcuts();
  let toastTimer;
  on("status", (msg) => {
    const bar = $("#statusBar");
    bar.textContent = msg;
    bar.classList.add("show"); // only matters in compact (status bar is a toast there)
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => bar.classList.remove("show"), 2800);
  });

  $("#btnUndo").addEventListener("click", undo);
  $("#btnRedo").addEventListener("click", redo);
  $("#btnSave").addEventListener("click", save);
  $("#btnLoad").addEventListener("click", load);
  $("#btnPlay").addEventListener("click", () => setMode("play"));
  $("#btnStop").addEventListener("click", () => setMode("edit"));
  $("#btnExport").addEventListener("click", exportHtml);

  $("#btnNew").addEventListener("click", () => {
    if (!confirm("Start a new project? Unsaved changes will be lost.")) return;
    setProject(defaultProject());
    $("#projName").value = state.project.name;
  });
  $("#projName").addEventListener("change", (e) => { state.project.name = e.target.value || "Untitled Project"; });

  $("#btnImportZip").addEventListener("click", () => $("#zipInput").click());
  $("#zipInput").addEventListener("change", (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = "";
    if (files.length) importFiles(files);
  });
}
