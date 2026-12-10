// To add a template: write it with defineTemplate() (templates/kit.js) or as { title, desc, apply() }
// (apply must call pushHistory() first and return the id of the element to select), then list it here.
import buttonNavigate from "./button-navigate.js";
import togglePanel from "./toggle-panel.js";
import counter from "./counter.js";
import simpleForm from "./simple-form.js";
import { navbarTpl, heroTpl, cardsTpl, pricingTpl, contactTpl, faqTpl, multipageTpl, darkModeTpl } from "./site.js";
import { todoTpl, stopwatchTpl, calculatorTpl, guessTpl, bouncingBallTpl, apiTpl, savedNoteTpl } from "./apps.js";

export const TEMPLATES = [
  // sites
  multipageTpl, navbarTpl, heroTpl, cardsTpl, pricingTpl, contactTpl, faqTpl, darkModeTpl,
  // apps & games
  todoTpl, stopwatchTpl, calculatorTpl, guessTpl, bouncingBallTpl, apiTpl, savedNoteTpl,
  // basics (tutorials)
  buttonNavigate, togglePanel, counter, simpleForm,
];
