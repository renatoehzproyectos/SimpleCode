// Conditions for if / while blocks: a first comparison plus optional "and/or" comparisons.
//   { left, op, right, more: [{ join: "&&"|"||", left, op, right }] }
import { numOp } from "./operands.js";

export const CONDITION_OPS = [
  ["==", "="], ["!=", "≠"], [">", ">"], ["<", "<"], [">=", "≥"], ["<=", "≤"],
  ["contains", "contains"], ["TRUTHY", "is true / not empty"], ["FALSY", "is false / empty"],
];
export const UNARY_OPS = new Set(["TRUTHY", "FALSY"]);

export const defaultCondition = () => ({ left: numOp(1), op: "==", right: numOp(1), more: [] });

function one(c, op) {
  const L = op(c.left);
  if (c.op === "TRUTHY") return `!!(${L})`;
  if (c.op === "FALSY") return `!(${L})`;
  const R = op(c.right);
  if (c.op === "contains") return `String(${L}).includes(String(${R}))`;
  return `(${L} ${["==", "!=", ">", "<", ">=", "<="].includes(c.op) ? c.op : "=="} ${R})`;
}

export function compileConditionWith(c, op) {
  if (!c) return "true";
  let out = one(c, op);
  for (const m of c.more || []) out += ` ${m.join === "||" ? "||" : "&&"} ${one(m, op)}`;
  return `(${out})`;
}
