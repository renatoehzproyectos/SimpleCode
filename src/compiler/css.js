export function renderCss(project) {
  const lines = ["*{box-sizing:border-box;}", "body{margin:0;}"];
  Object.values(project.elements)
    .sort((a, b) => a.id - b.id)
    .forEach((e) => {
      const keys = Object.keys(e.style || {});
      if (!keys.length) return;
      const decls = keys.map((k) => `  ${k}: ${e.style[k]};`).join("\n");
      const sel = e.id === project.rootId ? "body" : "#el_" + e.id;
      lines.push(`${sel}{\n${decls}\n}`);
    });
  return lines.join("\n");
}
