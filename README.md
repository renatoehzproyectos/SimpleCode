# Web Page Studio

Editor visual para crear cualquier tipo de proyecto web desde el móvil o el PC: sitios de varias páginas, landings, apps interactivas, juegos con canvas, formularios, tablas, portafolios…

## Qué puedes hacer
- **Elementos (34 tipos):** secciones, header/nav/footer, texto, listas, tablas, formularios (input, select, checkbox, slider…), imágenes, video, audio, iframe, canvas. Atributos personalizados y cambio de etiqueta HTML.
- **Estilos completos:** layout, flex/grid, fondos y degradados, tipografía, filtros, animaciones… con estados **hover / active / focus** y **responsive (tablet / móvil)** por elemento.
- **Programación por bloques (58 bloques, 18 tipos de valor, 18 eventos):** eventos (click, teclado, submit, timers, funciones…), variables y listas, condiciones and/or, bucles, matemáticas, aleatorios, fetch/API, guardado local, canvas y juegos, animaciones, voz, portapapeles, y un bloque de **JavaScript libre**.
- **Varias páginas** con enlaces entre ellas, título/descripción SEO, favicon, Google Fonts, librerías externas y HTML extra en `<head>`.
- **Imágenes, video y audio** incrustados desde tu dispositivo (📎).
- **19 plantillas:** navbar, hero, tarjetas, precios, contacto, FAQ, sitio de 2 páginas, modo oscuro, To-Do, cronómetro, calculadora, juego de adivinar, pelota en canvas, API, notas guardadas…
- **Exportar:** un solo HTML, o un **ZIP** con HTML/CSS/JS separados por página, listo para Vercel/Netlify/GitHub Pages. También **Ver código**.
- **Importar** ZIP o archivos HTML/CSS/JS existentes.

## Desarrollo
```bash
npm install
npm run dev      # servidor local
npm test         # tests unitarios (32)
npm run build    # genera dist/
```

## Despliegue en Vercel
Importa el repo en Vercel. Detecta Vite solo: Build Command `npm run build`, Output Directory `dist`.

Estructura y convenciones del código: ver `CLAUDE.md`.
