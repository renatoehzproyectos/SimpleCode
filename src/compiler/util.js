export const esc = (s) =>
  String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const jsStr = (s) => JSON.stringify(String(s == null ? "" : s));

export const indent = (s) => s.split("\n").map((l) => "  " + l).join("\n");
