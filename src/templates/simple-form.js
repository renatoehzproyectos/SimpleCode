import { state, pushHistory, currentRootId, currentPage } from "../core/state.js";
import { addElement } from "../core/elements.js";
import { newBlockId } from "../core/project.js";

export default {
  title: "Formulario simple con alerta",
  desc: "Un campo de texto y un botón que muestra el valor escrito en una alerta al pulsarlo.",
  apply() {
    pushHistory();
    const p = state.project;
    const wrapId = addElement("container", currentRootId());
    p.elements[wrapId].name = "FormularioBox";
    Object.assign(p.elements[wrapId].style, { display: "flex", gap: "8px", padding: "12px", "align-items": "center" });

    const inputId = addElement("input", wrapId);
    p.elements[inputId].name = "CampoNombre";
    p.elements[inputId].attrs.placeholder = "Escribe tu nombre...";

    const sendId = addElement("button", wrapId);
    Object.assign(p.elements[sendId], { name: "BotonEnviar", text: "Enviar" });
    Object.assign(p.elements[sendId].style, { padding: "8px 16px", "border-radius": "6px", border: "none", "background-color": "#3a8fd9", color: "#fff", cursor: "pointer" });

    p.scripts.push({
      page: currentPage().id, event: "click", target: sendId, key: "", ms: 1000,
      children: [{ id: newBlockId(), type: "alert", value: { kind: "prop", target: inputId, prop: "value" } }],
    });
    return wrapId;
  },
};
