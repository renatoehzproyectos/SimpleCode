# Web Page Studio

Editor visual de páginas web (jerarquía de elementos, inspector de estilos, scripts por bloques que generan JavaScript real, importador de ZIP/HTML y exportación a `index.html`).

## Desarrollo
```bash
npm install
npm run dev      # servidor local
npm test         # tests unitarios
npm run build    # genera dist/
```

## Despliegue en Vercel
Importa el repo en Vercel. Detecta Vite solo: Build Command `npm run build`, Output Directory `dist`. No necesita variables de entorno ni backend.

Estructura y convenciones del código: ver `CLAUDE.md`.
