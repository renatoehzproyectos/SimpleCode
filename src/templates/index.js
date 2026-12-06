// To add a template: create a file in this folder that default-exports { title, desc, apply() }
// (apply must call pushHistory() first and return the id of the element to select), then list it here.
import buttonNavigate from "./button-navigate.js";
import togglePanel from "./toggle-panel.js";
import counter from "./counter.js";
import simpleForm from "./simple-form.js";

export const TEMPLATES = [buttonNavigate, togglePanel, counter, simpleForm];
