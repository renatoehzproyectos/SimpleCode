import "./styles/main.css";
import { on, emit } from "./core/bus.js";
import { initPreview } from "./editor/preview.js";
import { initHierarchy } from "./ui/hierarchy.js";
import { initInspector } from "./ui/inspector.js";
import { initScripts } from "./ui/scripts.js";
import { initAssets } from "./ui/assets.js";
import { initTemplates } from "./ui/templates.js";
import { initToolbar } from "./ui/toolbar.js";

// "all" = re-render every panel + reload the preview. Fired after new/load/import/undo/redo/template/etc.
on("all", () => ["hierarchy", "inspector", "assets", "scripts", "viewport"].forEach((e) => emit(e)));

initPreview();
initHierarchy();
initInspector();
initScripts();
initAssets();
initTemplates();
initToolbar();

emit("all");
