# CLAUDE.md — Proyecto Benev

Web de Benev, marca de indumentaria independiente de Rafaela, Santa Fe. Producción: https://benevoficial.vercel.app/
Idioma de trabajo: español. Estado actual y tareas: ver `BENEV_DEVELOPMENT_TRACKER.md` (leerlo primero).

## Modelo comercial (no cambiar sin autorización)
Catálogo + pedido por WhatsApp. NO hay checkout, pagos online ni automatización de stock.
El mensaje de pedido se arma en `assets/js/cart.js` y el enlace de WhatsApp se define una sola vez
(`BENEV_WHATSAPP_URL`, en `components/footer.js`).

## Arquitectura (preservar)
- HTML, CSS y JavaScript vanilla, multipágina: `index`, `shop`, `product`, `cart`. Sin build ni `package.json`.
- Sin módulos: clases y variables globales. Orden de scripts en todas las páginas, que NO se debe alterar:
  navbar → footer → [card] → supabase → products → cart → animations → app.
- Supabase solo para leer el catálogo (`productos`, `variantes`, `imagenes_producto`, `size_guides`).
  El carrito vive en localStorage (`benev-cart`).
- Dependencias por CDN (supabase-js, Font Awesome, Google Fonts). `vercel.json` define un CSP restrictivo:
  cualquier librería, video o analítica externa nueva exige ajustarlo, con mi aprobación.
- No migrar a React, Next.js ni otro framework. No agregar dependencias innecesarias.

## Identidad visual
Dirección HYBRID: editorial premium + tecnología sutil. Paleta vigente: negro, blanco, beige,
marrón chocolate claro y neutros oscuros. El azul marino del código (`--color-navy`) NO es definitivo.
Fotografía real de prendas y modelos; nunca imágenes generadas presentadas como inventario real.
Animaciones suaves, justificadas y con soporte de `prefers-reduced-motion`. Mobile y desktop con el mismo cuidado.

## Reglas innegociables
- No inventar precios, stock, medidas, composición, colores ni características.
- No alterar datos ni estructura de Supabase, ni el flujo comercial, sin mi autorización.
- No eliminar funcionalidades existentes. No sacrificar mobile por desktop.
- No exponer claves ni variables de entorno. No leer, imprimir ni subir archivos `.env*` ni tokens.
- No desplegar, publicar ni hacer commit/push sin mi autorización.
- No afirmar que algo funciona si no se probó. No ocultar errores ni advertencias.
- Si algo requiere una decisión mía, detenerse y preguntar.

## Metodología
Fases: 0 línea base · 1 fundamentos y correcciones · 2 producto y compra · 3 identidad HYBRID ·
4 experiencias diferenciales · 5 rendimiento. No desarrollar fases juntas.
Cada tarea: objetivo, archivos a inspeccionar, archivos a modificar, riesgos, implementación, pruebas, resultado.
Cambios pequeños y relacionados; no reformatear ni reorganizar código que no haga falta tocar.
Al terminar cada tarea: probar, actualizar el tracker, informar y ESPERAR mi revisión. No empezar la siguiente sola.

## Calidad
Verificar tras cada tarea: páginas afectadas, mobile y desktop, carrito y variantes, stock y precios,
enlace de WhatsApp, consola, accesibilidad, rendimiento y regresiones.
Clasificar cada resultado como PASSED, FAILED, WARNING o NOT TESTED (explicando por qué).
Si algo falla, corregirlo antes de dar la tarea por terminada.

## Convenciones del repo
- Los archivos usan fin de línea CRLF: conservarlo (no convertir a LF).
- Antes de modificar, inspeccionar el archivo real y revisar `git status` para preservar mis cambios locales.
- Pruebas del pedido por WhatsApp: `node whatsapp-checkout.test.js <carpeta-del-repo>` (Node puro, DOM simulado;
  no reemplaza probar en navegador y en WhatsApp reales).
- Los archivos `.md` en la raíz se publicarían en el sitio (`.vercelignore` está vacío): no escribir datos sensibles en ellos.

## Skills de Benev
benev-core, benev-art-direction, benev-ux-commerce, benev-product-experience, benev-fit-assistant,
benev-frontend-engineer, benev-quality-control, benev-dev-workflow.
Consultar las relevantes antes de cada tarea. Si alguna no está disponible, decirlo en vez de fingir que se usó.
