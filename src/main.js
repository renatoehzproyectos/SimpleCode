import "./styles/main.css";
import "./styles/mobile.css";
import { on, emit } from "./core/bus.js";
import { initPreview } from "./editor/preview.js";
import { initHierarchy } from "./ui/hierarchy.js";
import { initInspector } from "./ui/inspector.js";
import { initScripts } from "./ui/scripts.js";
import { initAssets } from "./ui/assets.js";
import { initTemplates } from "./ui/templates.js";
import { initToolbar } from "./ui/toolbar.js";
import { initMobile } from "./ui/mobile.js";
import { initPages, renderPageBar } from "./ui/pages.js";
import { initSettings } from "./ui/settings.js";
import { initCodeView } from "./ui/code-view.js";
import { initLayout } from "./core/layout.js";
import { initViewportFit } from "./editor/viewport-fit.js";

// "all" = re-render every panel + reload the preview. Fired after new/load/import/undo/redo/template/etc.
on("all", () => ["hierarchy", "inspector", "assets", "scripts", "viewport"].forEach((e) => emit(e)));

initPreview();
initHierarchy();
initInspector();
initScripts();
initAssets();
initTemplates();
initToolbar();
initPages();
initSettings();
initCodeView();
initMobile();
initViewportFit();
initLayout(); // after listeners exist: emits "layout" once

emit("all");
