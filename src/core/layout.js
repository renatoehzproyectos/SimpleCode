// Decides "desktop" vs "compact" (phones, narrow windows) and, inside compact, where the dock lives.
// Result is exposed as <html data-layout="desktop|compact" data-orient="bottom|rail"> so CSS and JS share ONE rule.
//   compact + bottom → portrait phone: dock at the bottom, panels are bottom sheets
//   compact + rail   → landscape phone (short height): dock is a left rail, side panels are drawers
import { emit } from "./bus.js";

const COMPACT = "(max-width: 820px), (pointer: coarse) and (max-height: 600px)";
const RAIL = "(orientation: landscape) and (max-height: 600px)";

export const isCompact = () => document.documentElement.dataset.layout === "compact";
export const isRail = () => document.documentElement.dataset.orient === "rail";

export function initLayout() {
  const mqC = matchMedia(COMPACT);
  const mqR = matchMedia(RAIL);
  const apply = () => {
    const root = document.documentElement;
    root.dataset.layout = mqC.matches ? "compact" : "desktop";
    root.dataset.orient = mqC.matches && mqR.matches ? "rail" : "bottom";
    emit("layout");
  };
  mqC.addEventListener("change", apply);
  mqR.addEventListener("change", apply);
  apply();
}
