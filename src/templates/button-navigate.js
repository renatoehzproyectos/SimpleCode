import { state, pushHistory, currentRootId, currentPage } from "../core/state.js";
import { addElement } from "../core/elements.js";
import { newBlockId } from "../core/project.js";

export default {
  title: "Botón que navega a una página",
  desc: "Un botón que, al pulsarlo, abre una URL. Edita la URL en el bloque de script después de insertarlo.",
  apply() {
    pushHistory();
    const id = addElement("button", currentRootId());
    const el = state.project.elements[id];
    el.name = "BotonNavegar"; el.text = "Ir a la página";
    Object.assign(el.style, { padding: "10px 22px", "background-color": "#3a8fd9", color: "#ffffff", border: "none", "border-radius": "6px", cursor: "pointer", "font-size": "15px" });
    state.project.scripts.push({
      page: currentPage().id, event: "click", target: id, key: "", ms: 1000,
      children: [{ id: newBlockId(), type: "navigate", value: { kind: "string", value: "https://example.com" } }],
    });
    return id;
  },
};
