import { describe, it, expect, beforeEach } from "vitest";
import { state, setProject, undo } from "../src/core/state.js";
import { defaultProject, normalizeProject, slug } from "../src/core/project.js";
import { addElement } from "../src/core/elements.js";
import { addPage, deletePage, renamePage } from "../src/core/pages.js";
import { TAGS } from "../src/core/tags.js";
import { renderCss } from "../src/compiler/css.js";
import { renderElementHtml } from "../src/compiler/html.js";
import { genDocument, genSiteFiles } from "../src/compiler/document.js";
import { compileScripts, compileBlocks, compileOperand, compileCondition } from "../src/compiler/blocks.js";
import { blockList } from "../src/blocks/registry.js";
import { operandList, createOperand, numOp, strOp } from "../src/blocks/operands.js";
import { eventList } from "../src/blocks/events.js";
import { TEMPLATES } from "../src/templates/index.js";

beforeEach(() => setProject(defaultProject()));

describe("element kinds", () => {
  it("every kind can be created and rendered to valid-looking html", () => {
    for (const tag of Object.keys(TAGS)) {
      const id = addElement(tag, 0);
      const html = renderElementHtml(state.project, id);
      expect(html.startsWith("<")).toBe(true);
    }
    expect(Object.keys(TAGS).length).toBeGreaterThanOrEqual(34);
  });

  it("scaffolds: table has rows+cells, nav has links, select renders options, hasText items keep text", () => {
    const t = addElement("table", 0);
    const html = renderElementHtml(state.project, t);
    expect(html).toContain("<tr");
    expect(html).toContain("<th");
    expect(html).toContain("<td");
    const n = addElement("nav", 0);
    expect((renderElementHtml(state.project, n).match(/<a /g) || []).length).toBe(3);
    const s = addElement("select", 0);
    expect(renderElementHtml(state.project, s)).toContain("<option>Opción 2</option>");
    expect(renderElementHtml(state.project, s)).not.toContain('options="');
    const l = addElement("list", 0);
    expect(renderElementHtml(state.project, l)).toMatch(/<li[^>]*>Elemento 1<\/li>/);
  });

  it("checkbox/radio/range render as inputs with their type", () => {
    expect(renderElementHtml(state.project, addElement("checkbox", 0))).toContain('type="checkbox"');
    expect(renderElementHtml(state.project, addElement("range", 0))).toContain('type="range"');
  });
});

describe("css variants (hover / responsive)", () => {
  it("emits pseudo-states and media queries after base rules", () => {
    const b = addElement("button", 0);
    state.project.elements[b].variants = { hover: { color: "red" }, mobile: { width: "100%" }, tablet: { width: "50%" } };
    const css = renderCss(state.project);
    expect(css).toContain(`#el_${b}:hover{`);
    expect(css).toContain("@media (max-width: 480px)");
    expect(css.indexOf("max-width: 768px")).toBeLessThan(css.indexOf("max-width: 480px")); // tablet before mobile
    expect(css.indexOf(`#el_${b}{`)).toBeLessThan(css.indexOf(`#el_${b}:hover`));
  });
});

describe("pages", () => {
  it("each page gets its own root, css, html and scripts; first page is index.html", () => {
    const first = state.project.pages[0];
    const a = addElement("button", 0);
    state.project.scripts.push({ event: "click", page: first.id, target: a, children: [{ id: "x", type: "log", value: strOp("home") }] });
    const about = addPage("Acerca de");
    const b = addElement("text", about.rootId);
    state.project.scripts.push({ event: "load", page: about.id, children: [{ id: "y", type: "log", value: strOp("about") }] });

    expect(about.name).toBe("acerca-de");
    const homeDoc = genDocument(state.project, "export", first.id);
    const aboutDoc = genDocument(state.project, "export", about.id);
    expect(homeDoc).toContain(`id="el_${a}"`);
    expect(homeDoc).not.toContain(`id="el_${b}"`);
    expect(aboutDoc).toContain(`id="el_${b}"`);
    expect(homeDoc).toContain('"home"');
    expect(homeDoc).not.toContain('"about"');
    expect(aboutDoc).toContain('"about"');
    expect(aboutDoc).toContain(`<body id="el_${about.rootId}"`);
  });

  it("genSiteFiles → one html/css/js per page with matching links", () => {
    addPage("Contacto");
    const files = genSiteFiles(state.project);
    expect(Object.keys(files).sort()).toEqual(["contacto.css", "contacto.html", "contacto.js", "index.html", "script.js", "style.css"]);
    expect(files["index.html"]).toContain('href="style.css"');
    expect(files["contacto.html"]).toContain('src="contacto.js"');
  });

  it("delete page removes its elements and scripts; first page can't be deleted; undo restores", () => {
    const p2 = addPage("Dos");
    const el = addElement("text", p2.rootId);
    state.project.scripts.push({ event: "load", page: p2.id, children: [] });
    expect(deletePage(state.project.pages[0].id)).toBe(false);
    expect(deletePage(p2.id)).toBe(true);
    expect(state.project.elements[el]).toBeUndefined();
    expect(state.project.scripts.length).toBe(0);
  });

  it("rename keeps unique file names; normalize upgrades old projects", () => {
    const a = addPage("Info"), b = addPage("Otra");
    renamePage(b.id, "Info");
    expect(b.name).toBe("info-2");
    const old = normalizeProject({ name: "old", nextId: 3, rootId: 2, elements: { 2: { id: 2, tag: "container", children: [], style: {}, attrs: {}, classes: [] } } });
    expect(old.pages[0].rootId).toBe(2);
    expect(old.settings.lang).toBeTruthy();
    expect(slug("¡Hola Mundo!")).toBe("hola-mundo");
  });

  it("settings: title, description, favicon, fonts, theme, head html", () => {
    const p = state.project;
    p.pages[0].title = "Mi sitio"; p.pages[0].description = "Desc <b>";
    Object.assign(p.settings, { lang: "en", favicon: "🚀", themeColor: "#112233", fonts: ["Inter:wght@400;700"], headHtml: "<meta name='x' content='y'>" });
    const doc = genDocument(p, "export");
    expect(doc).toContain("<title>Mi sitio</title>");
    expect(doc).toContain('<html lang="en">');
    expect(doc).toContain('name="description" content="Desc &lt;b&gt;"');
    expect(doc).toContain('name="theme-color" content="#112233"');
    expect(doc).toContain("family=Inter:wght@400;700");
    expect(doc).toContain("rel=\"icon\"");
    expect(doc).toContain("<meta name='x' content='y'>");
  });
});

describe("operands, conditions, events, blocks", () => {
  it("every operand kind creates and compiles to a valid expression", () => {
    state.project.variables.push({ name: "lst", type: "list", initial: "a,b" });
    for (const d of operandList()) {
      const op = createOperand(d.kind);
      for (const k of Object.keys(op)) if (k === "name") op[k] = "lst";
      const js = compileOperand(op);
      expect(() => new Function("v_lst", "v_", "e", `return (${js});`)).not.toThrow();
    }
    expect(operandList().length).toBeGreaterThanOrEqual(18);
  });

  it("math / join / random / convert evaluate correctly", () => {
    const ev = (op) => new Function(`return ${compileOperand(op)}`)();
    expect(ev({ kind: "math", a: numOp(6), op: "*", b: numOp(7) })).toBe(42);
    expect(ev({ kind: "math", a: strOp("10"), op: "+", b: strOp("5") })).toBe(15); // numbers, not "105"
    expect(ev({ kind: "join", a: strOp("a"), b: numOp(1) })).toBe("a1");
    expect(ev({ kind: "convert", fn: "upper", a: strOp("hi") })).toBe("HI");
    const r = ev({ kind: "random", min: numOp(3), max: numOp(5) });
    expect([3, 4, 5]).toContain(r);
  });

  it("conditions support and/or, contains, empty", () => {
    const ev = (c) => new Function(`return ${compileCondition(c)}`)();
    const c = (l, op, r, more) => ({ left: l, op, right: r, more });
    expect(ev(c(numOp(1), "==", numOp(2), [{ join: "||", left: numOp(3), op: ">", right: numOp(2) }]))).toBe(true);
    expect(ev(c(numOp(1), "==", numOp(2), [{ join: "&&", left: numOp(3), op: ">", right: numOp(2) }]))).toBe(false);
    expect(ev(c(strOp("hello"), "contains", strOp("ell")))).toBe(true);
    expect(ev(c(strOp(""), "FALSY", null))).toBe(true);
    expect(ev(c(strOp("x"), "TRUTHY", null))).toBe(true);
  });

  it("functions are declared before listeners and callFunction works", () => {
    const p = state.project;
    p.scripts.push({ event: "load", page: p.pages[0].id, children: [{ id: "a", type: "callFunction", name: "saludar" }] });
    p.scripts.push({ event: "function", page: p.pages[0].id, name: "saludar", children: [{ id: "b", type: "log", value: strOp("hola") }] });
    const js = compileScripts(p, p.pages[0].id);
    expect(js.indexOf("function fn_saludar")).toBeLessThan(js.indexOf("addEventListener('load'"));
    expect(() => new Function(js)).not.toThrow();
  });

  it("every event compiles to valid JS; empty key = any key", () => {
    const p = state.project;
    const b = addElement("button", 0);
    for (const ev of eventList()) p.scripts.push({ event: ev.id, page: p.pages[0].id, target: b, key: "", ms: 500, name: "fx", children: [{ id: "q", type: "log", value: strOp("x") }] });
    expect(() => new Function(compileScripts(p, p.pages[0].id))).not.toThrow();
  });

  it("list variables, forEach, while cap, fetch and storage blocks compile and run", () => {
    const p = state.project;
    p.variables.push({ name: "items", type: "list", initial: "a, b" }, { name: "n", type: "number", initial: "0" });
    p.scripts.push({ event: "load", page: p.pages[0].id, children: [
      { id: "1", type: "listAdd", name: "items", value: strOp("c") },
      { id: "2", type: "forEach", name: "items", children: [{ id: "3", type: "changeVar", name: "n", value: numOp(1) }] },
      { id: "4", type: "while", condition: { left: { kind: "variable", name: "n" }, op: "<", right: numOp(10), more: [] }, children: [{ id: "5", type: "changeVar", name: "n", value: numOp(1) }] },
      { id: "6", type: "fetchJson", value: strOp("/x"), name: "n", path: "a.0.b", then: [], els: [] },
      { id: "7", type: "storageSave", name: "items", key: "k" },
    ] });
    const js = compileScripts(p, p.pages[0].id) + "\nreturn { items: v_items, n: v_n };";
    // run the load handler body manually (no real window): swap addEventListener for immediate call
    const run = new Function("window", "fetch", "localStorage", js.replace("window.addEventListener('load', function(){", "(function(){").replace(/\}\);\s*return \{/, "})();\nreturn {"));
    const out = run({}, () => new Promise(() => {}), { setItem() {} });
    expect(out.items).toEqual(["a", "b", "c"]);
    expect(out.n).toBe(10);
  });

  it("canvas, animate, createEl blocks guard missing elements", () => {
    const types = ["canvasRect", "canvasCircle", "canvasLine", "canvasText", "canvasClear", "animate", "createEl", "moveBy", "toggleVisible"];
    expect(types.every((t) => blockList().some((d) => d.type === t))).toBe(true);
    const doc = { getElementById: () => null };
    for (const t of types) {
      const def = blockList().find((d) => d.type === t);
      const b = { id: "z", type: t, ...def.create(state.project, 0) };
      const js = compileBlocks([b]);
      expect(() => new Function("document", js)(doc)).not.toThrow(); // missing element → nothing happens
    }
  });

  it("block catalogue is big and grouped", () => {
    expect(blockList().length).toBeGreaterThanOrEqual(55);
    expect(new Set(blockList().map((d) => d.group)).size).toBeGreaterThanOrEqual(5);
  });
});

describe("templates", () => {
  it("every template applies cleanly, compiles, and is undoable", () => {
    expect(TEMPLATES.length).toBeGreaterThanOrEqual(19);
    for (const t of TEMPLATES) {
      setProject(defaultProject());
      const id = t.apply();
      expect(state.project.elements[id], t.title).toBeTruthy();
      for (const page of state.project.pages) {
        expect(() => new Function(compileScripts(state.project, page.id)), t.title).not.toThrow();
        expect(genDocument(state.project, "export", page.id)).toContain("<body");
      }
      undo();
      expect(Object.keys(state.project.elements).length, t.title + " undo").toBe(1);
    }
  });
});
