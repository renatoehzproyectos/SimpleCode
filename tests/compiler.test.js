import { describe, it, expect, beforeEach } from "vitest";
import { state, setProject, pushHistory, undo, redo } from "../src/core/state.js";
import { defaultProject, normalizeProject } from "../src/core/project.js";
import { addElement, deleteElementRec, reparent } from "../src/core/elements.js";
import { compileScripts, compileBlocks, compileOperand } from "../src/compiler/blocks.js";
import { renderElementHtml } from "../src/compiler/html.js";
import { genDocument } from "../src/compiler/document.js";
import { blockList } from "../src/blocks/registry.js";
import { createBlock, renderBlockList } from "../src/ui/block-editor.js";
import { TEMPLATES } from "../src/templates/index.js";

beforeEach(() => setProject(defaultProject()));

describe("compiler", () => {
  it("compiles operands", () => {
    expect(compileOperand({ kind: "number", value: "3" })).toBe("3");
    expect(compileOperand({ kind: "string", value: 'a"b' })).toBe('"a\\"b"');
    expect(compileOperand({ kind: "variable", name: "x" })).toBe("v_x");
    expect(compileOperand({ kind: "prop", target: 4, prop: "value" })).toContain("el_'+4");
  });

  it("uses a unique loop variable per nesting level", () => {
    const inner = { type: "repeat", count: { kind: "number", value: 2 }, children: [{ type: "log", value: { kind: "string", value: "x" } }] };
    const outer = { type: "repeat", count: { kind: "number", value: 3 }, children: [inner] };
    const js = compileBlocks([outer]);
    expect(js).toContain("let i0=0");
    expect(js).toContain("let i1=0");
    expect(() => new Function(js)).not.toThrow();
  });

  it("every block type creates, compiles to valid JS, and renders", () => {
    const list = [];
    for (const def of blockList()) list.push(createBlock(def.type));
    expect(list.length).toBeGreaterThanOrEqual(17);
    const js = compileBlocks(list);
    expect(() => new Function("v_var1", js)).not.toThrow();
    const box = document.createElement("div");
    expect(() => renderBlockList(list, box)).not.toThrow();
    expect(box.querySelectorAll(".blk").length).toBeGreaterThanOrEqual(list.length);
  });

  it("every template produces runnable scripts", () => {
    for (const t of TEMPLATES) {
      setProject(defaultProject());
      const id = t.apply();
      expect(state.project.elements[id]).toBeTruthy();
      expect(() => new Function(compileScripts(state.project))).not.toThrow();
    }
  });

  it("counter template: plus handler increments and writes text", () => {
    TEMPLATES.find((t) => t.title.startsWith("Contador")).apply();
    const js = compileScripts(state.project);
    expect(js).toContain("let v_count = 0;");
    expect(js).toContain("v_count += 1;");
    expect(js).toContain("v_count += -1;");
  });
});

describe("html / document", () => {
  it("escapes text and attributes, handles void tags and boolean attrs", () => {
    const b = addElement("button", 0); state.project.elements[b].text = "<b>&";
    const i = addElement("input", 0);
    const v = addElement("video", 0);
    expect(renderElementHtml(state.project, b)).toContain("&lt;b&gt;&amp;");
    expect(renderElementHtml(state.project, i)).toMatch(/<input [^>]*\/>/);
    expect(renderElementHtml(state.project, v)).toContain(" controls");
  });

  it("edit mode injects the bridge and skips user scripts; export is clean", () => {
    TEMPLATES.find((t) => t.title.startsWith("Botón que navega")).apply();
    const edit = genDocument(state.project, "edit");
    const exp = genDocument(state.project, "export");
    expect(edit).toContain("studio:true");
    expect(edit).not.toContain("example.com");
    expect(exp).not.toContain("studio:true");
    expect(exp).toContain("example.com");
    expect(exp.match(/<\/script>/g).length).toBe(1);
  });

  it("keeps imported css/js and external urls", () => {
    Object.assign(state.project, { extraCss: ".a:hover{color:red}", rawScript: "console.log(1)", externalJsUrls: ["https://x/y.js"], externalCssUrls: ["https://x/y.css"] });
    const doc = genDocument(state.project, "export");
    expect(doc).toContain(".a:hover{color:red}");
    expect(doc).toContain("console.log(1)");
    expect(doc.indexOf('src="https://x/y.js"')).toBeLessThan(doc.indexOf("console.log(1)"));
    expect(doc).toContain('href="https://x/y.css"');
  });
});

describe("state", () => {
  it("undo/redo restores project", () => {
    pushHistory();
    const id = addElement("text", 0);
    expect(state.project.elements[id]).toBeTruthy();
    undo();
    expect(state.project.elements[id]).toBeUndefined();
    redo();
    expect(state.project.elements[id]).toBeTruthy();
  });

  it("reparent blocks cycles and leaf parents; delete cleans script targets", () => {
    const a = addElement("container", 0), b = addElement("container", a);
    reparent(a, b); // cycle → ignored
    expect(state.project.elements[a].parent).toBe(0);
    const t = addElement("text", 0);
    reparent(b, t); // leaf → falls back to root
    expect(state.project.elements[b].parent).toBe(0);
    state.project.scripts.push({ event: "click", target: t, children: [] });
    deleteElementRec(t);
    expect(state.project.scripts[0].target).toBeNull();
  });

  it("normalizeProject fills fields missing in old saves", () => {
    const p = normalizeProject({ name: "old", nextId: 1, rootId: 0, elements: { 0: { id: 0, tag: "container", children: [], style: {}, attrs: {}, classes: [] } } });
    expect(p.variables).toEqual([]);
    expect(p.externalJsUrls).toEqual([]);
    expect(p.extraCss).toBe("");
  });
});
