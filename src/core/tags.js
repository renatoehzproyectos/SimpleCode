// Single source of truth for the element kinds the editor knows about.
// To add a new element kind: add ONE entry here. The "+ Add" dropdown, the ＋ palette, tree icon,
// compiler and inspector pick it up automatically (inspector extras: ui/inspector.js ATTR_FIELDS).
//
//  html     → real HTML tag emitted (advanced: any element's tag can be overridden in Attributes → "HTML tag")
//  leaf     → cannot have children (its content is `text`)
//  hasText  → non-leaf that ALSO has its own text (li, td…): text is rendered before the children
//  group    → palette section
//  defaults() → fresh { text, style, attrs }
//  scaffold(id, add) → optional: create default children. add(tag, parentId, {text,attrs,style}) → new id

const pad = (v) => ({ padding: v });

export const TAGS = {
  /* ---------- structure ---------- */
  container: { group: "Estructura", label: "Container (div)", html: "div", icon: "▭", leaf: false,
    defaults: () => ({ text: "", style: { padding: "12px", "min-height": "60px", border: "1px dashed #cccccc" }, attrs: {} }) },
  section: { group: "Estructura", label: "Section", html: "section", icon: "▤", leaf: false,
    defaults: () => ({ text: "", style: { ...pad("40px 20px"), "min-height": "80px" }, attrs: {} }) },
  header: { group: "Estructura", label: "Header", html: "header", icon: "⬒", leaf: false,
    defaults: () => ({ text: "", style: { ...pad("16px 24px"), "background-color": "#f4f6f8" }, attrs: {} }),
    scaffold: (id, add) => add("heading", id, { text: "Mi sitio", style: { margin: "0", "font-size": "22px" } }) },
  nav: { group: "Estructura", label: "Nav", html: "nav", icon: "☰", leaf: false,
    defaults: () => ({ text: "", style: { display: "flex", gap: "16px", "align-items": "center", padding: "10px 0" }, attrs: {} }),
    scaffold: (id, add) => ["Inicio", "Acerca", "Contacto"].forEach((t) => add("link", id, { text: t, attrs: { href: "#" } })) },
  footer: { group: "Estructura", label: "Footer", html: "footer", icon: "⬓", leaf: false,
    defaults: () => ({ text: "", style: { ...pad("20px"), "text-align": "center", color: "#666666", "background-color": "#f4f6f8" }, attrs: {} }),
    scaffold: (id, add) => add("text", id, { text: "© 2026 Mi sitio" }) },
  divider: { group: "Estructura", label: "Divider (hr)", html: "hr", icon: "―", leaf: true,
    defaults: () => ({ text: "", style: { border: "none", "border-top": "1px solid #dddddd", margin: "16px 0" }, attrs: {} }) },
  iframe: { group: "Estructura", label: "Embed (iframe)", html: "iframe", icon: "⧉", leaf: true,
    defaults: () => ({ text: "", attrs: { src: "https://example.com" }, style: { width: "100%", height: "300px", border: "none" } }) },

  /* ---------- text ---------- */
  heading: { group: "Texto", label: "Heading (h2)", html: "h2", icon: "H", leaf: true,
    defaults: () => ({ text: "Heading", style: { "font-size": "28px", "font-weight": "700", color: "#111111" }, attrs: {} }) },
  text: { group: "Texto", label: "Text (p)", html: "p", icon: "T", leaf: true,
    defaults: () => ({ text: "Text block", style: { "font-size": "14px", color: "#222222" }, attrs: {} }) },
  link: { group: "Texto", label: "Link (a)", html: "a", icon: "🔗", leaf: true,
    defaults: () => ({ text: "Link", attrs: { href: "#" }, style: { color: "#3a8fd9" } }) },
  icon: { group: "Texto", label: "Inline (span)", html: "span", icon: "•", leaf: true,
    defaults: () => ({ text: "★", attrs: {}, style: { "font-size": "18px" } }) },
  quote: { group: "Texto", label: "Quote", html: "blockquote", icon: "❝", leaf: true,
    defaults: () => ({ text: "Una cita inspiradora.", attrs: {}, style: { margin: "12px 0", padding: "8px 16px", "border-left": "4px solid #3a8fd9", color: "#444444", "font-style": "italic" } }) },
  pre: { group: "Texto", label: "Code block", html: "pre", icon: "⌗", leaf: true,
    defaults: () => ({ text: "console.log('hola');", attrs: {}, style: { padding: "12px", "background-color": "#1e1e1e", color: "#d4d4d4", "border-radius": "8px", "font-family": "monospace", "overflow-x": "auto" } }) },
  label: { group: "Texto", label: "Label", html: "label", icon: "🏷", leaf: true,
    defaults: () => ({ text: "Etiqueta", attrs: {}, style: { "font-size": "14px" } }) },
  list: { group: "Texto", label: "List (ul)", html: "ul", icon: "≣", leaf: false,
    defaults: () => ({ text: "", attrs: {}, style: { "padding-left": "24px" } }),
    scaffold: (id, add) => [1, 2, 3].forEach((n) => add("listitem", id, { text: "Elemento " + n })) },
  olist: { group: "Texto", label: "Numbered list (ol)", html: "ol", icon: "①", leaf: false,
    defaults: () => ({ text: "", attrs: {}, style: { "padding-left": "24px" } }),
    scaffold: (id, add) => [1, 2, 3].forEach((n) => add("listitem", id, { text: "Paso " + n })) },
  listitem: { group: "Texto", label: "List item (li)", html: "li", icon: "·", leaf: false, hasText: true,
    defaults: () => ({ text: "Elemento", attrs: {}, style: {} }) },

  /* ---------- media ---------- */
  image: { group: "Media", label: "Image", html: "img", icon: "🖼", leaf: true,
    defaults: () => ({ text: "", attrs: { src: "https://placehold.co/300x180", alt: "image" }, style: { width: "300px", height: "auto" } }) },
  video: { group: "Media", label: "Video", html: "video", icon: "▶", leaf: true,
    defaults: () => ({ text: "", attrs: { src: "", controls: true }, style: { width: "320px" } }) },
  audio: { group: "Media", label: "Audio", html: "audio", icon: "♪", leaf: true,
    defaults: () => ({ text: "", attrs: { src: "", controls: true }, style: {} }) },
  canvas: { group: "Media", label: "Canvas", html: "canvas", icon: "▦", leaf: true,
    defaults: () => ({ text: "", attrs: { width: "300", height: "150" }, style: { "background-color": "#eeeeee" } }) },

  /* ---------- forms ---------- */
  form: { group: "Formularios", label: "Form", html: "form", icon: "📝", leaf: false,
    defaults: () => ({ text: "", attrs: {}, style: { display: "flex", "flex-direction": "column", gap: "10px", padding: "12px", "max-width": "360px" } }),
    scaffold: (id, add) => {
      add("input", id, { attrs: { type: "text", placeholder: "Tu nombre", name: "nombre" } });
      add("button", id, { text: "Enviar", attrs: { type: "submit" } });
    } },
  input: { group: "Formularios", label: "Input", html: "input", icon: "⌨", leaf: true,
    defaults: () => ({ text: "", attrs: { type: "text", placeholder: "Type here...", value: "" }, style: { padding: "8px", border: "1px solid #ccc", "border-radius": "4px" } }) },
  textarea: { group: "Formularios", label: "Textarea", html: "textarea", icon: "▤", leaf: true,
    defaults: () => ({ text: "", attrs: { placeholder: "Type here..." }, style: { padding: "8px", border: "1px solid #ccc", "border-radius": "4px", width: "260px", height: "80px" } }) },
  select: { group: "Formularios", label: "Select", html: "select", icon: "▾", leaf: true,
    defaults: () => ({ text: "", attrs: { options: "Opción 1, Opción 2, Opción 3" }, style: { padding: "8px", border: "1px solid #ccc", "border-radius": "4px" } }) },
  checkbox: { group: "Formularios", label: "Checkbox", html: "input", icon: "☑", leaf: true,
    defaults: () => ({ text: "", attrs: { type: "checkbox" }, style: { width: "18px", height: "18px" } }) },
  radio: { group: "Formularios", label: "Radio", html: "input", icon: "◉", leaf: true,
    defaults: () => ({ text: "", attrs: { type: "radio", name: "grupo" }, style: { width: "18px", height: "18px" } }) },
  range: { group: "Formularios", label: "Slider", html: "input", icon: "⎯", leaf: true,
    defaults: () => ({ text: "", attrs: { type: "range", min: "0", max: "100", value: "50" }, style: { width: "200px" } }) },
  progress: { group: "Formularios", label: "Progress", html: "progress", icon: "▰", leaf: true,
    defaults: () => ({ text: "", attrs: { value: "40", max: "100" }, style: { width: "200px" } }) },
  button: { group: "Formularios", label: "Button", html: "button", icon: "▣", leaf: true,
    defaults: () => ({ text: "Button", attrs: {}, style: { padding: "8px 16px", "background-color": "#3a8fd9", color: "#ffffff", border: "none", "border-radius": "6px", cursor: "pointer" } }) },

  /* ---------- tables ---------- */
  table: { group: "Tablas", label: "Table", html: "table", icon: "▦", leaf: false,
    defaults: () => ({ text: "", attrs: {}, style: { "border-collapse": "collapse", width: "100%" } }),
    scaffold: (id, add) => {
      const head = add("tablerow", id);
      ["Columna A", "Columna B"].forEach((t) => add("tableheader", head, { text: t }));
      for (let r = 0; r < 2; r++) {
        const row = add("tablerow", id);
        ["Dato", "Dato"].forEach((t) => add("tablecell", row, { text: t }));
      }
    } },
  tablerow: { group: "Tablas", label: "Table row (tr)", html: "tr", icon: "═", leaf: false,
    defaults: () => ({ text: "", attrs: {}, style: {} }) },
  tablecell: { group: "Tablas", label: "Cell (td)", html: "td", icon: "▫", leaf: false, hasText: true,
    defaults: () => ({ text: "Dato", attrs: {}, style: { border: "1px solid #dddddd", padding: "8px" } }) },
  tableheader: { group: "Tablas", label: "Header cell (th)", html: "th", icon: "▪", leaf: false, hasText: true,
    defaults: () => ({ text: "Título", attrs: {}, style: { border: "1px solid #dddddd", padding: "8px", "background-color": "#f4f6f8", "text-align": "left" } }) },
};

export const isLeafTag = (tag) => !!TAGS[tag]?.leaf;
export const tagHtml = (tag) => TAGS[tag]?.html || "div";
export const tagIcon = (tag) => TAGS[tag]?.icon || "▭";
/** non-leaf kinds that also carry their own text (li, td, th) */
export const hasOwnText = (tag) => !!TAGS[tag]?.hasText;

export const VOID_HTML_TAGS = ["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"];
export const BOOL_ATTRS = ["controls", "disabled", "checked", "readonly", "required", "autoplay", "loop", "muted", "selected", "multiple", "autofocus", "hidden", "novalidate", "playsinline"];
