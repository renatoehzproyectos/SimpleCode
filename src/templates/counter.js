import { state, pushHistory, currentRootId, currentPage } from "../core/state.js";
import { addElement } from "../core/elements.js";
import { newBlockId } from "../core/project.js";

export default {
  title: "Contador (+ / -)",
  desc: "Dos botones que suman y restan una variable numérica mostrada en pantalla.",
  apply() {
    pushHistory();
    const p = state.project;
    let varName = "count", n = 1;
    while (p.variables.some((v) => v.name === varName)) varName = "count" + ++n;
    p.variables.push({ name: varName, type: "number", initial: "0" });

    const wrapId = addElement("container", currentRootId());
    Object.assign(p.elements[wrapId], { name: "ContadorBox" });
    Object.assign(p.elements[wrapId].style, { display: "flex", "align-items": "center", gap: "10px", padding: "12px" });

    const btnStyle = (bg) => ({ padding: "6px 14px", "font-size": "18px", "border-radius": "6px", border: "none", "background-color": bg, color: "#fff", cursor: "pointer" });
    const minusId = addElement("button", wrapId);
    Object.assign(p.elements[minusId], { name: "BotonMenos", text: "-" });
    Object.assign(p.elements[minusId].style, btnStyle("#e5534b"));

    const displayId = addElement("text", wrapId);
    Object.assign(p.elements[displayId], { name: "ContadorTexto", text: "0" });
    Object.assign(p.elements[displayId].style, { "font-size": "22px", "min-width": "40px", "text-align": "center" });

    const plusId = addElement("button", wrapId);
    Object.assign(p.elements[plusId], { name: "BotonMas", text: "+" });
    Object.assign(p.elements[plusId].style, btnStyle("#4caf50"));

    const step = (btnId, by) => p.scripts.push({
      page: currentPage().id, event: "click", target: btnId, key: "", ms: 1000,
      children: [
        { id: newBlockId(), type: "changeVar", name: varName, value: { kind: "number", value: by } },
        { id: newBlockId(), type: "setText", target: displayId, value: { kind: "variable", name: varName } },
      ],
    });
    step(plusId, 1);
    step(minusId, -1);
    return wrapId;
  },
};
