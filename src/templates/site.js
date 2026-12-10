// Page-building templates: navbar, hero, cards, pricing, contact, FAQ, multi-page site.
import { defineTemplate, make, stack, blk, strOp, propOp, css } from "./kit.js";
import { addPage } from "../core/pages.js";
import { state, currentPage } from "../core/state.js";

const BTN = { padding: "12px 26px", "background-color": "#3a8fd9", color: "#fff", border: "none", "border-radius": "8px", cursor: "pointer", "font-size": "16px" };
const NAV_LINK = { color: "#222", "text-decoration": "none", "font-weight": "600" };

const navbar = (brand, links) => ({
  tag: "header", name: "Navbar", style: { display: "flex", "justify-content": "space-between", "align-items": "center", padding: "14px 24px", "background-color": "#ffffff", "box-shadow": "0 1px 8px rgba(0,0,0,.08)" },
  children: [
    { tag: "heading", text: brand, name: "Logo", style: { margin: "0", "font-size": "22px", color: "#3a8fd9" } },
    { tag: "nav", name: "Menú", style: { display: "flex", gap: "22px" }, children: links.map(([text, href]) => ({ tag: "link", text, attrs: { href }, style: NAV_LINK })) },
  ],
});

export const navbarTpl = defineTemplate("Barra de navegación", "Logo + enlaces. Edita cada enlace en Attributes → Href (puedes elegir tus páginas).", (root) =>
  make(root, navbar("MiMarca", [["Inicio", "index.html"], ["Servicios", "#servicios"], ["Contacto", "#contacto"]])));

export const heroTpl = defineTemplate("Hero con llamada a la acción", "Sección de portada con título grande, texto y botón.", (root) =>
  make(root, {
    tag: "section", name: "Hero", style: { padding: "90px 24px", "text-align": "center", background: "linear-gradient(135deg,#3a8fd9,#7b61ff)", color: "#fff", "border-radius": "16px" },
    variants: { mobile: { padding: "50px 16px" } },
    children: [
      { tag: "heading", text: "Crea algo increíble", style: { "font-size": "46px", margin: "0 0 12px", color: "#fff" }, variants: { mobile: { "font-size": "30px" } } },
      { tag: "text", text: "Una frase corta que explique por qué tu proyecto importa.", style: { "font-size": "18px", margin: "0 0 28px", color: "#eef" } },
      { tag: "button", text: "Empezar ahora", style: { ...BTN, "background-color": "#fff", color: "#3a8fd9", "font-weight": "700" }, variants: { hover: { transform: "scale(1.05)" } } },
    ],
  }));

export const cardsTpl = defineTemplate("Tarjetas (3 columnas)", "Tres tarjetas con imagen, título y texto; se apilan en móvil.", (root) =>
  make(root, {
    tag: "section", name: "Tarjetas", style: { display: "grid", "grid-template-columns": "repeat(3,1fr)", gap: "20px", padding: "24px 0" },
    variants: { tablet: { "grid-template-columns": "1fr 1fr" }, mobile: { "grid-template-columns": "1fr" } },
    children: [1, 2, 3].map((n) => ({
      tag: "container", name: "Tarjeta " + n,
      style: { border: "none", padding: "0", "border-radius": "14px", overflow: "hidden", "box-shadow": "0 4px 18px rgba(0,0,0,.1)", "background-color": "#fff" },
      variants: { hover: { transform: "translateY(-4px)" } },
      children: [
        { tag: "image", attrs: { src: `https://placehold.co/400x220?text=Foto+${n}`, alt: "Foto " + n }, style: { width: "100%", height: "auto", display: "block" } },
        { tag: "container", style: { border: "none", padding: "16px" }, children: [
          { tag: "heading", text: "Título " + n, style: { margin: "0 0 8px", "font-size": "20px" } },
          { tag: "text", text: "Descripción breve de esta tarjeta.", style: { margin: "0", color: "#555" } },
        ] },
      ],
    })),
  }));

export const pricingTpl = defineTemplate("Planes y precios", "Tres planes con precio, lista de ventajas y botón.", (root) =>
  make(root, {
    tag: "section", name: "Precios", style: { display: "flex", gap: "20px", "flex-wrap": "wrap", "justify-content": "center", padding: "24px 0" },
    children: [["Básico", "$0", false], ["Pro", "$12", true], ["Equipo", "$39", false]].map(([name, price, hot]) => ({
      tag: "container", name: "Plan " + name,
      style: { border: hot ? "2px solid #3a8fd9" : "1px solid #ddd", padding: "24px", "border-radius": "14px", width: "230px", "text-align": "center", "background-color": "#fff", "box-shadow": hot ? "0 8px 28px rgba(58,143,217,.25)" : "none" },
      children: [
        { tag: "heading", text: name, style: { margin: "0", "font-size": "20px" } },
        { tag: "heading", text: price + "/mes", style: { margin: "10px 0", "font-size": "34px", color: "#3a8fd9" } },
        { tag: "list", style: { "list-style": "none", padding: "0", color: "#555", "line-height": "1.9" }, children: ["Proyectos ilimitados", "Soporte por email", "Exportar HTML"].map((t) => ({ tag: "listitem", text: "✓ " + t })) },
        { tag: "button", text: "Elegir", style: { ...BTN, width: "100%", "background-color": hot ? "#3a8fd9" : "#6b7785" } },
      ],
    })),
  }));

export const contactTpl = defineTemplate("Formulario de contacto", "Nombre, email y mensaje. Al enviar muestra una alerta (conecta tu servicio con Action en el form o con Fetch).", (root) => {
  const ids = {};
  const field = (label, spec) => ({ tag: "container", style: { border: "none", padding: "0", display: "flex", "flex-direction": "column", gap: "4px" }, children: [{ tag: "label", text: label }, spec] });
  const input = { padding: "10px", border: "1px solid #ccc", "border-radius": "8px", "font-size": "15px" };
  const form = make(root, {
    tag: "form", key: "form", name: "FormContacto", style: { display: "flex", "flex-direction": "column", gap: "14px", "max-width": "420px", padding: "20px", border: "1px solid #e3e3e3", "border-radius": "14px" },
    children: [
      { tag: "heading", text: "Escríbenos", style: { margin: "0" } },
      field("Nombre", { tag: "input", key: "name", attrs: { type: "text", name: "nombre", required: "true" }, style: input }),
      field("Email", { tag: "input", key: "mail", attrs: { type: "email", name: "email", required: "true" }, style: input }),
      field("Mensaje", { tag: "textarea", key: "msg", attrs: { name: "mensaje", rows: "4" }, style: { ...input, width: "100%" } }),
      { tag: "button", text: "Enviar mensaje", attrs: { type: "submit" }, style: BTN },
    ],
  }, ids);
  stack("submit", form, [blk("alert", { value: { kind: "join", a: strOp("¡Gracias, "), b: { kind: "join", a: propOp(ids.name, "value"), b: strOp("! Te responderemos pronto.") } } })]);
  return form;
});

export const faqTpl = defineTemplate("Preguntas frecuentes (acordeón)", "Pulsa una pregunta para mostrar/ocultar su respuesta.", (root) => {
  const ids = {};
  const q = (n, question, answer) => ({
    tag: "container", name: "FAQ " + n, style: { border: "none", "border-bottom": "1px solid #e3e3e3", padding: "8px 0" },
    children: [
      { tag: "button", key: "q" + n, text: "▸ " + question, style: { width: "100%", "text-align": "left", background: "none", border: "none", "font-size": "17px", "font-weight": "600", padding: "10px 0", cursor: "pointer" } },
      { tag: "text", key: "a" + n, text: answer, style: { display: "none", color: "#555", margin: "0 0 10px" } },
    ],
  });
  const faq = make(root, { tag: "section", name: "FAQ", style: { "max-width": "620px" }, children: [
    q(1, "¿Es gratis?", "Sí, puedes empezar sin pagar nada."), q(2, "¿Puedo exportar mi sitio?", "Claro: descarga el HTML o un ZIP completo."), q(3, "¿Funciona en el móvil?", "Todo es responsive y editable desde el celular."),
  ] }, ids);
  [1, 2, 3].forEach((n) => stack("click", ids["q" + n], [blk("toggleVisible", { target: ids["a" + n] })]));
  return faq;
});

export const multipageTpl = defineTemplate("Sitio de 2 páginas (Inicio + Contacto)", "Crea una página Contacto y pone una barra de navegación con enlaces entre ambas.", (root) => {
  const nav = (links) => navbar("MiMarca", links);
  const links = [["Inicio", "index.html"], ["Contacto", "contacto.html"]];
  const first = currentPage();
  const homeNav = make(root, nav(links));
  make(root, { tag: "section", name: "Bienvenida", style: { padding: "60px 24px", "text-align": "center" }, children: [
    { tag: "heading", text: "Bienvenido", style: { "font-size": "40px" } }, { tag: "text", text: "Este es el inicio de tu sitio." },
  ] });
  const page = addPage("Contacto");
  const pageRoot = page.rootId;
  make(pageRoot, nav(links));
  make(pageRoot, { tag: "section", name: "Contacto", style: { padding: "40px 24px" }, children: [
    { tag: "heading", text: "Contacto" }, { tag: "text", text: "Escríbenos a hola@ejemplo.com" },
  ] });
  state.pageId = first.id; // stay on the page the user is editing
  return homeNav;
});

export const darkModeTpl = defineTemplate("Modo oscuro (botón)", "Un botón que alterna el tema oscuro de toda la página.", (root) => {
  css("body.dark { background-color: #14161a !important; color: #e8e8e8 !important; }\nbody.dark h1, body.dark h2, body.dark p { color: #e8e8e8 !important; }");
  const btn = make(root, { tag: "button", name: "BotonTema", text: "🌓 Cambiar tema", style: { ...BTN, "background-color": "#333" } });
  stack("click", btn, [blk("toggleClass", { target: root, className: "dark" })]);
  return btn;
});
