// Single source of truth for the element kinds the editor knows about.
// To add a new element kind: add ONE entry here. The "+ Add" dropdown, tree icon,
// compiler and inspector pick it up automatically (inspector extras: ui/inspector.js ATTR_FIELDS).
//
//  html   → real HTML tag emitted
//  leaf   → cannot have children (its content is `text`)
//  defaults() → fresh { name, text, style, attrs } for a new element

export const TAGS = {
  container: {
    label: "Container (div)", html: "div", icon: "▭", leaf: false,
    defaults: () => ({ text: "", style: { padding: "12px", "min-height": "60px", border: "1px dashed #cccccc" }, attrs: {} }),
  },
  text: {
    label: "Text (p)", html: "p", icon: "T", leaf: true,
    defaults: () => ({ text: "Text block", style: { "font-size": "14px", color: "#222222" }, attrs: {} }),
  },
  heading: {
    label: "Heading (h2)", html: "h2", icon: "H", leaf: true,
    defaults: () => ({ text: "Heading", style: { "font-size": "28px", "font-weight": "700", color: "#111111" }, attrs: {} }),
  },
  button: {
    label: "Button", html: "button", icon: "▣", leaf: true,
    defaults: () => ({
      text: "Button", attrs: {},
      style: { padding: "8px 16px", "background-color": "#3a8fd9", color: "#ffffff", border: "none", "border-radius": "6px", cursor: "pointer" },
    }),
  },
  image: {
    label: "Image", html: "img", icon: "🖼", leaf: true,
    defaults: () => ({ text: "", attrs: { src: "https://placehold.co/300x180", alt: "image" }, style: { width: "300px", height: "auto" } }),
  },
  input: {
    label: "Input", html: "input", icon: "⌨", leaf: true,
    defaults: () => ({
      text: "", attrs: { type: "text", placeholder: "Type here...", value: "" },
      style: { padding: "8px", border: "1px solid #ccc", "border-radius": "4px" },
    }),
  },
  textarea: {
    label: "Textarea", html: "textarea", icon: "▤", leaf: true,
    defaults: () => ({
      text: "", attrs: { placeholder: "Type here..." },
      style: { padding: "8px", border: "1px solid #ccc", "border-radius": "4px", width: "260px", height: "80px" },
    }),
  },
  link: {
    label: "Link (a)", html: "a", icon: "🔗", leaf: true,
    defaults: () => ({ text: "Link", attrs: { href: "#" }, style: { color: "#3a8fd9" } }),
  },
  video: {
    label: "Video", html: "video", icon: "▶", leaf: true,
    defaults: () => ({ text: "", attrs: { src: "", controls: true }, style: { width: "320px" } }),
  },
  canvas: {
    label: "Canvas", html: "canvas", icon: "▦", leaf: true,
    defaults: () => ({ text: "", attrs: { width: "300", height: "150" }, style: { "background-color": "#eeeeee" } }),
  },
  icon: {
    label: "Inline (span)", html: "span", icon: "•", leaf: true,
    defaults: () => ({ text: "★", attrs: {}, style: { "font-size": "18px" } }),
  },
};

export const isLeafTag = (tag) => !!TAGS[tag]?.leaf;
export const tagHtml = (tag) => TAGS[tag]?.html || "div";
export const tagIcon = (tag) => TAGS[tag]?.icon || "▭";

export const VOID_HTML_TAGS = ["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"];
export const BOOL_ATTRS = ["controls", "disabled", "checked", "readonly", "required", "autoplay", "loop", "muted", "selected", "multiple", "autofocus"];
