import { defaultProject, normalizeProject } from "./project.js";
import { emit } from "./bus.js";

/** The one mutable app state. Mutate it, then emit() the events that need to re-render. */
export const state = {
  project: defaultProject(),
  selectedId: 0,
  mode: "edit", // "edit" | "play"
  history: [],
  future: [],
  placingTag: null,      // tag waiting for a tap on the canvas
  interactionId: null,   // element currently in move/resize mode
  interactionMode: null, // "move" | "resize" | null
};

export const setStatus = (msg) => emit("status", msg);

/* ---------- history (undo/redo): call pushHistory() BEFORE mutating ---------- */
const snapshot = () => JSON.stringify(state.project);

export function pushHistory() {
  state.history.push(snapshot());
  if (state.history.length > 60) state.history.shift();
  state.future = [];
}

function clampSelection() {
  if (!state.project.elements[state.selectedId]) state.selectedId = state.project.rootId;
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
  state.selectedId = state.project.rootId;
  state.history = [];
  state.future = [];
  emit("all");
}
