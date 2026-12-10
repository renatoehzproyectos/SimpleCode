import { state, pushHistory, currentRootId, currentPage } from "../core/state.js";
import { addElement } from "../core/elements.js";
import { newBlockId } from "../core/project.js";

export default {
  title: "Mostrar / Ocultar panel",
  desc: "Un botón que muestra u oculta un panel usando una variable booleana y un bloque If/Else.",
  apply() {
    pushHistory();
    const p = state.project;
    if (!p.variables.some((v) => v.name === "panelVisible")) p.variables.push({ name: "panelVisible", type: "boolean", initial: "true" });

    const btnId = addElement("button", currentRootId());
    const btn = p.elements[btnId]; btn.name = "BotonToggle"; btn.text = "Mostrar/Ocultar panel";
    Object.assign(btn.style, { padding: "8px 18px", "background-color": "#3a8fd9", color: "#fff", border: "none", "border-radius": "6px", cursor: "pointer" });

    const panelId = addElement("container", currentRootId());
    const panel = p.elements[panelId]; panel.name = "Panel";
    Object.assign(panel.style, { padding: "16px", "background-color": "#f0f0f0", "border-radius": "8px", "margin-top": "10px" });
    const txtId = addElement("text", panelId);
    p.elements[txtId].text = "¡Este panel se puede mostrar u ocultar!";

    const setDisplay = (v) => ({ id: newBlockId(), type: "setStyle", target: panelId, prop: "display", customProp: "", value: { kind: "string", value: v } });
    const setVisible = (v) => ({ id: newBlockId(), type: "setVar", name: "panelVisible", value: { kind: "boolean", value: v } });
    p.scripts.push({
      page: currentPage().id, event: "click", target: btnId, key: "", ms: 1000,
      children: [{
        id: newBlockId(), type: "if",
        condition: { left: { kind: "variable", name: "panelVisible" }, op: "==", right: { kind: "boolean", value: true } },
        then: [setDisplay("none"), setVisible(false)],
        els: [setDisplay(""), setVisible(true)],
      }],
    });
    return btnId;
  },
};
