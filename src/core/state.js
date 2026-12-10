import { defaultProject, normalizeProject } from "./project.js";
import { emit } from "./bus.js";

/** The one mutable app state. Mutate it, then emit() the events that need to re-render. */
export const state = {
  project: defaultProject(),
  selectedId: 0,
  pageId: "p1",          // page being edited
  variant: "base",       // inspector target: base | hover | active | focus | tablet | mobile
  mode: "edit", // "edit" | "play"
  history: [],
  future: [],
  placingTag: null,      // tag waiting for a tap on the canvas
  interactionId: null,   // element currently in move/resize mode
  interactionMode: null, // "move" | "resize" | null
};

export const setStatus = (msg) => emit("status", msg);

export const currentPage = () => state.project.pages.find((p) => p.id === state.pageId) || state.project.pages[0];
export const currentRootId = () => currentPage().rootId;

/* ---------- history (undo/redo): call pushHistory() BEFORE mutating ---------- */
const snapshot = () => JSON.stringify(state.project);

export function pushHistory() {
  state.history.push(snapshot());
  if (state.history.length > 60) state.history.shift();
  state.future = [];
}

/* Editors whose onChange fires AFTER the mutation (text inputs, selects in the block editor):
   capturePreEdit() on focus remembers the state before editing; commitEdit() on change turns it into ONE undo step. */
let preEdit = null;
export const capturePreEdit = () => { preEdit = snapshot(); };
export function commitEdit() {
  if (preEdit == null) return pushHistory(); // no focus captured (programmatic edit) → best effort
  state.history.push(preEdit);
  if (state.history.length > 60) state.history.shift();
  state.future = [];
  preEdit = null;
}

function clampSelection() {
  state.pageId = currentPage().id; // page may have vanished (undo)
  if (!state.project.elements[state.selectedId]) state.selectedId = currentRootId();
}

export function undo() {
  if (!state.history.length) return;
  state.future.push(snapshot());
  state.project = JSON.parse(state.history.pop());
  clampSelection();
  emit("all");
}

export function redo() {
  if (!state.future.length) return;
  state.history.push(snapshot());
  state.project = JSON.parse(state.future.pop());
  clampSelection();
  emit("all");
}

/** Replace the whole project (new / load / import). Resets selection and history. */
export function setProject(project) {
  state.project = normalizeProject(project);
  state.pageId = state.project.pages[0].id;
  state.selectedId = currentRootId();
  state.history = [];
  state.future = [];
  emit("all");
}
