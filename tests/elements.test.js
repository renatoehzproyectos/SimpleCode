import { describe, it, expect, beforeEach } from "vitest";
import { state, setProject } from "../src/core/state.js";
import { defaultProject } from "../src/core/project.js";
import { addElement, moveElement } from "../src/core/elements.js";

beforeEach(() => setProject(defaultProject()));

describe("moveElement (touch alternative to drag & drop)", () => {
  it("reorders among siblings", () => {
    const a = addElement("container", 0), b = addElement("container", 0);
    expect(moveElement(b, "up")).toBe(true);
    expect(state.project.elements[0].children).toEqual([b, a]);
    expect(moveElement(b, "up")).toBe(false); // already first
    expect(moveElement(b, "down")).toBe(true);
    expect(state.project.elements[0].children).toEqual([a, b]);
  });

  it("indents into the previous container and outdents back after its parent", () => {
    const a = addElement("container", 0), b = addElement("text", 0);
    expect(moveElement(b, "in")).toBe(true);
    expect(state.project.elements[b].parent).toBe(a);
    expect(moveElement(b, "out")).toBe(true);
    expect(state.project.elements[b].parent).toBe(0);
    expect(state.project.elements[0].children).toEqual([a, b]);
  });

  it("refuses leaf parents, root moves and root outdent", () => {
    const t = addElement("text", 0), c = addElement("container", 0);
    expect(moveElement(c, "in")).toBe(false);   // previous sibling is a leaf
    expect(moveElement(0, "up")).toBe(false);   // root
    expect(moveElement(t, "out")).toBe(false);  // parent is root
  });
});
