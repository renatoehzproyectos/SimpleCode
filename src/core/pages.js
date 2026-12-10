// Page management (multi-page sites). Elements of every page share project.elements; each page owns a root element.
import { state, currentPage, currentRootId } from "./state.js";
import { rootStyle, slug, reachableIds } from "./project.js";
import { emit } from "./bus.js";

export function addPage(title) {
  const p = state.project;
  let base = slug(title), name = base, n = 2;
  while (p.pages.some((pg) => pg.name === name)) name = `${base}-${n++}`;
  const rootId = p.nextId++;
  p.elements[rootId] = { id: rootId, tag: "container", name: "Root", parent: null, children: [], style: rootStyle(), attrs: {}, classes: [], text: "" };
  const page = { id: "p" + Math.random().toString(36).slice(2, 7), name, title: title || name, description: "", rootId };
  p.pages.push(page);
  return page;
}

export function renamePage(id, title) {
  const p = state.project;
  const page = p.pages.find((pg) => pg.id === id);
  if (!page) return;
  page.title = title;
  if (page !== p.pages[0]) { // first page is always index.html
    let base = slug(title), name = base, n = 2;
    while (p.pages.some((pg) => pg !== page && pg.name === name)) name = `${base}-${n++}`;
    page.name = name;
  }
}

/** Deletes a page with all its elements and page-specific scripts. The first page can't be deleted. */
export function deletePage(id) {
  const p = state.project;
  const idx = p.pages.findIndex((pg) => pg.id === id);
  if (idx <= 0) return false;
  const page = p.pages[idx];
  reachableIds(p, page.rootId).forEach((eid) => delete p.elements[eid]);
  p.scripts = p.scripts.filter((s) => s.page !== id);
  p.pages.splice(idx, 1);
  if (state.pageId === id) state.pageId = p.pages[0].id;
  state.selectedId = currentRootId();
  return true;
}

export function setPage(id) {
  if (!state.project.pages.some((pg) => pg.id === id)) return;
  state.pageId = id;
  state.selectedId = currentRootId();
  emit("all");
}

export { currentPage };
