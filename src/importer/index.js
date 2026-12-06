// Entry point for "📦 Importar": decides zip vs loose files, confirms, swaps the project in.
import { projectFromZip } from "./zip.js";
import { projectFromLooseFiles } from "./loose.js";
import { setProject, setStatus } from "../core/state.js";

export async function importFiles(files) {
  try {
    setStatus("Leyendo archivos...");
    const isZip = files.length === 1 && /\.zip$/i.test(files[0].name);
    const { project, label } = isZip ? await projectFromZip(files[0]) : await projectFromLooseFiles(files);

    const count = Object.keys(project.elements).length;
    if (!confirm(`Se importaron ${count} elementos desde '${label}'.\n¿Reemplazar el proyecto actual? Se perderá lo no guardado.`)) {
      setStatus("Importación cancelada.");
      return;
    }
    setProject(project);
    setStatus("Proyecto importado. Revisa la pestaña Assets para el CSS/JS que no se pudo convertir a bloques.");
  } catch (err) {
    console.error(err);
    alert("Error al importar: " + err.message);
    setStatus("Error al importar.");
  }
}
