// "Ver código": read-only viewer of the generated files with a Copy button.
import { $, h } from "./dom.js";
import { state, setStatus } from "../core/state.js";
import { genDocument, genSiteFiles } from "../compiler/document.js";

const modal = $("#codeModal");
let files = {};

function refresh() {
  $("#codeText").value = files[$("#codeFile").value] ?? "";
}

export function openCodeView() {
  files = { "(página actual, un solo archivo)": genDocument(state.project, "export", state.pageId), ...genSiteFiles(state.project) };
  $("#codeFile").replaceChildren(...Object.keys(files).map((n) => h("option", { value: n }, n)));
  refresh();
  modal.classList.add("show");
}

export function initCodeView() {
  $("#btnCode").addEventListener("click", openCodeView);
  $("#codeFile").addEventListener("change", refresh);
  $("#btnCodeClose").addEventListener("click", () => modal.classList.remove("show"));
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.remove("show"); });
  $("#btnCodeCopy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($("#codeText").value); setStatus("Código copiado."); }
    catch { $("#codeText").select(); document.execCommand("copy"); setStatus("Código copiado."); }
  });
}
