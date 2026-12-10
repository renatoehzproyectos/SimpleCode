// Page selector (multi-page sites): switch / add / rename / delete.
import { h, $ } from "./dom.js";
import { state, pushHistory, currentPage, currentRootId, setStatus } from "../core/state.js";
import { addPage, renamePage, deletePage, setPage } from "../core/pages.js";
import { pageFile } from "../core/project.js";
import { on, emit } from "../core/bus.js";

export function renderPageBar() {
  const sel = $("#pageSelect");
  sel.replaceChildren(...state.project.pages.map((p) => h("option", { value: p.id }, `${p.title || p.name}  ·  ${pageFile(p)}`)));
  sel.value = currentPage().id;
  $("#btnDeletePage").disabled = state.project.pages[0].id === currentPage().id;
}

export function initPages() {
  $("#pageSelect").addEventListener("change", (e) => setPage(e.target.value));

  $("#btnAddPage").addEventListener("click", () => {
    const title = prompt("Nombre de la nueva página (p. ej. Contacto):");
    if (!title || !title.trim()) return;
    pushHistory();
    const page = addPage(title.trim());
    state.pageId = page.id;
    state.selectedId = currentRootId();
    emit("all");
    setStatus(`Página creada: ${pageFile(page)}. Enlázala con un Link → href “${pageFile(page)}”.`);
  });

  $("#btnRenamePage").addEventListener("click", () => {
    const page = currentPage();
    const title = prompt("Nuevo nombre de la página:", page.title || page.name);
    if (!title || !title.trim()) return;
    pushHistory();
    renamePage(page.id, title.trim());
    emit("all");
  });

  $("#btnDeletePage").addEventListener("click", () => {
    const page = currentPage();
    if (page === state.project.pages[0]) return;
    if (!confirm(`¿Eliminar la página “${page.title || page.name}” y todo su contenido?`)) return;
    pushHistory();
    deletePage(page.id);
    emit("all");
  });

  on("hierarchy", renderPageBar);
}
