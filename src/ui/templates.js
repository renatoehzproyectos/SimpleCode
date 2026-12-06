import { h, $ } from "./dom.js";
import { state, setStatus } from "../core/state.js";
import { TEMPLATES } from "../templates/index.js";
import { emit } from "../core/bus.js";

export function initTemplates() {
  $("#templateList").replaceChildren(
    ...TEMPLATES.map((t) =>
      h("div", { class: "tpl-card" },
        h("h5", {}, t.title),
        h("p", {}, t.desc),
        h("button", {
          class: "primary",
          onClick: () => {
            state.selectedId = t.apply();
            $('.tabs .tab[data-tab="hierarchy"]').click();
            emit("all");
            emit("ui:closeSheets"); // phones: reveal the result on the canvas
            setStatus("Plantilla insertada: " + t.title);
          },
        }, "+ Insertar plantilla")
      )
    )
  );
}
