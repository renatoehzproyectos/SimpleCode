// Tiny pub/sub. Lets modules talk without importing each other (no circular deps).
//
// Events used in the app:
//   "viewport"   → recompile the project and reload the preview iframe
//   "hierarchy"  → re-render the element tree
//   "inspector"  → re-render Style/Attributes tabs
//   "scripts"    → re-render the block editor
//   "assets"     → re-render variables / saved projects / imported CSS+JS
//   "all"        → everything above (after load/new/import/undo/redo)
//   "status"     → payload: string shown in the status bar
const handlers = {};

export function on(event, fn) {
  (handlers[event] ||= []).push(fn);
}

export function emit(event, payload) {
  (handlers[event] || []).forEach((fn) => fn(payload));
}
