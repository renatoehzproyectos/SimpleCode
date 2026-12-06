// Saved projects live in the browser's localStorage under one key.
import { normalizeProject } from "./core/project.js";

const KEY = "studio_projects"; // same key as the original app → old saved projects still load

export function getSavedProjects() {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; }
}

function write(all) {
  try { localStorage.setItem(KEY, JSON.stringify(all)); return true; } catch { return false; }
}

export function saveProject(project) {
  const all = getSavedProjects();
  all[project.name || "Untitled Project"] = project;
  return write(all);
}

export function loadSaved(name) {
  const p = getSavedProjects()[name];
  return p ? normalizeProject(p) : null;
}

export function deleteSaved(name) {
  const all = getSavedProjects();
  delete all[name];
  write(all);
}
