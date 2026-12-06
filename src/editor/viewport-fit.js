// Sizes the preview iframe.
//  desktop: width from the device select, height 700 (unchanged from the original app).
//  compact: the frame is SCALED DOWN to fit the screen width and is as tall as the canvas, so the page
//           looks like a real screen and nothing needs sideways scrolling.
//  "fit" (Pantalla auto): frame width = available width → the page at the phone's real size.
import { $ } from "../ui/dom.js";
import { on } from "../core/bus.js";
import { isCompact, isRail } from "../core/layout.js";

const frame = $("#viewportFrame");
const wrap = $("#canvasWrap");
const select = $("#deviceSelect");
let userPicked = false;

export function fitViewport() {
  const compact = isCompact();
  const pad = compact ? 10 : 16;
  const availW = Math.max(200, wrap.clientWidth - pad * 2);
  const availH = Math.max(200, wrap.clientHeight - pad * 2);
  const w = select.value === "fit" ? availW : parseInt(select.value) || 1024;

  let scale = 1, h = 700;
  if (compact) {
    scale = Math.min(1, availW / w);
    h = Math.max(300, Math.floor(availH / scale));
  }
  frame.width = w;
  frame.height = h;
  frame.style.transformOrigin = "0 0";
  frame.style.transform = scale < 1 ? `scale(${scale})` : "";
  // layout box must shrink with the visual size, otherwise the wrapper keeps the unscaled size
  frame.style.marginRight = scale < 1 ? `${-(w * (1 - scale))}px` : "";
  frame.style.marginBottom = scale < 1 ? `${-(h * (1 - scale))}px` : "";
}

export function initViewportFit() {
  select.addEventListener("change", () => { userPicked = true; fitViewport(); });
  on("layout", () => {
    // sensible default per layout until the user picks one: portrait → real screen size, landscape → phone-sized
    if (!userPicked) select.value = !isCompact() ? "1024" : isRail() ? "390" : "fit";
    fitViewport();
  });
  new ResizeObserver(fitViewport).observe(wrap);
  window.addEventListener("orientationchange", () => setTimeout(fitViewport, 250));
}
