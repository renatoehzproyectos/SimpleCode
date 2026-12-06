import { state } from "./state.js";
import { emit } from "./bus.js";

/** Select an element. fromFrame=true when the click came from the preview (it already highlighted itself). */
export function selectElement(id, { fromFrame = false } = {}) {
  if (!state.project.elements[id]) return;
  state.selectedId = id;
  emit("hierarchy");
  emit("inspector");
  emit("select", { id, fromFrame });
}
