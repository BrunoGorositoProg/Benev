# BENEV — Development Tracker

Archivo excluido del deploy por `.vercelignore` (`*.md`). No escribir credenciales ni datos sensibles.

## Estado actual
- **Fase actual:** 1 — Fundamentos, estabilidad y correcciones.
- **Última tarea:** F1-T1 Pedido por WhatsApp — **aprobada y publicada** (2026-12-08, push autorizado, commit `edba847`).
  Verificado en producción: pedido correcto en desktop y mobile (375 px), footer con el mismo número, consola sin errores.
  `resumen.md`, `CLAUDE.md`, el tracker, el test, `.env.local` y `.vercelignore` responden 404 en el sitio.
- F1-T3 Arreglos visibles (B17, B4, B5) — **aprobada y publicada** (commit `f14d0c4`), verificada en producción.
- F1-T4 Datos del pedido al día (B2 + B1b) — **aprobada y publicada** (commit `4af2ca3`). Verificada en producción:
  carrito viejo se corrige (precio, cantidad, color), talle agotado bloquea el pedido, mensaje con Color, consola limpia.
- F1-T5 SEO básico + B9–B10 — **aprobada y publicada** (commit `75af650`). Verificada en producción: robots.txt,
  sitemap.xml e imagen OG responden 200; metas OG presentes en el HTML crudo; `noindex` en carrito; ficha con título y
  descripción reales; consola limpia. Pendiente del usuario: probar la vista previa compartiendo el link y dar de alta
  Google Search Console con el sitemap.
- F1-T6 B11 (escapar datos) + B16 (ficha liviana) — **aprobada y publicada** (commit `e7e3fb9`). Verificada en
  producción: 3 consultas en paralelo + relacionados, ficha, guía de talles, Home OK, consola limpia.
- **Hallazgo para F1-T8:** en la ficha, los botones de talle se anuncian con su `title` ("Stock: 2" / "Sin stock")
  en el árbol de accesibilidad; el talle (XL, L…) debe quedar como nombre accesible. Además "Relaxed Fit" aparece 3
  veces en la ficha (etiqueta, fila y lista): revisar en Fase 2 (ficha premium).
- **Orden acordado con el usuario (2026-12-08):** terminar TODAS las fases (1→5) y recién después las propuestas extra
  (ver "Propuestas extra" al final).
- F1-T7 B3 (catálogo sin respaldo si Supabase falla) — **aprobada y publicada** (commit `69d5136`). Verificada en
  producción: Tienda con red caída muestra el aviso y Reintentar recupera los 2 productos; Home y ficha normales; consola
  solo con los errores provocados en la prueba.
- F1-T8 B6–B8 accesibilidad — **aprobada y publicada** (commit `c16537c`). Verificada en producción: carrito `inert`
  cerrado, foco a "Cerrar" y de vuelta con Escape, talles con nombre accesible, aviso sin talle, WhatsApp OK.
- **Fase 1 cerrada salvo F1-T2 (legal)**, que queda abierta esperando datos del usuario. El usuario pidió pasar a Fase 2.
- **Fase actual: 2.** F2-T1 Galería de la ficha — **aprobada y publicada** (commit `16a0945`). Verificada en
  producción: 8 miniaturas, flechas, contador, visor con contador sincronizado y cierre con Escape.
- F2-T2 Ficha sin repeticiones + datos estructurados (Schema.org) — **aprobada y publicada** (commit `09eaab7`).
  Verificada en producción: "Relaxed Fit" 1 vez, detalles con color, guía de talles, JSON-LD (45000 ARS, InStock, 8 fotos).
- F2-T3 link en el pedido: **descartada** (el mensaje ya identifica la prenda; alargaría el texto sin aportar).
- F2-T4 Recomendador "Encontrá tu talle Benev" — **aprobada y publicada** (commit `2cd1c84`). Verificada en producción
  (Melange: 183/70 normal → M sin stock + WhatsApp; 160/55 → sin referencia; consola limpia).
- **Fase actual: 3.** F3-T1 Paleta y tipografía — **aprobada y publicada** (commit `8f7c712`). Verificada en
  producción: botón negro, etiqueta chocolate, hero en Instrument Serif, 2 destacados.
- F2-T5 Recomendador v2 por holgura — **aprobada y publicada** (commit `b087309`).
- F3-T2 Home editorial — **aprobada y publicada** (commit `55cee62`), verificada en producción (espacio 80 px, manifiesto negro, banda beige 01–04).
- F3-T3 Plantilla de Drop y F3-T4 paleta/texto — **publicadas** (commit 00d5740). Inactiva hasta tener datos reales de un drop.
- **Próximo paso:** revisión de F3-T3. Para activar un drop faltan datos reales: número, nombre, frase, manifiesto, color, fecha y productos. Propuesta pendiente de aprobación: recomendador v2 por holgura (ver abajo). Falta del usuario: qué modelo aparece en qué foto y con qué talle. Pendiente del
  usuario: pasar la ficha por el Rich Results Test de Google.

## Fases
0 Línea base · 1 Fundamentos y correcciones · 2 Producto y compra · 3 Identidad HYBRID ·
4 Experiencias diferenciales · 5 Rendimiento. Una tarea por vez, con aprobación entre tareas.

## Tareas

### F1-T1 — Pedido por WhatsApp (hallazgo B1) — APROBADA
Fecha: 2026-12-08. Commit local autorizado (sin `resumen.md`). Sin push ni deploy.

**Objetivo:** que el mensaje de pedido llegue completo y correcto, sin enviar pedidos vacíos o con datos inválidos,
y con el enlace de WhatsApp definido en un solo lugar.

**Archivos modificados**
- `assets/js/cart.js`
  - `checkout()`: el mensaje se arma con saltos de línea reales y se codifica una sola vez con `encodeURIComponent`.
    Mismo formato de mensaje que antes.
  - `checkout()`: bloquea y avisa si algún ítem tiene nombre vacío, sin talle, cantidad no entera o < 1,
    o precio no numérico o ≤ 0 (decisión: precio ≤ 0 bloquea).
  - Nuevo `isValidOrderItem(item)`.
  - `load()`: si `benev-cart` está corrupto o no es una lista, arranca con la bolsa vacía en vez de romper.
  - `render()` / `itemTemplate()`: un precio inválido muestra "Precio no disponible" y el total "—"
    (antes lanzaba error y dejaba sin carrito a todas las páginas).
- `components/footer.js`: nueva constante global `BENEV_WHATSAPP_URL` (único lugar del número), usada en el footer y en el carrito.

**Archivos nuevos**
- `whatsapp-checkout.test.js`: pruebas en Node puro con DOM simulado. Uso: `node whatsapp-checkout.test.js <carpeta-del-repo>`.
- `.vercelignore`: excluye `*.md`, `.env*` y el script de pruebas del deploy.
- `BENEV_DEVELOPMENT_TRACKER.md` (este archivo).

**Pruebas**
| Prueba | Resultado |
|---|---|
| Node, código modificado | PASSED — 81 PASS / 0 FAIL |
| Node, código original (HEAD) | 55 PASS / 26 FAIL (reproduce los errores: nombre con `&` corta el mensaje, carrito corrupto rompe, precios/cantidades inválidos se envían) |
| Navegador desktop (local): agregar talle XL desde la ficha, drawer, botón de pedido | PASSED — URL `wa.me/<número>?text=…`, un solo parámetro, mensaje exacto |
| Navegador mobile 375 px: drawer y pedido con cantidad 2 | PASSED — total $90.000 correcto |
| Navegador: precio corrupto en localStorage | PASSED — muestra "Precio no disponible", total "—", no abre WhatsApp, avisa |
| Enlace del footer | PASSED — mismo número, desde la constante |
| Consola (shop y product) | PASSED — sin errores |
| CRLF conservado en archivos tocados | PASSED |
| Apertura real en WhatsApp (app/web) | NOT TESTED — `window.open` se interceptó para no salir del entorno de prueba |
| CSP de `vercel.json` | NOT TESTED — el servidor local no aplica los headers de Vercel (no se agregaron recursos externos) |
| Largo máximo del enlace | WARNING — 20 productos ≈ 2.970 caracteres; límite real de WhatsApp no verificado |
| Accesibilidad / rendimiento | NOT TESTED — sin cambios de UI relevantes; se auditan en tareas propias (B6–B8, B12) |

**Riesgos / advertencias**
- `BENEV_WHATSAPP_URL` depende de que `footer.js` se cargue antes que `cart.js` (orden verificado en las 4 páginas).
  Si faltara, el pedido avisa en lugar de abrir un enlace roto.
- Un ítem viejo con datos inválidos queda en la bolsa hasta que el cliente lo elimine (el aviso lo indica).

### F1-T3 — Arreglos visibles (B17, B4, B5) — APROBADA Y PUBLICADA
Fecha: 2026-12-08. Commit `f14d0c4`. En producción: tarjetas con fit real y visibles, sin `max-height:65vw`, consola limpia.

**Archivos modificados**
- `components/card.js` (B17): el fit solo se muestra si viene de la base; se quitó el "Oversized Fit" inventado.
- `assets/css/product.css` (B4): se quitó `max-height:65vw` de `.gallery-main` en ≤900 px; la foto ya no se recorta a la mitad.
- `assets/js/animations.js` + `assets/css/animation.css` (B5): `fadeElements()` marca `<html class="anim-ready">`,
  observa solo `.fade-up:not(.show)` y deja de observar al mostrar. El estado oculto (opacity 0 + 40 px) solo aplica
  con `.anim-ready`: si el JS falla, todo se ve. `prefers-reduced-motion` cubre ambos selectores.
- `assets/js/products.js` (B5): Home destacados y relacionados llaman a `Animation.fadeElements()` tras renderizar
  (la tienda ya lo hacía).

**Pruebas (servidor local)**
| Prueba | Resultado |
|---|---|
| Home: tarjetas destacadas terminan en opacity 1 y sin desplazamiento | PASSED |
| Ficha mobile 375 px: galería 338×422 (4:5), buzo completo visible, sin scroll horizontal | PASSED |
| Relacionados: aparecen con fade al hacer scroll | PASSED |
| Tienda + filtro: tarjetas visibles tras re-render | PASSED |
| Tarjeta sin `fit` no muestra fit; con `fit` muestra el real; no queda "Oversized" en la página | PASSED |
| Consola (home, ficha, tienda) | PASSED — sin errores |
| Test de pedido WhatsApp (regresión) | PASSED — 81/0 |
| `prefers-reduced-motion` real | NOT TESTED — no se pudo emular; regla verificada en el CSS |
| Producción | NOT TESTED — no publicado |

**Advertencia:** las fotos de producto son casi cuadradas (≈2906×2931) y el marco es 4:5, así que se recortan los
costados ~20% (igual que en desktop). Se resuelve con la galería de Fase 2 o con fotos verticales.

### F1-T4 — Datos del pedido al día (B2 precio/stock congelados + B1b color) — APROBADA Y PUBLICADA
Fecha: 2026-12-08. Commit y push autorizados.

**Archivos modificados**
- `assets/js/supabase.js`: nuevo `DB.getCartSnapshot(productoIds, varianteIds)` — 2 consultas de solo lectura en
  paralelo (productos activos + variantes), solo de lo que está en la bolsa.
- `assets/js/cart.js`:
  - `add()` guarda `color` del producto.
  - Nuevo `sync()`: al cargar cualquier página y al abrir el carrito, actualiza precio, nombre, imagen, color, talle y
    stock. Si la cantidad supera el stock, la ajusta. Si el producto/variante no existe, está inactivo o tiene stock 0,
    marca el ítem "Sin stock". Si Supabase falla, la bolsa queda como estaba (no bloquea la venta).
  - Avisos en el drawer: "Sin stock. Eliminalo para continuar.", "Ajustamos la cantidad al stock disponible.",
    "Precio actualizado." (se limpian al tocar la cantidad). El total excluye ítems sin stock.
  - `checkout()` bloquea si hay ítems sin stock; el mensaje suma `Color:` cuando existe.
  - El pedido sigue abriendo WhatsApp de forma sincrónica (no espera a Supabase) para que iPhone no bloquee la ventana.
- `assets/css/cart.css`: estilo `.cart-item-alert` (color `--color-danger`) e imagen atenuada del ítem sin stock.
- `whatsapp-checkout.test.js`: +35 pruebas de color y sincronización con catálogo simulado.

**Pruebas**
| Prueba | Resultado |
|---|---|
| Node: 116 PASS / 0 FAIL (incluye regresión de F1-T1) | PASSED |
| Navegador local + Supabase real: carrito viejo (precio 30.000, cantidad 5) → 45.000, cantidad 2, color Negro, avisos | PASSED |
| Variante sin stock (L Negro) → "Sin stock", total la excluye, pedido bloqueado; al eliminarla el pedido sale con Color | PASSED |
| Mobile 375 px: agregar XS Melange guarda color; aviso legible; sin scroll horizontal | PASSED |
| Consola sin errores | PASSED |
| Producción | NOT TESTED — no publicado |
| WhatsApp real / iPhone real | NOT TESTED |

**Riesgo:** si el stock cambia entre abrir el carrito y tocar "Realizar pedido", el mensaje puede salir con el dato
de la apertura (diferencia de segundos). El pedido se confirma igual por WhatsApp.

### F1-T5 — SEO básico, vista previa al compartir y B9–B10 — APROBADA Y PUBLICADA
Fecha: 2026-12-08. Commit y push autorizados.

**Archivos**
- `index.html`, `shop.html`, `product.html`: `description`, Open Graph (título, descripción, imagen 1200×630, locale
  es_AR), `twitter:card`, `theme-color`; canónica en index y shop. Título de Home: "Benev | Built Different"
  (antes "B e n e v", ilegible para buscadores y lectores de pantalla).
- `cart.html`: `noindex`.
- `assets/img/og/benev-og.jpg` (nuevo, 101 KB): foto real del hero (`BrunoIzq.jpeg`) recortada + logo blanco, compuesta
  con System.Drawing (sin IA). Script en el scratchpad de la sesión (`make-og.ps1`).
- `robots.txt` y `sitemap.xml` (nuevos): sitemap con Home, Shop y los 2 productos. **Actualizarlo al sumar productos.**
- `assets/js/products.js`: `actualizarMetadatosProducto()` → título "<nombre> | Benev", descripción con datos reales
  (fit, gramaje, composición, color), og:title/description y canónica `product.html?id=N`. "Producto no encontrado"
  también cambia el título. Filtros de la tienda en la URL (`?cat=hoodie`), con `replaceState`.
- `assets/js/animations.js` (B9): no fuerza scroll arriba si hay ancla (#featured) o se vuelve con "atrás".
- `assets/js/supabase.js` (B9): `getProducto` filtra `activo = true` y usa `maybeSingle()` (sin error si no existe).

**Pruebas (local)**
| Prueba | Resultado |
|---|---|
| Ficha: título y descripción reales ("Buzo Negro con capucha de Benev. Relaxed Fit, 300 GSM, frisa. Color Negro…") | PASSED |
| Ficha inexistente (?id=999): "Producto no encontrado", sin errores en consola | PASSED |
| `shop.html?cat=hoodie` abre filtrado; clic en filtros actualiza la URL; "Todos" la limpia | PASSED |
| `index.html#featured` llega a la sección (antes se forzaba arriba) | PASSED |
| Volver con "atrás": detecta back_forward y no fuerza arriba | PASSED (lógica) |
| Restauración de la posición en la tienda al volver | WARNING — con 2 productos la página no tiene scroll; no verificable |
| Test pedido WhatsApp (regresión) 116/0, CRLF en todos los archivos | PASSED |
| Vista previa real en WhatsApp/Instagram | NOT TESTED — requiere publicar; probar compartiendo el link |

**Límite conocido:** WhatsApp/Instagram no ejecutan JS: al compartir una ficha se ve la vista previa general de Benev,
no la del producto. Vista previa por producto requiere una función de Vercel (decisión futura, sin costo en plan Hobby).

### F1-T6 — Datos escapados (B11) y ficha liviana (B16) — APROBADA Y PUBLICADA
Fecha: 2026-12-08. Commit y push autorizados.

**Archivos**
- `components/footer.js`: nueva función global `escapeHTML()` junto a `BENEV_WHATSAPP_URL` (footer.js carga antes que
  card/products/cart en las 4 páginas; no se cambió el orden de scripts).
- `components/card.js`, `assets/js/cart.js`, `assets/js/products.js`: todo dato de la base o del carrito que entra por
  innerHTML (nombre, categoría, fit, descripción, gramaje, composición, color, talle, imágenes, guía de talles) pasa
  por `escapeHTML`. El mensaje de WhatsApp no se escapa (va codificado con encodeURIComponent).
- `assets/js/products.js` (B16): la ficha pide producto, variantes e imágenes en paralelo; `cargarProductos()` no corre
  en la ficha; relacionados con `DB.getRelacionados()` (misma categoría, máx. 4). Si no hay imágenes, no rompe.
- `assets/js/supabase.js`: nuevo `getRelacionados(categoria, idActual, limite)`.
- `whatsapp-checkout.test.js`: +5 pruebas de escape → 121/0.

**Pruebas (local)**
| Prueba | Resultado |
|---|---|
| Node 121/0 (escape en drawer, mensaje WhatsApp intacto) | PASSED |
| Ficha: 3 consultas en paralelo (inician a 103 ms, ~420 ms total) + relacionados limit 4; sin descargar el catálogo | PASSED |
| Ficha: título, 5 talles, 8 miniaturas, guía de talles con 5 filas, relacionados | PASSED |
| Carrito con nombre `<img onerror>` en navegador: se muestra como texto, no ejecuta | PASSED |
| Home (1 consulta, 2 destacados) y Tienda (2 productos) | PASSED |
| Consola sin errores; CRLF en todos los archivos | PASSED |
| Producción | PASSED — verificada tras publicar |

### F1-T7 — Catálogo sin respaldo si Supabase falla (B3) — APROBADA Y PUBLICADA
Antes: si fallaba la consulta, la Tienda decía "No hay productos disponibles", la Home quedaba vacía sin aviso y la ficha
decía "Producto no encontrado". Ahora se distingue "falló la conexión" de "no hay datos".
- `assets/js/supabase.js`: `getProductos` y `getVariantes` devuelven `null` si falla la consulta (antes `[]`);
  `getProducto` lanza el error (null sigue siendo "no existe").
- `assets/js/products.js`: nueva `renderErrorCatalogo(contenedor, reintentar)`: mensaje "No pudimos cargar los
  productos", botón Reintentar y enlace a WhatsApp (`BENEV_WHATSAPP_URL`, texto de consulta). Se usa en Home, Tienda
  y ficha (también si falla la lectura de talles o si no cargó la librería de Supabase).
- `assets/css/global.css`: estilos `.catalog-error` (reusa `.btn-primary` y `.btn-outline`).
No cambia el flujo de pedido ni Supabase.

| Prueba | Resultado |
|---|---|
| `node whatsapp-checkout.test.js .` | PASSED — 121/0 |
| Tienda con red caída: mensaje con `role="alert"`, link a WhatsApp correcto; Reintentar con red → 2 productos | PASSED |
| Home con librería Supabase ausente (ReferenceError simulado): mensaje y botones | PASSED |
| Ficha con red caída en mobile 375 px: mensaje legible, sin scroll horizontal | PASSED |
| Ficha y carga normal: 5 talles, relacionados, título real, sin errores nuevos en consola | PASSED |
| Falla en la primera carga real (bloqueo de red antes de cargar la página) | NOT TESTED — se simuló llamando de nuevo a la carga con `fetch` caído |
| Producción: aviso, link de WhatsApp, Reintentar → 2 productos; ficha 5 talles; Home 2 destacados | PASSED |

### F1-T8 — Accesibilidad de carrito, menú, ficha y tarjetas (B6–B8) — APROBADA (2026-12-19)
- `assets/js/cart.js`: carrito como `role="dialog"` con `aria-modal` y título; cerrado queda `inert` (fuera del Tab y del
  lector); al abrir, el foco va a "Cerrar" y Tab no sale del carrito; Escape solo actúa si está abierto y el foco vuelve a
  donde estaba; total con `aria-live`; botones +/−/Eliminar dicen producto y talle; tras +/− el foco queda en el mismo
  botón; el botón del carrito anuncia la cantidad ("Abrir carrito, 1 producto").
- `components/navbar.js`: etiquetas en español, `aria-expanded`/`aria-controls` en carrito y menú mobile.
- `assets/js/products.js`: talles con nombre accesible = talle ("M, sin stock"), `aria-pressed`, grupo "Talle"; el
  `title` con stock se conserva como tooltip. Sin talle elegido: aviso en texto "Elegí un talle para continuar." y foco
  al primer talle (antes solo un borde rojo). Miniaturas como `<button>` ("Ver imagen N de 8", `aria-pressed`).
- `components/card.js`: la segunda foto lleva `alt=""` (el nombre no se lee dos veces).
- CSS: `:focus-visible` global (global.css); segunda foto también al enfocar con teclado (home/shop/product.css);
  `prefers-reduced-motion` ahora cubre todas las transiciones, animaciones y el scroll suave (animation.css);
  estilos `.size-error` y reset de `.gallery-thumb` (product.css).
- `whatsapp-checkout.test.js`: el DOM simulado suma `setAttribute`/`removeAttribute`/`focus`.

| Prueba | Resultado |
|---|---|
| `node whatsapp-checkout.test.js .` | PASSED — 121/0 |
| Árbol de accesibilidad de la ficha: talles "XL, L, M, sin stock, S, XS", grupo, miniaturas con nombre; carrito cerrado ausente | PASSED |
| Teclado real: Shift+Tab/Tab dan la vuelta dentro del carrito; Escape cierra y el foco vuelve a "Agregar al carrito" | PASSED |
| +/− mantiene el foco; Eliminar lleva el foco a "Cerrar"; pedido abre WhatsApp una vez con el número correcto | PASSED |
| Sin talle: aviso visible y foco en XL; al elegir talle el aviso se oculta | PASSED |
| Mobile 375 px: menú alterna `aria-expanded` y etiqueta; tarjeta enfocada muestra 2.ª foto; sin scroll horizontal | PASSED |
| Regla de movimiento reducido cargada | PASSED (CSSOM) · con la preferencia activada en el sistema: NOT TESTED (no se puede emular desde la herramienta) |
| Lector de pantalla real (NVDA / VoiceOver) | NOT TESTED — requiere al usuario |
| Producción: inert, foco, talles, aviso sin talle, pedido por WhatsApp | PASSED |

### F2-T1 — Galería de la ficha: flechas, swipe, teclado y visor con zoom — APROBADA Y PUBLICADA
- `assets/js/products.js`: nueva `iniciarGaleria(urls, nombre)` (reemplaza el armado de miniaturas). Foto principal con
  flechas, contador "1 / 8", swipe horizontal en mobile (ignora el desplazamiento vertical), flechas del teclado y
  vuelta circular; `alt` con "imagen N de 8". Clic/Enter o botón "Ampliar" abre un visor a pantalla completa con la
  foto ENTERA (sin el recorte 4:5 de la ficha), flechas, swipe, contador, zoom ×2,2 que sigue al puntero/dedo, foco
  atrapado, Escape y foco devuelto. Con una sola foto no se muestran flechas ni contador.
- `assets/css/product.css`: estilos de flechas, contador, botón ampliar y visor. Mobile: foto primero y miniaturas
  debajo (la galería pasa a bloque propio y se anula el `top:100px` de escritorio, que desplazaba la foto y fue
  detectado en la prueba). Escritorio sin cambios de layout (3 columnas).
- Sin datos nuevos ni imágenes nuevas: usa las 8 fotos reales de cada producto.

| Prueba | Resultado |
|---|---|
| `node whatsapp-checkout.test.js .` | PASSED — 121/0 |
| Escritorio: siguiente/anterior, vuelta 8→1, flecha del teclado, miniatura activa, `alt` | PASSED |
| Visor: abre con foco en Cerrar, flecha → sincroniza ficha y visor, zoom en el punto tocado, Tab no sale, Escape devuelve el foco, no abre el carrito | PASSED |
| Mobile 375 px: swipe izq./der. cambia la foto; gesto vertical no; foto arriba y miniaturas debajo sin superposición; sin scroll horizontal | PASSED (swipe con eventos táctiles simulados) |
| Swipe y zoom con el dedo en un teléfono real | NOT TESTED — requiere al usuario |
| Producción: 8 miniaturas, siguiente → 2/8, visor abre en 2/8 y cierra con Escape | PASSED |
**Advertencia (Fase 5):** las miniaturas y el visor cargan las fotos originales (~2900 px); optimizarlas en Fase 5.

### F2-T2 — Ficha sin repeticiones + datos estructurados para Google — APROBADA Y PUBLICADA
En la base, `descripcion` y `fit` valen ambos "Relaxed Fit", por eso se leía 3 veces.
- `assets/js/products.js`:
  - La descripción solo se muestra si es distinta del fit. El fit queda una vez, junto a "Guía de talles".
  - La lista de detalles ahora es Color, gramaje y composición (el fit ya no se repite ahí).
  - "Guía de talles" aparece aunque un producto no tenga fit cargado (antes dependía del fit).
  - Nueva `agregarDatosEstructurados()`: JSON-LD `Product` con nombre, imágenes reales, marca, color,
    categoría, descripción (sin duplicados) y oferta en ARS con precio real; disponibilidad InStock/OutOfStock según
    el stock de las variantes.
- Sin cambios en Supabase ni en el pedido.

| Prueba | Resultado |
|---|---|
| `node whatsapp-checkout.test.js .` | PASSED — 121/0 |
| Ficha 1 y 2: "Relaxed Fit" 1 vez; detalles "Color: Negro · 300 GSM · Frisa"; guía de talles presente | PASSED |
| JSON-LD: precio 45000 ARS, InStock, 8 imágenes con URL absoluta, marca Benev | PASSED |
| CSP de producción no bloquea un `application/ld+json` agregado por JS (prueba en el sitio real) | PASSED |
| Mobile 375 px sin scroll horizontal | PASSED |
| Prueba de resultados enriquecidos de Google (Rich Results Test) | NOT TESTED — se hace con la URL publicada; Google puede advertir que faltan envío y devoluciones (datos del usuario, F1-T2) |
| Producción: fit 1 vez, detalles con color, guía, JSON-LD 45000 ARS InStock 8 fotos | PASSED |

## Revisión Supabase y Vercel (solo lectura) — 2026-12-08
Conectores: Supabase (proyecto "Benev", el que usa `assets/js/supabase.js`) y Vercel (proyecto "benev").
No se modificó nada: solo consultas SELECT, una de ellas dentro de una transacción `read only` con rol `anon`.

**CRÍTICO — S1: cualquiera puede escribir en la base.** Las 10 tablas de `public` tienen una política
permisiva `FOR ALL TO public USING (true)` (se llama igual que la tabla). Como las políticas permisivas se suman,
anula las de "lectura publica" y "solo admin", y el rol `anon` tiene permisos de INSERT/UPDATE/DELETE.
Con la clave pública que está en el navegador, cualquiera podría cambiar precios o stock, borrar productos
o insertar datos. Hoy `usuarios_admin`, `pedidos`, `pedido_detalles` y `movimientos` están vacías
(no hay datos personales expuestos). El sitio solo hace SELECT, así que quitar esas 10 políticas no lo afecta;
el panel de Supabase usa un rol que ignora RLS.

**S1 CORREGIDO (2026-12-08, autorizado por el usuario).** Migración `drop_open_all_access_policies`:
se borraron las 10 políticas `FOR ALL TO public USING (true)`. Quedan "lectura publica" (productos activos,
variantes, size_guides, imagenes_producto, banners, configuracion) y "solo admin" (USING false) en las tablas privadas.
| Verificación | Resultado |
|---|---|
| anon lee productos (2), variantes (10), guías (3) | PASSED |
| anon UPDATE productos/variantes | PASSED — 0 filas modificables (en transacción con rollback) |
| anon INSERT size_guides | PASSED — rechazado por RLS |
| Advisor de seguridad de Supabase | PASSED — sin alertas |
| Web en vivo: tienda, ficha, stock por talle, guía de talles, consola | PASSED |
| Edición desde el panel de Supabase | NOT TESTED — no se hicieron escrituras; el panel usa un rol que ignora RLS |

Pendiente menor: `usuarios_admin` guarda `password` en texto y no se usa (vacía). Si algún día hay panel de
administración, usar Supabase Auth y eliminar esa tabla (requiere autorización).

**Datos del catálogo (verificados en producción)**
- 2 productos activos: Buzo Negro y Buzo Melange con capucha, $45.000, 300 GSM, frisa, "Relaxed Fit".
- **El color es del producto** (columna `productos.color`); las variantes solo tienen talle, stock y SKU.
- Guía de talles real (XS–XL): ancho 52/54/56/60/64 cm, largo 68/70/72/74/76 cm. **No coincide** con la tabla
  de la skill de Fit (largo 61–69, ancho 64–72, puño, manga): no usar esa tabla. No hay puño ni manga en la base.
  Falta confirmar qué mide "ancho" (¿pecho de axila a axila?).
- Hay una tercera guía de talles sin producto asociado. `imagenes_producto` está vacía (las fotos están en `imagen2..8`).
- Confirma B17: la base dice "Relaxed Fit" y `card.js` muestra "Oversized Fit" por defecto.

**Vercel**
- Producción se despliega automáticamente con cada push a `main` en GitHub: **push = deploy**.
- Último deploy de producción: commit `0025de4` (anterior a F1-T1). F1-T1 no está publicada.
- CSP de `vercel.json` activa en producción (verificado en headers). F1-T1 no agrega recursos externos: compatible.
- Protección SSO en los deploys de vista previa; el dominio `benevoficial.vercel.app` es público.

## Decisiones pendientes del usuario
1. ~~Aprobar F1-T1~~ — aprobada.
2. ~~Número de WhatsApp~~ — confirmado: el del código es el correcto.
3. Regenerar el token de Vercel — el usuario lo está haciendo.
4. `resumen.md` (volcado del código) no se commitea.
5. Para tareas siguientes: ¿colores = productos separados o variantes? ¿Datos reales de envíos, cambios y pagos?

## Plan de fases (esquema completo)
**Fase 1 — pendientes:** F1-T2 base legal (espera datos del usuario).
Hechas: B1 (F1-T1), S1 (RLS), B17/B4/B5 (F1-T3), B2/B1b (F1-T4), B9/B10 + SEO (F1-T5), B11/B16 (F1-T6), B3 (F1-T7), B6–B8 (F1-T8).
**Fase 2:** galería con swipe, zoom y miniaturas (F2-T1 ✔) · fit repetido + Schema.org (F2-T2 ✔) ·
ficha premium (medidas, altura y talle del modelo: datos del usuario) ·
Fit Assistant v1 en el navegador sin guardar datos (falta: qué mide "ancho") · pedido con link (DESCARTADO 2026-12-08: el mensaje ya trae nombre, color, talle, cantidad y precio) · aviso de
pedidos por Telegram (requiere autorización: toca flujo y privacidad).
**Fase 3:** paleta vigente (negro, blanco, beige, chocolate claro, neutros) · Instrument Serif · Home editorial · plantilla de Drop.
**Fase 4:** selector de ángulos · perchas/estante con alternativa mobile (requiere fotos con fondo recortado) ·
experiencia de "caja Benev" al armar el pedido · 360 solo si hay fotos.
Ideas de la propuesta del usuario (2026-12-08) aún sin fase asignada, a ubicar: explicación por talle basada en medidas
reales ("Encontrá tu calce Benev", F2) · comparador de contexturas con la misma prenda (requiere fotos de 2+ modelos,
F2/F4) · selector visual de color que cambia la foto (F2; hoy cada color es un producto) · entrada breve de marca sin
intro obligatoria (F3) · navegación editorial (F3) · "Conocé la prenda": tela, cuello, costuras (F4, requiere fotos de
detalle y datos reales) · Benev ID / fidelización (después de las fases: requiere cuentas y datos personales).
Descartado por ahora: probador con foto personal e IA (costo, privacidad y resultados no fieles).
**Fase 5:** imágenes optimizadas (fotos de ~2900 px), fuentes sin @import, Font Awesome reducido, rendimiento.

## Visibilidad y analítica (pedido del usuario, 2026-12-08) — pendiente, priorizar dentro de las fases
Objetivo: que la web sea más visitada y medir qué funciona. Todo gratis salvo que se indique.
- **SEO técnico (Fase 1, con B9–B10):** `<title>` y descripción por página y por producto, Open Graph/Twitter
  (vista previa linda al compartir por WhatsApp/Instagram), `robots.txt`, `sitemap.xml`, URLs canónicas, `alt` reales.
- **Datos estructurados (Fase 2):** Schema.org `Product`/`Offer` con precio y stock reales → resultados enriquecidos en Google.
- **Google Search Console:** verificar el sitio, enviar el sitemap, ver búsquedas. Lo da de alta el usuario.
- **Perfil de Empresa de Google** (Rafaela): aparecer en Maps y búsquedas locales. Lo da de alta el usuario.
- **Analítica:** Vercel Web Analytics (sin cookies, plan gratuito con límite) como primera opción; mide visitas,
  páginas y origen. Eventos propios: "agregar al carrito" y "pedido por WhatsApp" para medir conversión.
  Requiere ajustar CSP si cambia el origen del script, y mencionarlo en la política de privacidad (F1-T2).
  Google Analytics / Meta Pixel: más potentes pero usan cookies → necesitan banner de consentimiento; evaluar después.
- **Rendimiento (Fase 5):** Core Web Vitals influyen en Google; fotos de ~2900 px a optimizar.
- **Tráfico desde redes:** links con UTM en la bio de Instagram/TikTok para saber de dónde llegan; contenido
  semanal (propuesta extra); dominio propio (ej. benev.com.ar, costo anual) para marca y SEO, decisión del usuario.

## Datos que faltan del usuario
F1-T2: producción (¿a mano/taller?), envíos, cambios, medios de pago, email público, monotributo/CUIT.
Fit: qué mide "ancho" en la guía. Ficha: altura y talle del modelo por foto.

## Propuestas extra (después de las fases)
Guía de fotos "de estudio" caseras y recorte de fondo sin alterar la prenda (sin IA generativa) ·
WhatsApp Business (etiquetas, respuestas rápidas) · aviso de ventas: Telegram (gratis) o Mercado Pago (requiere CUIT
y cambio de modelo comercial) · contenido para redes en tandas semanales con fotos reales, el usuario publica
o programa en Meta Business Suite.

## Datos del usuario para el recomendador de talle (2026-12-08)
Medidas de prenda (largo/ancho por talle): en Supabase (size_guides). Referencias reales (modelos, IG de Benev):
- 183 cm, 69 kg: M normal · S más ajustado · L más holgado.
- 188 cm, 80–90 kg: M ajustado · L normal · XL holgado/oversize.
- 174 cm, 60 kg: S normal · XS ajustado · M holgado/oversize.
- Mujeres: suelen usar S/XS (<165 cm, <65 kg), SIN referencia confirmada: no recomendar, derivar a WhatsApp.
Diseño (F2-T4, aprobado e implementado): altura + peso + preferencia → referencia real más cercana → talle y medidas
de la prenda; fuera de rango → "sin referencia" + WhatsApp. Sin guardar datos. Falta: qué modelo aparece en qué foto.

### F2-T4 — Recomendador "Encontrá tu talle Benev" — APROBADA Y PUBLICADA
- `assets/js/products.js`: `REFERENCIAS_TALLE` (3 personas reales), `buscarReferenciaTalle()` (8 cm ≈ 10 kg; distancia
  > 1,25 = sin referencia → WhatsApp) e `iniciarRecomendador()`: botón "¿Qué talle soy?" bajo los talles; altura, peso
  y calce (ajustado / normal / holgado u oversize) → talle, referencia, medidas reales de size_guides y stock real.
  Con stock ofrece "Elegir talle X"; sin stock deriva a WhatsApp. No guarda datos.
- `assets/css/product.css`: estilos `.fit-finder*`.

| Prueba | Resultado |
|---|---|
| `node whatsapp-checkout.test.js .` | PASSED — 121/0 |
| 183/70 normal → M (72×56, sin stock → WhatsApp); 187/85 holgado → XL (76×64, Elegir); 174/60 ajustado → XS | PASSED |
| 160/55 → sin referencia + WhatsApp; altura vacía → aviso; "Elegir talle S" selecciona S | PASSED |
| Mobile 375 px sin scroll horizontal | PASSED · vista del panel en mobile: WARNING — no capturada, revisar a ojo |
| Producción: Melange 183/70 normal → M (sin stock, WhatsApp); 160/55 → sin referencia; sin errores | PASSED |
Limitación: las referencias son de los buzos (Relaxed Fit); prendas con otro calce necesitarán referencias propias.

### F3-T1 — Paleta vigente y títulos en serif — APROBADA Y PUBLICADA
- `assets/css/variables.css`: negro `#0e0e0e` (antes azul `#050e35`), chocolate claro `#5c4636` (etiquetas y hover),
  beige arena `#f1ece5` (fondos), bordes `#e4ddd4`, texto secundario `#6e655d`. Nombres "navy" conservados.
- `assets/css/global.css`: hover de botón en chocolate; títulos (hero, secciones, ficha, tienda, relacionados) en
  Instrument Serif 400 (ya se descargaba). `assets/css/cart.css`: hover de "Realizar pedido" en chocolate.
| Prueba | Resultado |
|---|---|
| Contraste AA: blanco/chocolate 8,81 · gris cálido/blanco 5,70 · gris cálido/beige 4,85 · negro/beige 16,85 | PASSED |
| Mobile 375 px Home y ficha: serif en títulos, botón negro, sin scroll horizontal | PASSED |
| Vista previa aprobada por el usuario sobre el sitio real | PASSED |
| Producción: botón #0e0e0e, etiqueta #5c4636, hero en serif (tras recargar; la 1.ª carga usó caché del navegador) | PASSED |

## Recomendador v2 por holgura (investigado 2026-12-08; implementado en F2-T5)
No hay un estándar universal; las marcas comparan el ancho en plano (axila a axila) con el cuerpo. Calibrado con las
3 referencias reales, el contorno de la prenda (ancho × 2) supera al pecho estimado en ~18–20 cm en calce normal.
Pecho estimado ≈ 93 + 0,56 × (peso − 69) cm. Holgura = ancho × 2 − pecho: < 14 ajustado · 14–22 normal · > 22 holgado.
Largo de referencia ≈ 0,39 × altura (183 → 72 M, 188 → 74 L, 174 → 70 S).
Ejemplo 188 cm / 95 kg: pecho ≈ 107,6 → XL (128) holgura 20 = normal · L (120) holgura 12 = ajustado.

### F2-T5 — Recomendador v2 por holgura — APROBADA Y PUBLICADA
- `assets/js/products.js`: `calcularTallePorHolgura()` con holgura objetivo ajustado 13,5 · normal 19,5 · holgado 26 cm
  (calibrada: devuelve exactamente lo que usan las 3 referencias). Rango 150–205 cm y 45–130 kg; si ningún talle queda a
  menos de 6 cm del objetivo → WhatsApp. Avisa si puede quedar corto de largo (largo < 0,39 × altura − 3). Sin medidas
  en Supabase vuelve a las referencias (v1). Texto explica pecho estimado, contorno y holgura.
- `assets/css/product.css`: `.fit-finder-ref`.
| Prueba | Resultado |
|---|---|
| Las 9 combinaciones de las 3 referencias + 188/95 y 190/100 → XL (Node, función real) | PASSED — 11/11 |
| Límites: 175/120 → WhatsApp; 140/50 → WhatsApp; 160/55 normal → XS | PASSED |
| Página local: 188/95 normal → XL con explicación y "Elegir talle XL"; 175/120 → WhatsApp | PASSED |
| `node whatsapp-checkout.test.js .` | PASSED — 121/0 |
| Producción | NOT TESTED — no publicado |
Advertencia: 160/55 recibe XS por la regla; las referencias reales son de hombres de 174–188 cm (se aclara en pantalla).

### F3-T2 — Home editorial — APROBADA Y PUBLICADA
Solo CSS sobre la estructura actual: banda beige en "quality" con numeración 01–04 en chocolate y títulos en serif;
manifiesto "Built Different." en bloque negro con serif grande y botón blanco (hover chocolate); título de
"Últimos lanzamientos" más grande. Lookbook sin cambios.
- `assets/css/home.css`: quality en banda beige con numeración 01–04 (chocolate) y títulos serif; manifiesto en bloque
  negro con serif grande y botón blanco; título de destacados más grande. Espacio carrusel → manifiesto: 360 px → 80 px
  (lookbook con padding inferior 80 px, manifiesto 160 px).
| Prueba | Resultado |
|---|---|
| Distancia carrusel–manifiesto medida: 80 px (antes 360) | PASSED |
| Mobile 375 px: quality 01–04 en una columna, manifiesto negro legible, sin scroll horizontal | PASSED |

## Propuesta paleta y letras 2027 (pendiente de decisión del usuario)
- Pantone 2027: Aqua Splash (azul verdoso). Pasarela SS27: rojos/naranjas saturados con tonos botánicos suaves.
- Recomendación: mantener la base negro/blanco/beige/chocolate (atemporal, coherente con "Menos tendencias") y usar
  el color de tendencia solo como acento de un Drop (plantilla de Drop, F3), no en toda la web.
- Letras: serif editorial + sans es el estándar premium actual; no se encontraron datos fiables de tipografía 2027.

### F3-T3 — Plantilla de Drop con color de acento por lanzamiento — PUBLICADA (commit 00d5740)
- Nuevos: `drop.html` (mismo orden de scripts; `drop.js` va al final), `assets/js/drop.js` (config `BENEV_DROP`),
  `assets/css/drop.css`. Sin cambios en Supabase ni en el pedido; no está enlazada en el menú ni en el sitemap.
- Inactiva (`activo:false`): muestra "Próximo drop" + enlace a la colección y `noindex`.
- Activa: número, nombre, frase, manifiesto (si hay), cuenta regresiva SOLO con fecha real, productos reales por id,
  foto de campaña (o la del primer producto). Texto blanco o negro según el contraste del acento. Si falla Supabase,
  usa el aviso con Reintentar/WhatsApp (F1-T7).
| Prueba | Resultado |
|---|---|
| Inactiva: "Próximo drop", botón a shop.html, noindex | PASSED |
| Activa (datos de ejemplo NO guardados): Aqua #7fd1c7 → texto negro; chocolate → texto blanco; 2 productos reales; cuenta regresiva 02 días 23 h; sin fecha → sin contador; sin manifiesto → bloque oculto | PASSED |
| Mobile 375 px: sin scroll horizontal; barra sobre blanco (logo legible; se corrigió que quedaba sobre el acento) | PASSED |
| `node whatsapp-checkout.test.js .` | PASSED — 121/0 |
| Producción | NOT TESTED — no publicado |

### F3-T4 — Ajustes 2026-12-09: texto del recomendador y paleta — PUBLICADA (commit 00d5740)
- `products.js`: el recomendador ya no menciona el peso ni el cuerpo ("Con tu peso estimamos..." eliminado).
  Ahora habla de la prenda: "Para el calce X que buscás, el talle Y es el que mejor cae: mide N cm de contorno."
  Aviso de largo: "Si preferís más largo, mirá también el talle siguiente." Fuera de rango: "preferimos asesorarte en
  persona" y el WhatsApp ya no incluye altura ni peso. La lógica de cálculo no cambió.
- `variables.css`: beige #f1ece5 (se veía rosado) → beige piedra #ebe8e1; bordes #dcd8d0; gris #64625d;
  acento chocolate → azul noche #14213d (etiquetas, numeración, hover). Drop: acento por defecto azul noche.
- Contraste AA: blanco/azul 15.97 · gris/blanco 6.09 · gris/piedra 4.98 · azul/piedra 13.05.
| Prueba | Resultado |
|---|---|
| Home local desktop: banda piedra neutra, numeración y etiquetas en azul noche | PASSED |
| `node whatsapp-checkout.test.js .` | PASSED — 121/0 |
| Recomendador en navegador con el texto nuevo | NOT TESTED — solo revisión de código |

## Plan propuesto (Fase 4) — preventa y acceso anticipado (pendiente de decisiones del usuario)
- Próximo: PREVENTA Summer Season (4 remeras). Página reutilizando la plantilla Drop: fecha de inicio/fin, cuenta
  regresiva, productos con etiqueta "Preventa", fecha estimada de entrega y pedido por WhatsApp marcado "PREVENTA".
- Acceso anticipado (1 día antes): código que se entrega a compradores previos; habilita pedir X artículos antes.
- Cupones, cuentas de usuario y avisos de productos nuevos: requieren backend (Supabase Auth + tablas nuevas) y
  validar el código del lado del servidor; cambia el modelo comercial → necesita autorización expresa.
- "Acceso directo": instalar la web en el celular (PWA: manifest + íconos), con pantalla de inicio propia.

- Verificado en producción (2026-12-09): recomendador 188/95 normal → XL con texto neutro, sin mencionar el peso;
  --color-navy-mid #14213d; drop.html inactiva ("Próximo drop", noindex, fondo azul noche); consola sin errores.
- Preventa Summer Season (4 remeras): EN ESPERA — el usuario solo tiene mockups (2026-12-09). Faltan fechas, remeras
  en Supabase con fotos reales, forma de cobro (seña/total) y límite de unidades. Los mockups no se muestran como inventario real.

### F4-T1 — Acceso directo en el celular (web instalable) — PUBLICADA
- Nuevo `manifest.webmanifest`: nombre Benev, pantalla completa sin barra del navegador (standalone), fondo y barra
  negros (pantalla de carga negra con el logo en Android), atajos "Colección" y "Mi pedido" (mantener apretado el ícono).
  `start_url` lleva `?app=1` para poder medir y personalizar luego la experiencia de quien entra desde el ícono.
- Nuevos íconos en `assets/img/icons/` (generados del logo blanco sobre negro): 512, 192, apple-touch 180 y favicon 48.
- Las 5 páginas enlazan manifest, ícono de Apple y metas de app. Corrige un error previo: `assets/img/favicon.png`
  no existía (404 en todas las páginas); ahora apunta a `assets/img/icons/favicon.png`.
- Sin service worker a propósito: guardar páginas en caché podría mostrar precios o stock viejos. Sin modo offline.
| Prueba | Resultado |
|---|---|
| Manifest JSON válido; 4 íconos responden 200 en local | PASSED |
| Home con ?app=1: 2 productos, consola sin errores | PASSED |
| `node whatsapp-checkout.test.js .` | PASSED — 121/0 |
| Instalar en Android/iPhone reales | NOT TESTED — requiere publicar y probar en un celular |
| CSP de producción con el manifest (default-src 'self' lo cubre) | NOT TESTED — no publicado |

## Banco de ideas (actualizado 2026-12-09) — nuevas del usuario + pendientes sin hacer
**Nuevas (2026-12-09):**
- Preventa con fechas, cuenta regresiva, etiqueta y fecha de entrega (sobre la plantilla Drop) — prioridad cuando haya fotos reales.
- Acceso anticipado de 1 día con cupón para compradores previos, con límite de X artículos (simple por código o seguro con servidor).
- Cupones de descuento (requiere validar del lado del servidor y autorización para cambiar el flujo comercial).
- Cuentas / sesiones por usuario (Supabase Auth; datos personales → política de privacidad F1-T2).
- Avisos de productos nuevos a quien quiera (opciones: lista por WhatsApp/Instagram, email, o notificaciones push
  de la app instalada — esta última requiere service worker y servidor de envío).
- Experiencia al entrar desde el acceso directo (pantalla propia para quien abre con ?app=1).
**Pendientes de propuestas anteriores (sin hacer):**
- F1-T2 base legal (faltan datos). Ficha premium con altura y talle del modelo por foto (faltan datos).
- Comparador de contexturas con la misma prenda; selector visual de color; navegación editorial; entrada breve de marca.
- Selector de ángulos; perchas/estante con alternativa mobile; "caja Benev" al armar el pedido; 360 solo con fotos.
- "Conocé la prenda" (tela, cuello, costuras) con fotos de detalle reales. Benev ID / fidelización.
- Aviso de pedidos por Telegram. Visibilidad y analítica (Search Console, Perfil de Google, Vercel Analytics, UTM).
- Fase 5: fotos optimizadas (~2900 px), fuentes sin @import, Font Awesome reducido.
- Extras: guía de fotos de estudio caseras, WhatsApp Business, contenido semanal para redes, dominio propio.

- 2026-12-09: el usuario seguía viendo rosada la banda quality con #ebe8e1 (tono cálido). Cambio a piedra neutro
  #e9e9e6 (sin tinte rojo), bordes #dadad5, gris de texto #5f5f5b. Publicado junto con F4-T1.

### F5-T1 — Fotos optimizadas — PUBLICADA (commit e7c5fee), verificada en producción: 0 rotas, Home 8,3 MB, consola limpia
- Se adelanta de la Fase 5 porque la Home descargaba ~80 MB solo en el carrusel (3 PNG de 27, 47 y 6 MB).
- 10 JPEG en uso (Supabase y código) achicados a máx. 2000 px, calidad 82, MISMO nombre y ruta: no se toca Supabase.
  Ej.: BautiEspindola 2984→638 KB, Bauti 1353→544 KB. Los originales quedan en el historial de git.
- Carrusel: nuevas copias JPEG en `assets/img/Carrusel/web/` (335, 463, 282 KB); `index.html` apunta a ellas.
  Los PNG originales de `Listas/` no se tocaron ni se borraron.
- Home: imágenes totales ~8,3 MB (antes >90 MB). Ficha producto 1: 5,5 MB.
- Error propio corregido: la 1ª pasada no achicaba (Math.Min redondeaba a entero) y recomprimió 2 fotos; se
  restauraron desde git antes de la pasada buena.
- Pendiente (requiere autorización para cambiar rutas en Supabase): 3 fotos Melange en PNG de ~2,5 MB
  (MadeInArgentina, EtiquetaManga, EtiquetaCapucha) y las 2 guías de talle PNG (1,5–2 MB) → pasarlas a JPEG.
- Aviso: ~800 MB de originales (`Listas/`, `upscayl...`) están en el repo y se suben en cada deploy aunque la web no
  los use. Decisión del usuario: moverlos fuera del repo o excluirlos en `.vercelignore`.
| Prueba | Resultado |
|---|---|
| Home local: 0 imágenes rotas, carrusel 1600x2000 | PASSED |
| Ficha producto 1: 9 fotos, 0 rotas, principal 1983 px | PASSED |
| Orientación y calidad revisadas a ojo (BautiIzq) | PASSED |
| `node whatsapp-checkout.test.js .` | PASSED — 121/0 |
| Producción | NOT TESTED — no publicado |

### F5-T2 — JPEG para fotos Melange y guías; originales fuera del deploy — PUBLICADA (commit 23c94c8)
- Autorizado por el usuario (2026-12-09). Copias JPEG (79–262 KB) de 5 PNG de 1,5–2,7 MB; los PNG siguen en el repo.
- Supabase: productos id 2 imagen2/3/4 → .jpeg; size_guides.imagen_guia de las 2 guías → .jpeg. Hay una 3ª fila de
  size_guides con "GuiaDeTalleBuzoMelange01.png" sin ruta que ningún producto usa: no se tocó.
- .vercelignore excluye Listas/ y upscayl*/ (~800 MB): en producción dan 404, la web no los usa.
- Verificado en producción: ficha Melange sin PNG, 0 rotas, 3,3 MB de imágenes; guía de talle JPEG visible.

### F5-T3 — Fuentes sin @import e íconos propios — PUBLICADA (commit 2da077e), verificada en producción con el CSP real: fuentes OK, íconos OK, consola limpia
- global.css ya no usa @import (bloqueaba en cadena); cada página carga las fuentes con preconnect + <link> (mismas
  familias y pesos). Font Awesome completo (CDN, ~300 KB entre CSS y fuente) reemplazado por assets/css/icons.css:
  6 íconos SVG propios con las mismas clases (fa-solid fa-bars/xmark/chevron-left/right/expand/bag-shopping), sin
  cambios en el JS. CSP: se quitó cdnjs.cloudflare.com de style-src y font-src.
| Prueba | Resultado |
|---|---|
| Local: Instrument Serif y Outfit cargadas; h1 en serif; 0 pedidos a cdnjs | PASSED |
| Local: íconos visibles (barra, carrito vacío, galería, lightbox) desktop y mobile | PASSED |
| Tests 121/0 | PASSED |

### F4-T2 — Entrada de marca al abrir la app instalada — PUBLICADA
- app.js + global.css: si la web se abre desde el acceso directo (display-mode standalone o iOS), muestra 1,1 s el
  logo blanco sobre negro con "Hecho en Rafaela" y se desvanece. Una vez por sesión; no aparece con
  prefers-reduced-motion ni en el navegador común. No toca el orden de scripts ni el flujo de compra.
| Prueba | Resultado |
|---|---|
| Navegador normal: no aparece | PASSED |
| Modo app simulado (navigator.standalone): aparece, se quita a los 1,7 s, no se repite en la sesión | PASSED |
| Home sigue cargando 2 productos; tests 121/0 | PASSED |
| Celular real con la app instalada | NOT TESTED — lo prueba el usuario |

### F4-T3 — Preventa Summer (plantilla, APAGADA hasta tener fotos reales) — PUBLICADA (commit 6423499)
Decisiones del usuario (2026-12-09): reserva por WhatsApp con pago total; esperar fotos reales (nada de mockups);
límite por persona; usar la página Drop y además un destacado en la Home que lleva a drop.html.
- Nuevo assets/js/drop-config.js: BENEV_DROP (ahora con tipo "drop"/"preventa", limitePorPersona, entrega),
  etiquetaDrop, condicionesPreventa, colorTextoSobre y el destacado de la Home. Se carga después de app.js
  (Home) y antes de drop.js (Drop); el orden base de scripts no cambia.
- drop.js: modo preventa (etiqueta "Preventa", botón "Reservar la tuya", condiciones reales, cuenta regresiva
  termina en "Preventa abierta"). drop.html: lista #drop-condiciones. index.html + home.css: bloque #drop-destacado
  oculto mientras activo sea false.
- Para encenderla: completar BENEV_DROP (activo:true, nombre, fecha real, ids de productos con fotos reales,
  limitePorPersona, entrega).
| Prueba | Resultado |
|---|---|
| Apagada: Home sin destacado, Drop muestra "Próximo drop" | PASSED |
| Encendida simulada: etiqueta, condiciones, CTA, cuenta regresiva, 2 productos, título, sin noindex | PASSED |
| Destacado en Home desktop y mobile (375 px, sin scroll horizontal); acento claro → texto negro | PASSED |
| Consola sin errores; tests WhatsApp 121/0 | PASSED |
| Límite por persona aplicado en el carrito | NOT TESTED — no existe: se informa en la página y se controla al confirmar por WhatsApp |
| Mensaje de WhatsApp marcado "PREVENTA" | NOT TESTED — no implementado (el carrito no sabe qué producto es de preventa sin tocar cart.js o Supabase) |

### F4-T4 — Perchero en la tienda (versión de prueba con fotos actuales) — PUBLICADA
- shop.html: selector "Grilla / Perchero" (aria-pressed). La grilla sigue siendo la vista por defecto; la vista
  perchero queda en la URL (?vista=perchero) y convive con filtros y orden.
- products.js: renderPerchero (percha SVG propia, foto principal real, nombre y precio siempre visibles) e iniciarVistaShop.
- shop.css: barra del perchero, balanceo suave al pasar el mouse o enfocar, entrada en cascada; todo dentro de
  prefers-reduced-motion: no-preference. En el celular la barra se desliza con el dedo (scroll-snap).
- Limitación: las fotos son prendas extendidas sobre el piso, no recortadas. Para que la prenda "cuelgue" de verdad
  hacen falta fotos sobre fondo liso o recortadas (sin IA generativa).
| Prueba | Resultado |
|---|---|
| Desktop y mobile 375 px: barra, perchas, fotos, nombre y precio; sin scroll horizontal de la página | PASSED |
| Cambio de vista, URL, filtros (incl. vacío), orden; enlace a la ficha correcta | PASSED |
| Consola sin errores; tests WhatsApp 121/0 | PASSED |
| Movimiento reducido | NOT TESTED en emulación — verificado en el código (animaciones solo con no-preference) |
| Celular real | NOT TESTED |

## Propuesta cupones, acceso anticipado y cuentas (2026-12-09) — APROBADA (cupones en F6-T1)
- Recomendado: cupones por código validados en Supabase (tabla cupones + función que solo responde válido/descuento,
  sin exponer la lista), campo de cupón en el carrito y línea "Cupón" en el mensaje de WhatsApp. El pedido se sigue
  confirmando a mano.
- Acceso anticipado: cupón de tipo "acceso" con ventana de 24 h antes de la preventa y límite de unidades; desbloquea
  la preventa en drop.html. Los códigos se mandan por WhatsApp a compradores previos.
- Cuentas (Supabase Auth con link por email): postergar; requieren email propio de envío, política de privacidad
  (F1-T2, Ley 25.326) y no son necesarias para cupones. Avisos de novedades: empezar con canal de WhatsApp o
  lista de difusión de Instagram; push de la app después.

### F6-T1 — Cupones de un solo uso — PUBLICADA
Decisiones del usuario: porcentaje o monto fijo; un cupón = un uso; cada cupón dice si vale en la preventa;
los cupones los carga Claude cuando el usuario los pide.
- Supabase (autorizado): tabla public.cupones (codigo en mayúsculas, tipo, valor, aplica_preventa, vence, usado,
  usado_en, nota) con RLS y sin acceso directo desde la web; funciones validar_cupon (consulta un código) y
  canjear_cupon (lo gasta de forma atómica). Advisor: avisa que las funciones son públicas — es intencional.
- cart.js: campo "¿Tenés un cupón?" en el carrito, fila de descuento, total con descuento, mensaje de WhatsApp con
  Subtotal / Cupón / TOTAL. Sin cupón el mensaje es idéntico al anterior. El cupón se gasta al tocar "Realizar pedido";
  si ya se usó o venció, se quita y no se envía; sin conexión, no se envía y se conserva.
- drop-config.js cargado también en shop, product y cart (después de app.js) para excluir la preventa si el cupón no la incluye.
- Corregido: el perchero publicado mostraba el precio sin "$" (error del script de edición).
| Prueba | Resultado |
|---|---|
| SQL como anon: válido, vencido, canje doble, tabla no legible | PASSED |
| Tests WhatsApp 139/0 (18 nuevos de cupones) | PASSED |
| Navegador: aplicar, descuento, envío real a WhatsApp con el cupón, cupón gastado en Supabase, reuso rechazado, mobile | PASSED |
| Cupones de prueba borrados; consola sin errores | PASSED |
| Celular real y WhatsApp real (enviar el mensaje) | NOT TESTED |
Riesgos: quien conozca un código puede gastarlo sin comprar; usar códigos de 8+ caracteres difíciles de adivinar.
El cupón se gasta aunque la persona no termine de enviar el mensaje en WhatsApp (se puede reactivar a pedido).

### F4-T5 — "Encontrá tu próxima prenda": perchero deslizable en la Home — PUBLICADA
Referencia del usuario: short de un "perchero virtual" (no se usó ninguna imagen del video: son de otra marca y hechas con IA).
- Fotos REALES FrenteNegro y FrenteMelange2 con el fondo recortado (sin modificar la prenda): BiRefNet vía rembg
  (Python + modelo instalados en la carpeta temporal de la sesión, fuera del repo, con autorización del usuario).
  assets/img/perchero/negro.webp (36 KB) y melange.webp (102 KB), 900 px de alto, con transparencia.
- index.html: bloque #perchero-home en "featured"; si se muestra, el título pasa a "Encontrá tu próxima prenda" y
  las tarjetas quedan ocultas como respaldo (si no hay recortes o falla, se ven las tarjetas como antes).
- products.js: PERCHERO_RECORTES (id → recorte; agregar una línea por prenda nueva) y renderPercheroHome:
  barra de metal, gancho que entra en la capucha, la prenda del centro grande y las demás chicas, nombre, precio y
  "Ver prenda". Flechas, teclado (← →), deslizar con dedo/mouse (las prendas se inclinan al arrastrar y se mecen al
  llegar); un toque en una prenda lateral la elige y en la central abre la ficha.
- home.css: estilos; sin animaciones con prefers-reduced-motion.
| Prueba | Resultado |
|---|---|
| Desktop: render, gancho sobre la barra, prenda centrada (0 px de desvío), info y enlace correctos | PASSED |
| Flechas, teclado, deslizar, toque lateral, toque tras deslizar (bug encontrado y corregido) | PASSED |
| Mobile 375 px: sin scroll horizontal, la prenda vecina asoma | PASSED |
| Consola sin errores; tests WhatsApp 139/0 | PASSED |
| Movimiento reducido | NOT TESTED en emulación — verificado en el código |
| Celular real (gesto táctil real) | NOT TESTED |

### F6-T2 — Cuentas con "cartoncitos" y panel (base; registro CERRADO al público) — PUBLICADA
Decisiones del usuario: email + contraseña + nombre; panel admin para dar cartoncitos tras validar la compra por
WhatsApp; empezar sin dominio. Hallazgo: el email por defecto de Supabase SOLO envía a miembros del equipo, así que
para clientes reales hace falta SMTP propio (propuesto: Gmail de la cuenta oficial con contraseña de aplicación).
- Supabase (autorizado): perfiles (nombre, es_admin; es_admin no editable desde la web), trigger que crea el perfil al
  registrarse, beneficios (porcentaje / monto / acceso_preventa, mensaje, vence, visto). Los descuentos se crean
  también como cupón de un uso (mismo canje del carrito). Funciones: mis_beneficios, marcar_beneficios_vistos y
  admin_buscar_clientes / admin_dar_beneficio / admin_beneficios_recientes (verifican es_admin en el servidor).
  Anónimos no pueden ejecutarlas. La tabla vieja usuarios_admin (vacía, contraseña en texto plano) no se usa ni se tocó.
- cuenta.html + cuenta.js: ingresar, crear cuenta (solo con BENEV_REGISTRO_ABIERTO o ?registro), olvidé mi contraseña,
  contraseña nueva, perfil con cartoncitos tipo ticket que llegan dados vuelta y se abren con un giro; "Usar en mi
  pedido" aplica el cupón en el carrito.
- admin.html + admin.js: buscar cliente, armar cartoncito con vista previa, dar, ver últimos (usado/visto).
- app.js: aviso "Tenés un regalo" en cualquier página si hay cartoncitos sin abrir. navbar: ícono Mi cuenta.
  cart.js: con sesión, los cartoncitos de descuento aparecen en el carrito y se aplican con un toque.
| Prueba | Resultado |
|---|---|
| SQL: cliente no puede dar cartoncitos ni hacerse admin; admin sí; código creado también en cupones | PASSED |
| Navegador: error de contraseña, ingreso, revelado y marcado como visto, "Usar en mi pedido" | PASSED |
| Panel: sin sesión, cliente sin acceso (y RPC rechazada), admin busca y da $5.000 | PASSED |
| Aviso de regalo en la Home; cartoncitos en el carrito; mobile 375 px | PASSED |
| Tests WhatsApp 139/0; usuarios y cupones de prueba borrados | PASSED |
| Registro real con email de confirmación y recuperar contraseña | NOT TESTED — requiere SMTP propio |
Pendiente del usuario: configurar SMTP (Gmail oficial), Site URL y Redirect URLs en Supabase Auth, crear su cuenta
(cuenta.html?registro) para marcarla como admin; datos legales (CUIT publicado o no, días de cambio ≥10, envíos).

### F4-T4b — Quitar la vista perchero del shop — PUBLICADA
Pedido del usuario: el perchero queda solo en la Home (F4-T5). Se quitó del shop el botón Grilla/Perchero, el render
y sus estilos; la grilla vuelve a ser la única vista (?vista=perchero ya no cambia nada). Los recortes de
assets/img/perchero/ se mantienen porque los usa la Home.
| Prueba | Resultado |
|---|---|
| Shop: sin botón de vista, grilla con productos, filtros y orden funcionan, sin errores en consola | PASSED |
| Home: perchero sigue funcionando | PASSED |
| Tests WhatsApp 139/0 | PASSED |

### F6-T3 — Página legal (legales.html) y botón de arrepentimiento — PUBLICADA
Decisiones del usuario: publicar el CUIT; cambios 10 días corridos; fuera de Rafaela envío "a coordinar"; envío de
cambios fuera de Rafaela: cliente si es talle/modelo, Benev si es falla.
- legales.html: quiénes somos (titular, CUIT, email oficial, WhatsApp), cómo comprar (pago por transferencia o
  efectivo, sin cobro en la web), preventa, envíos, cambios, arrepentimiento (art. 34 Ley 24.240, art. 1110 CCyC,
  Res. 424/2020), fallas y garantía (remite a la Ley 24.240, sin inventar plazos), cupones, privacidad (Ley 25.326,
  leyenda de la AAIP) y términos, con el enlace oficial de Defensa del Consumidor.
- Botón de arrepentimiento: formulario sin cuenta → código ARR-AAMMDD-XXXXXX en el momento → mensaje ya escrito
  para WhatsApp o email. No se guarda en ningún servidor (la solicitud llega cuando el cliente la envía).
- Footer: columna "Ayuda" (envíos y cambios, legales, botón de arrepentimiento, defensa del consumidor) en todas
  las páginas. Registro: aviso con enlaces a términos y privacidad. sitemap.xml: legales.html.
| Prueba | Resultado |
|---|---|
| Página en desktop 1280 y mobile 375 (sin desborde), enlaces del índice | PASSED |
| Arrepentimiento: valida vacío, genera código, arma WhatsApp y email | PASSED |
| Footer con "Ayuda"; aviso legal en el registro; consola sin errores; tests 139/0 | PASSED |
| Envío real del arrepentimiento por WhatsApp/email | NOT TESTED — lo envía el cliente |
| Revisión por un profesional (abogado/contador) | NOT TESTED — recomendado |

### F6-T4 — Probador (probador.html): espejo automático + silueta a escala — PUBLICADA (d84f020)
Decisiones del usuario: página propia; espejo AUTOMÁTICO tipo filtro (sin IA generativa).
- Espejo: cámara frontal o foto → detector de postura MediaPipe Pose (Google, @mediapipe/tasks-vision 1.2.3 fijado,
  desde jsDelivr; modelo pose_landmarker_lite propio en assets/models, 5,8 MB). Corre en el dispositivo: la imagen no
  se sube ni se guarda. Ubica el recorte REAL del buzo sobre los hombros (escala por medidas reales del talle y altura
  si se cargó; sin altura asume 38 cm entre hombros), suavizado; la capucha parada se recorta para no tapar la cara.
  Ajuste manual: arrastrar, pellizcar/rueda, "Volver a centrar". "Guardar foto" comparte o descarga la captura.
- Silueta: altura/peso/calce → recomendación con calcularTallePorHolgura (la misma de la ficha), SVG a escala con
  largo y ancho reales; silueta y mangas marcadas como estimadas/ilustrativas.
- Menú: "Probador". Ficha: botón "Probátelo" junto a "¿Qué talle soy?" (solo prendas con recorte).
- CSP (aprobado al elegir automático): script-src + wasm-unsafe-eval; connect-src + https://cdn.jsdelivr.net.
| Prueba | Resultado |
|---|---|
| Foto real (2 personas y selfie): detecta hombros y ubica el buzo; con la CSP nueva aplicada | PASSED |
| Arrastre manual; cambio de prenda y talle; medidas reales en pantalla | PASSED |
| Silueta: 183/70→M, 188/95→XL, 174/60→S (igual que las referencias); mobile 375 sin desborde | PASSED |
| Ficha: "Probátelo" → probador.html?id=1; "¿Qué talle soy?" sigue funcionando; consola sin errores; tests 139/0 | PASSED |
| Cámara en vivo en un celular real | NOT TESTED — el navegador de prueba no tiene cámara |
| Rendimiento en celulares de gama baja | NOT TESTED |
Advertencias: la consola muestra mensajes informativos internos de MediaPipe (no son errores). Primera carga
del detector ~5 s y unos 10 MB (wasm + modelo). La ubicación es aproximada y se aclara en pantalla.
- Producción (2026-12-09): CSP con wasm-unsafe-eval y jsDelivr en connect-src PASSED; modelo servido (5.8 MB) PASSED; detección sobre foto y buzo ubicado PASSED; consola sin errores PASSED. Cámara en vivo en celular real: NOT TESTED (pendiente del usuario).

### F6-T4b — Probador oculto — PUBLICADA
- Pedido del usuario: ocultarlo hasta implementarlo mejor (con IA) más adelante.
- Se quitaron el enlace "Probador" del menú (desktop y mobile), el botón "Probátelo" de la ficha y la entrada del sitemap; probador.html queda con noindex. El código, el modelo y la regla de seguridad (CSP) se conservan para retomarlo.
- Pruebas: menú solo Home/Shop PASSED; ficha sin enlaces al probador y "¿Qué talle soy?" funcionando PASSED; consola sin errores PASSED; pedido 139/0 PASSED.

### F6-T7 — Titular en legales, cart.html y datos para Google — PUBLICADA (72b388d)
- legales.html: titular y responsable de datos "Bruno Gorosito (Benev)" (pedido del usuario).
- cart.html estaba vacía desde siempre (hallazgo de la auditoría): ahora muestra título, "Ver carrito" y "Seguir comprando", y abre el carrito lateral al cargar (cart.js, cart.css).
- Datos estructurados: el Product (F2-T2) suma vendedor y política de devolución real (10 días, sin costo); index.html suma Organization + WebSite (Rafaela, Instagram, logo).
- Pruebas: cart.html abre el carrito y sin errores PASSED; JSON-LD del producto con precio, stock y devolución PASSED; JSON-LD de la Home válido PASSED; nombre en legales PASSED; pedido 139/0 PASSED (falló 13 veces por el DOM simulado y se corrigió). Validación en Rich Results Test de Google: NOT TESTED (requiere publicar).
- Pendiente del usuario para SEO: alta en Google Search Console, Merchant Center y Perfil de Empresa.

### F5-T1 — Imágenes livianas (sesión paralela) — PUBLICADA (7aee8a5, merge 7fb1aa5)
- WebP al tamaño mostrado en assets/img/opt/, carga diferida y dimensiones en index.html, navbar.js y footer.js. Home: imágenes de 5.1 MB a 1.26 MB (≈0.31 MB antes de hacer scroll). Las fotos de producto siguen en tamaño original porque sus rutas están en Supabase.
- Pruebas tras juntar: Home desktop y mobile 375 sin desborde ni imágenes rotas PASSED; producción 29 imágenes sin errores PASSED; pedido 139/0 PASSED.
- Sesiones paralelas pendientes: F6-T5 arrepentimiento en DB (espera OK del diseño), F6-T6 preventa anticipada (rama sin commit, falta prueba con usuarios reales). Auditoría: contraste del footer, SKUs en Supabase y vista previa al compartir fichas por resolver.

### F1-T9 — Contraste del footer (hallazgo de la auditoría) — PUBLICADA
- global.css: textos del footer subidos de opacidad manteniendo la jerarquía (frase .4→.6, títulos .35→.55, copyright .28→.5). Contraste mínimo pasó de 2.45 a 5.34 (WCAG AA 4.5) PASSED; vista desktop revisada PASSED.

### F6-T5 — Arrepentimiento guardado en Supabase (sesión paralela) — PUBLICADA (00cfe39)
- Tabla `arrepentimientos` con RLS, sin acceso directo para anon; alta solo por la función `registrar_arrepentimiento` (el código ARR lo genera el servidor). Panel admin: `admin_arrepentimientos_recientes` y `admin_marcar_arrepentimiento`, con chequeo de es_admin. legales.js registra y, si falla, genera el código local y avisa; WhatsApp/email igual que antes. Privacidad actualizada en legales.html.
- Pruebas: permisos verificados por SQL PASSED; envío local guarda la fila con código del servidor PASSED (fila de prueba borrada); pedido 139/0 PASSED. Listado en el panel admin: probado por la sesión paralela, no repetido aquí.

### F1-T10 — SKU de variantes corregidos en Supabase (hallazgo de la auditoría) — HECHO (solo datos)
- Con autorización del usuario se reescribieron 5 SKU que no coincidían con su talle/color (variantes 2, 3, 4, 5 y 6). Stock, precios y talles sin cambios (el usuario confirmó que el stock mostrado es el real). El SKU no se usa en el código.
- Verificación por SQL: 10 variantes, 10 SKU distintos, 0 incoherentes PASSED. Restricción de SKU único aplicada con autorización (migración `variantes_sku_unico`): un SKU repetido se rechaza PASSED (probado sin dejar cambios).

### F1-T11 — Catálogo legible con sesión iniciada (RLS) — HECHO (solo Supabase)
- Problema previo: las políticas de lectura de productos, variantes, imagenes_producto y size_guides solo valían para anon; con sesión (admin o clientes) el catálogo quedaba vacío y la ficha decía "Producto no encontrado".
- Con autorización, migración `catalogo_lectura_authenticated`: mismas reglas para authenticated (productos solo activo = true; el resto true). Solo lectura, sin datos cambiados.

### F6-T6 — Acceso anticipado a la preventa con cartoncito acceso_preventa — JUNTADA EN MAIN, SIN PUBLICAR
- Rama de la sesión paralela unida (9843656 + merge 907d548). En producción la config sigue sin preventa activa: el público ve todo igual.
- Pruebas locales con preventa simulada (config temporal, ya revertida) y dos usuarios de prueba (ya borrados junto con su cartoncito):
  - Visitante: producto oculto en tienda, botón bloqueado con la fecha, pedido bloqueado con aviso PASSED.
  - Con sesión sin cartoncito: ficha visible pero bloqueada, oculto en tienda, pedido bloqueado PASSED.
  - Con cartoncito: aparece en la tienda, se puede agregar, el pedido abre WhatsApp con la marca "Acceso anticipado — cuenta" PASSED.
  - Pedido 139/0 PASSED. Consola sin errores nuevos PASSED. Mobile: NOT TESTED en esta prueba (sin cambios de maquetación).
- Advertencia: el acceso se controla en el navegador; alguien técnico podría saltarlo. Sirve como beneficio, no como seguridad.

### F5-T4 — Fotos livianas en fichas, tienda y carrito — PUBLICADA (1a59771), ficha en producción 165 KB de imágenes
- 16 fotos de los 2 productos pasadas a WebP en assets/img/opt/fichas (anchos 200, 600 y 1200; 48 archivos). Originales y rutas de Supabase sin cambios.
- supabase.js: `fotoLiviana(url, ancho)` y `srcsetLiviano(url)` con la lista de fotos convertidas; una foto nueva sin versión liviana usa la original.
- Ficha: foto principal 1200 (fetchpriority high), miniaturas 200; el visor ampliado sigue con la original para el zoom. Tarjetas: 600/1200 con srcset. Carrito: 200 (si no existe la función, usa la original).
- Pruebas: ficha 2.000 KB -> 214 KB de imágenes PASSED; 0 rotas PASSED; tienda en mobile 375 y ficha desktop se ven bien PASSED; miniatura del carrito PASSED; pedido 139/0 PASSED; consola sin errores propios del cambio PASSED (un 400 vino de un ítem de prueba armado a mano sin variante).
- Pendiente: si se cargan fotos nuevas, hay que generar sus versiones y sumarlas a la lista FOTOS_LIVIANAS.

### F5-T5 — Caché del navegador para imágenes — PUBLICADA (6180924), encabezados verificados en producción
- vercel.json: Cache-Control `public, max-age=604800, stale-while-revalidate=86400` (7 días) para /assets/img/ y /assets/models/. CSP sin cambios.
- CSS, JS y HTML siguen como antes (se revalidan en cada visita): el sitio usa variables globales repartidas entre archivos y un JS viejo en caché mezclado con uno nuevo podría romper la tienda tras un despliegue.
- Riesgo: si se reemplaza una imagen manteniendo el mismo nombre, quien ya la vio puede ver la vieja hasta 7 días. Para cambiar una foto, usar un nombre nuevo.
- Pruebas: JSON válido PASSED. Encabezados en producción: imágenes y modelos con 7 días; JS, CSS y HTML sin cambios; CSP intacto PASSED. Tienda sin errores de consola PASSED.

### F5 — Medición con Lighthouse 12 en producción (después de F5-T4 y F5-T5)
| Página | Rendimiento mobile / desktop | Accesibilidad | Buenas prácticas | SEO |
|---|---|---|---|---|
| Inicio | 86 / 98 | 98 | 100 | 100 |
| Tienda | 78 / 96 | 98 | 100 | 100 |
| Ficha | 65 / 73 | 98 | 100 | 100 |
- Causas principales: (1) saltos de diseño: en la ficha la sección "También te puede interesar" baja cuando aparece el producto (CLS 1,0); en la tienda el footer baja cuando aparecen las tarjetas (CLS 0,21). (2) La primera tarjeta de la tienda carga diferida y demora la imagen principal. (3) La hoja de Google Fonts bloquea el primer pintado (~0,9 s en mobile). (4) En el inicio, las fotos del lookbook de 720 px se ven a menor tamaño en mobile (~0,9 MB evitables). (5) Logo del navbar sin ancho/alto y un h4 del footer fuera de orden (accesibilidad 98).
- Propuesta: F5-T6 saltos de diseño + primera tarjeta; F5-T7 tamaños mobile del lookbook; F5-T8 fuentes sin bloqueo.

### F5-T6 — Sin saltos al cargar ficha y tienda; primera tarjeta inmediata — PUBLICADA (224f104)
- product.css / shop.css: `#product-page:empty` y `#shop-products:empty` reservan alto de pantalla mientras cargan.
- card.js: `render(primera)`; en la tienda la primera tarjeta carga con eager + fetchpriority high, el resto sigue diferido. products.js pasa `i === 0`.
- navbar.js: logo con width/height (521x120); global.css agrega width:auto para conservar el tamaño.
- Lighthouse local (servidor simple sin compresión, comparable solo en saltos): ficha mobile 81 (antes 65 en producción), desktop 98 (antes 73), CLS 1,0 -> 0; tienda mobile CLS 0,21 -> 0,055, desktop 100 PASSED. Primera tarjeta eager y segunda lazy PASSED. Logo 261x60 desktop y 130x30 mobile, sin desborde PASSED. Pedido 139/0 PASSED. Consola sin errores PASSED.
- Accesibilidad sigue en 98 por el h4 del footer (fuera de esta tarea).
- Lighthouse en producción después de F5-T6 (rendimiento mobile / desktop): inicio 86 / 97, tienda 91 / 98 (antes 78 / 96), ficha 86 / 97 (antes 65 / 73). CLS 0 en las 3 páginas (tienda desktop 0,006). Accesibilidad 98, buenas prácticas 100, SEO 100.

### F5-T7 — Fotos del inicio a la medida de mobile — PUBLICADA (628f6d1)
- 13 versiones nuevas de 400 px: 10 del lookbook (opt/*-400.webp), la foto principal (opt/BrunoIzq-400.webp) y los 2 recortes del perchero (perchero/*-400.webp, con transparencia).
- index.html: lookbook con srcset 400/720 y sizes 200/240/360 px según pantalla; foto principal suma 400w al srcset. products.js: perchero con srcset 400/900.
- Pruebas locales: mobile 375 carga solo versiones 400, imágenes 368 KB, nítidas, sin desborde PASSED; desktop 1280 (pantalla normal) usa 400 para lookbook y perchero y 800 para la principal PASSED; 0 rotas, consola limpia PASSED; Lighthouse mobile peso total 1.386 -> 709 KiB, ahorro pendiente por tamaños 911 -> 23 KiB PASSED; pedido 139/0 PASSED. El puntaje mobile casi no cambia en local: lo frena la fuente de Google (F5-T8).
- Producción después de F5-T7: 13 versiones nuevas responden 200 PASSED. Lighthouse inicio mobile 96 (antes 86), LCP 3,8 -> 2,4 s, peso 1.386 -> 571 KiB; desktop 99 (antes 97). CLS 0 / 0,009.

### F5-T8 — Fuentes de Google sin bloquear el primer pintado — PUBLICADA (883648a)
- 9 páginas HTML: la hoja de Google Fonts carga con media="print" + onload (pasa a "all" al llegar) y un <noscript> de respaldo. Preconnect y familias sin cambios. Mientras llega, el texto usa Helvetica/Georgia (como ya pasaba con display=swap).
- Pruebas locales: Outfit e Instrument Serif cargan y se aplican PASSED; Google Fonts ya no figura como recurso bloqueante en Lighthouse PASSED; ficha mobile se ve bien sin desborde PASSED; pedido 139/0 PASSED; CLS 0 en inicio y ficha, 0,055 tienda PASSED.
- NOT TESTED en local: el onload con el CSP real (el servidor local no aplica CSP). El CSP permite unsafe-inline en script-src, así que debería funcionar; se verifica en producción.
- Hallazgo para una tarea futura opcional: en tienda y ficha Lighthouse marca como bloqueantes los scripts del final del body, sobre todo supabase-js desde el CDN (~1,6 s en la simulación mobile). Los productos dependen de esos scripts, así que la mejora posible es chica y requiere cuidar el orden.
- Producción: con el CSP real las fuentes cargan (media all, 4 fuentes) y consola limpia PASSED.

### FASE 5 — CERRADA. Medición final con Lighthouse en producción (rendimiento mobile / desktop)
| Página | Inicio de Fase 5 | Final |
|---|---|---|
| Inicio | 86 / 98 | 98 / 99 (primer pintado mobile 2,8 -> 1,2 s) |
| Tienda | 78 / 96 | 91 / 99 |
| Ficha | 65 / 73 | 86 / 97 |
- CLS 0 en las 3 (tienda desktop 0,006). Accesibilidad 98 (h4 del footer fuera de orden), buenas prácticas 100, SEO 100.
- Opcionales a futuro: orden de títulos del footer (accesibilidad 100); scripts del catálogo (supabase-js desde CDN) en tienda y ficha mobile.

### F6-T8 — Registro abierto al público — HECHA, SIN PUBLICAR
- Supabase envía con el Gmail de la marca (SMTP propio, configurado por el usuario; límite 30 mails/hora). URL del sitio y redirección a cuenta.html configuradas. El usuario probó: registro con otro correo, confirmación por mail y cartoncito OK.
- cuenta.js: BENEV_REGISTRO_ABIERTO = true. Si alguien se registra con un correo que ya tiene cuenta (Supabase no manda mail y devuelve el usuario sin identidades), ahora ve "Ese email ya tiene cuenta. Ingresá o usá Olvidé mi contraseña" en lugar de "Te mandamos un email".
- Pruebas locales: pestañas Ingresar/Crear cuenta sin ?registro y sin la nota de "abren muy pronto" PASSED; registro con correo existente muestra el mensaje nuevo sin crear nada ni mandar mail PASSED; mobile 375 PASSED; consola limpia PASSED; pedido 139/0 PASSED.
- Pendiente: probar "Olvidé mi contraseña" desde que funciona Gmail (Supabase todavía no registra ningún envío de recuperación). Mails de Supabase todavía en inglés (plantillas a traducir).
- Actualización: el usuario pegó en Supabase las plantillas en español (confirmar cuenta y recuperar contraseña) y recibió el mail. Mails de Supabase en español PASSED.

### F1-T12 — Orden de títulos del footer (accesibilidad 100) — PUBLICADA (aec9567), accesibilidad 100 en producción (inicio, tienda, ficha)
- footer.js: los 3 títulos (Navigate, Contact, Ayuda) pasan de h4 a h2; global.css: el selector .footer-links h4 pasa a h2 con el mismo estilo.
- Pruebas locales: Lighthouse accesibilidad 100 en inicio, tienda, ficha, cuenta y legales (antes 98) PASSED; estilo calculado igual (11,52 px, 600, espaciado .32em, blanco 55%, margen 24 px) y footer visualmente igual PASSED; pedido 139/0 PASSED.

### Search Console — archivo de verificación de Google publicado
- google47f78d9db7433c6b.html en la raíz (copia exacta del archivo que dio Google). No borrarlo: Google lo revisa para mantener la verificación.
- Además, etiqueta meta google-site-verification en el <head> de index.html (segundo método de verificación).

### F6-T9 — Estadísticas de visitas con Google Analytics 4 — PUBLICADA
- assets/js/analytics.js con el ID G-1SC4K93ZW1, cargado con async en el <head> de index, shop, product, cart, cuenta, legales y drop (no en admin ni probador). Orden de scripts del body sin cambios. Solo corre en benevoficial.vercel.app. Señales de Google y personalización de anuncios desactivadas.
- vercel.json (CSP): script-src suma www.googletagmanager.com; connect-src suma *.google-analytics.com, *.analytics.google.com y www.googletagmanager.com. Aprobado por el usuario.
- legales.html (privacidad): reemplaza "no usamos herramientas de seguimiento" por la explicación de Google Analytics (cookies, señales y anuncios desactivados, cómo bloquearlo, datos procesados por Google fuera de Argentina).
- No se usa Google Tag Manager (el usuario había creado el contenedor GTM-NTVT6GNN; no está en la web).
- Pruebas locales: sin ID no carga nada, consola limpia, texto de privacidad visible, pedido 139/0 PASSED.

### F6-T10 — Medir pedidos por WhatsApp en Analytics — PUBLICADA
- cart.js: medirPedido() manda el evento generate_lead (moneda ARS, valor del pedido con descuento, prendas con talle/color, precio y cantidad; si hubo cupón, coupon "si"). Se llama al abrir WhatsApp, con y sin cupón. Sin datos personales. Si Analytics no está cargado, no hace nada.
- Pruebas locales: con Analytics simulado, el pedido abre WhatsApp y manda un solo evento con valor 90.000 para 2 buzos PASSED; consola limpia PASSED; pedido 139/0 PASSED.

### F6-T11 — Vista previa de cada prenda al compartir la ficha — PUBLICADA Y FUNCIONANDO (17ce381 + 878c0b2 + 5b17a88)
- api/vista-previa.js (función de Vercel, sin dependencias): lee la prenda activa en Supabase (clave pública) y devuelve un HTML mínimo con Open Graph: "Nombre | Benev", "$precio · descripción", foto principal (copia liviana en assets/img/og/*-og.jpg, 800 px, 50-86 KB) y precio. Si el id no es válido, el producto no existe o Supabase falla: vista previa general de Benev. Caché del servidor 10 min.
- vercel.json: rewrite de /product.html a /api/vista-previa solo para robots de vista previa (WhatsApp, facebookexternalhit, Facebot, meta-externalagent, Twitterbot, TelegramBot, Slackbot, Discordbot, LinkedInBot, Pinterestbot, SkypeUriPreview) y si falta ?vista. No incluye Googlebot (Google sigue viendo la ficha completa) ni el navegador interno de Instagram. Refresh a la ficha con ?vista=1 como seguro anti-bucle.
- Borrado api/login.js (vacío desde el primer commit; /api/login respondía 500).
- Pruebas locales con Node: id 1 y 2 devuelven nombre, $45.000, descripción y foto liviana PASSED; id 999, texto, vacío e intento de inyección devuelven la vista general PASSED; pedido 139/0 PASSED. Prueba con robots: NOT TESTED hasta publicar.
- Producción: la función /api/vista-previa responde bien (id=1 da nombre y foto liviana) PASSED; imágenes og 200 PASSED; /api/login ya no existe (404) PASSED; personas, Instagram in-app y Googlebot reciben la ficha normal PASSED. FAILED: los robots siguen recibiendo la vista general porque Vercel sirve product.html (archivo existente) antes de aplicar rewrites. Propuesta: reemplazar el rewrite por middleware.js limitado a product.html (espera OK del usuario). Nota: el primer push no generó despliegue en Vercel; se reintentó con un commit vacío.
- Corrección (5b17a88): middleware.js (Routing Middleware de Vercel, matcher /product.html, sin dependencias) reemplaza al rewrite. Producción: WhatsApp, Facebook/Instagram y X reciben nombre, $45.000 · Relaxed Fit y foto liviana de cada buzo PASSED; id inexistente da la vista general PASSED; Chrome, navegador interno de Instagram y Googlebot reciben la ficha normal PASSED; una persona que abre la misma URL después de un robot recibe la ficha (respuesta de robots con Cache-Control private, no-store) PASSED; ficha en navegador real sin errores de consola y TTFB ~0,2 s PASSED. NOT TESTED: compartir un enlace real en WhatsApp (lo prueba el usuario).

### F7-T1 — Haul en pixel art — APROBADO POR EL USUARIO, PUBLICADO (F7-T2)
- Objetivo: tienda 2D en pixel art donde un personaje recorre perchas, ve cada prenda y se la prueba en un probador.
- Archivos nuevos: haul.html (noindex, sin enlaces desde el sitio), assets/css/haul.css, assets/js/haul.js; .claude/launch.json (servidor local de prueba, no va al sitio). Sin cambios en archivos existentes, Supabase, CSP ni flujo de pedido. Orden de scripts respetado (haul.js después de app.js).
- Funcionamiento: perchas armadas con el catálogo real (una por categoría) + una percha vacía "Próximamente" (sin prendas inventadas). Al acercarse: ficha rápida con foto real, precio, color y talles con stock de Supabase; "Agregar a la bolsa" usa cart.add; "Llevar al probador" y probador con cortina que cambia la prenda del personaje (plantilla por tipo de prenda pintada con el color real; aviso de que es una ilustración). Controles: flechas/WASD + E, clic o toque para caminar, y en táctil una cruceta y botón "Ver" debajo de la sala. "Ver como lista" lleva a la tienda. Sin animaciones decorativas con prefers-reduced-motion.
- Pruebas: desktop: carga de los 2 buzos, clic en prenda → camina y abre la ficha con stock correcto (Negro: XL y S; Melange: todo menos M), llevar al probador, cambio de prenda con cortina, teclado (flechas, E, Escape devuelve el foco) PASSED. Mobile 375 px: sala, controles debajo, toque en prenda, agregar XS → bolsa con nombre, talle, $45.000 y color Melange PASSED (bolsa de prueba vaciada). Consola sin errores PASSED. Pedido 139/0 PASSED. NOT TESTED: prefers-reduced-motion real, mantener apretada la cruceta táctil en un celular real, CSP de producción (no se publicó; no carga nada externo nuevo).
- Pendiente del usuario: decidir si se suma al sitio, desde dónde se accede, y si se quieren sprites propios para prendas destacadas.
- Ajustes pedidos por el usuario (2026-12-18, F7-T1b): mostrador con vendedora apenas se entra (E/tocar: saludo y cómo es el pedido); selector de personaje Femenino/Masculino; buzos lisos sin cordones ni bolsillo canguro, con logo chico blanco (prenda oscura) o negro (prenda clara); prendas más grandes (perchas cada 30 px); "Llevar al probador" saca la prenda de la percha (queda la percha vacía) y el personaje la lleva en una bolsa; en el probador cada prenda tiene "Probármela" y "Ver talles"; en la percha vacía se puede "Devolver" (si estaba puesta, se la saca).
- Pruebas F7-T1b: selector femenino/masculino, vendedora y saludo, prendas lisas con logo, llevar → percha vacía + bolsa, probador → buzo Melange puesto con logo negro, devolver → vuelve a la percha y se va la bolsa, mobile 375 px sin desborde, consola sin errores, pedido 139/0 PASSED. NOT TESTED: prefers-reduced-motion real y cruceta mantenida en un celular real.

### F7-T2 — Haul en el sitio — PUBLICADA (2026-12-18, publicación autorizada por el usuario)
- Acceso elegido por el usuario: enlace "Haul" en el menú (desktop y mobile, components/navbar.js) y aviso en la Tienda ("¿Preferís recorrerla? Entrá al Haul →", shop.html + shop.css).
- haul.html: sin noindex, con canonical, metas OG (imagen OG general) y analytics.js como el resto de las páginas; agregado a sitemap.xml. .claude/launch.json queda solo local (no se sube).
- Pruebas locales: aviso en la Tienda, enlace en ambos menús, menú mobile → Haul carga, consola sin errores, pedido 139/0 PASSED.
- Producción (commit 84baaf5): haul.html 200, sin noindex; menú con "Haul" y aviso en la Tienda; sitemap con haul.html; sala con vendedora y perchas cargando el catálogo real; ficha del Buzo Negro con foto real y stock correcto (XL y S; L, M y XS sin stock) con el CSP real; consola sin errores PASSED. NOT TESTED: prefers-reduced-motion real y cruceta mantenida en un celular real (lo prueba el usuario).

### F7-T3 — Haul: joystick, rincón de café, NPC y probador más cerca — PUBLICADA (2026-12-18, publicación autorizada por el usuario)
- Mobile: la cruceta de 4 flechas se reemplazó por un joystick (perilla que se arrastra en cualquier dirección, con zona muerta; velocidad según cuánto se inclina).
- Rincón de café al fondo: cartel "CAFE", lámpara, cafetera, alfombra, mesita y dos sillones. NPC Dami (hombre) sentado tomando café; el sillón libre permite sentarse (E/tocar; moverse para pararse).
- NPC Bruno recorre las perchas con ropa, se detiene y mira al jugador cuando se acerca. Diálogos en rotación (E/"Hablar"); no inventan datos de producto (solo remiten a la ficha, el probador y el pedido por WhatsApp).
- Orden nuevo (pedido del usuario: el probador quedaba lejos): entrada → mostrador → perchas con ropa → probador → "Próximamente" → café.
- Pruebas locales: joystick mueve al personaje (mobile 375 px), hablar con Dami, sentarse y pararse, Bruno camina, orden del recorrido, consola sin errores, pedido 139/0 PASSED. NOT TESTED: joystick con el dedo en un celular real.
- Consulta del usuario (ver a otras personas recorriendo el Haul, con opción de ocultarlas): viable con Supabase Realtime (Presence/Broadcast, sin tablas ni datos guardados). Requiere OK del usuario porque amplía el uso de Supabase y exige sumar wss://*.supabase.co al connect-src del CSP. Pendiente de decisión.
- Nombres pedidos por el usuario: Tomás → Bruno; Lucía → Dami (personaje masculino). Prueba local: Bruno y Dami hablan con su nombre, Dami sentado en el café, consola sin errores PASSED.
- Producción (commit b0d81cf): haul.js y haul.html nuevos servidos (joystick presente, Dami/Bruno); recorrido probador → "Próximamente" → café con Dami sentado; consola sin errores con el CSP real PASSED. NOT TESTED: joystick con el dedo en un celular real (lo prueba el usuario).

### F7-T4 — Haul: tienda compartida y globos de diálogo — PUBLICADA (2026-12-18, publicación autorizada por el usuario)
- Pedido del usuario: ver a otras personas recorriendo el Haul, con opción de no verlas. Autoriza ampliar el uso de Supabase a Realtime para esto.
- Implementación: canal "haul-benev" de Supabase Realtime (broadcast + presence) desde el supabaseClient existente; sin tablas ni datos guardados. Cada visita comparte solo posición, dirección, personaje, si está sentada, ids de las prendas puestas y si lleva bolsa; id aleatorio por carga de página (sin rastreo). Lo recibido se valida (números acotados, prendas buscadas en el catálogo local, sin texto libre). Hasta 4 envíos/s y solo si algo cambió; en segundo plano solo responde a quien entra; quien no manda nada en 15 s deja de mostrarse. Máximo 20 personas dibujadas (las más cercanas), un poco translúcidas.
- Interruptor "Ver a otras personas en la tienda" (activado por defecto, se recuerda en localStorage "benev-haul-compartida"); apagado = no ves ni te ven (se desconecta el canal). Estado: "Hay N personas más…". Si otra persona ocupa el sillón libre, no se puede sentar.
- CSP (vercel.json): connect-src suma wss://*.supabase.co (necesario para Realtime en producción).
- Globos de diálogo (pedido del usuario): al hablar con Bruno, Dami o la vendedora, la frase aparece en un globo arriba de cada uno, dentro de la sala (texto real, con role=status); debajo queda "Hablando con …". Bruno se queda quieto mientras habla.
- Pruebas locales (dos pestañas): se ven entre sí y el contador marca 1; la posición y el personaje (femenino) de la otra pestaña se ven en vivo; apagar el interruptor la saca del otro lado y volver a prenderlo reconecta; globos de Bruno y Dami arriba de cada uno; consola sin errores; pedido 139/0 PASSED. Corregido en la prueba: una pestaña en segundo plano no respondía a quien entraba. NOT TESTED: Realtime con el CSP real de producción (solo se puede probar publicado) y con varias personas en celulares reales.
- Producción (commit cc87c5c): CSP con wss://*.supabase.co servido; dos pestañas en benevoficial.vercel.app se conectan y cada una marca "Hay 1 persona más" (el contador solo sube al recibir posiciones por el canal en vivo); la otra persona se ve en la sala; globo de Dami en producción; consola sin errores ni bloqueos del CSP PASSED. NOT TESTED: varias personas en celulares reales y consumo real del plan de Supabase (revisar el uso de Realtime en el panel de Supabase con el tiempo).

### F7-T5 — Haul: melange, cabina B2B, café y música — PUBLICADA (2026-12-18, publicación autorizada por el usuario)
- Pedidos del usuario: (1) el melange con el color que lleva Bruno; (2) sacar la pared vacía antes y después de «Próximamente» y sumar mesitas con sillas en el medio del café; (3) cabina de DJ con Pedro y Gian en B2B, cartel «Pedro Gorosito x Gian Chiarelli» y el set sonando con volumen regulable.
- Melange: beige de Bruno (#d8c3a5) con jaspeado suave; gris queda aparte.
- Recorrido: probador → «Próximamente» → café quedan pegados. Café más ancho con 2 mesitas y 4 sillas en el piso (más el sillón libre): 5 lugares para sentarse. La tienda compartida manda el número de asiento (as); las versiones viejas sin ese dato cuentan como el sillón.
- Cabina al final: cartel, dos lámparas, parlantes, bandejas y mixer con luces; Pedro y Gian con auriculares, cabeceando, scratch y manos arriba de a ratos (más rápido con la música; quietos con prefers-reduced-motion). E/tocar en la cabina: «Escuchar»/«Pausar».
- Música: control «Escuchar» + volumen (se recuerda en localStorage «benev-haul-volumen»), nunca arranca sola, más fuerte junto a la cabina, entra en el momento del set según la hora (como una radio: todas las visitas oyen lo mismo). Volumen por Web Audio (en iPhone audio.volume no funciona). Archivo esperado: assets/audio/b2b-pedro-gorosito-gian-chiarelli.m4a (AAC con faststart, set completo de 88 min, ~45-50 MB). vercel.json: caché de 7 días para /assets/audio (CSP sin cambios: media-src 'self' ya lo permite).
- Pruebas locales: café con mesitas, sentarse en una silla y pararse, cabina con DJs y cartel, acción «Escuchar» en la cabina, mobile 375 px sin desborde, pedido 139/0 PASSED. Audio convertido (88:28, AAC 72 kbps, 49,3 MB): «Escuchar» → «Sonando», «Pausar» → «En pausa.», volver a escuchar PASSED. Entrar en el minuto según la hora: FAILED solo en local (el servidor de prueba no acepta pedidos Range y el audio no es «seekable»); Vercel sí responde 206 Partial Content (verificado con una imagen publicada), hay que confirmarlo publicado. NOT TESTED: volumen al oído y en iPhone, dos visitas sentadas en sillas distintas.
- Ajustes F7-T5b (pedido del usuario): la cabina pasa a donde estaba el café, pegada a la pared, con «PEDRO» y «GIAN» grandes en el frente; mesitas y sillones (con Dami sentado en uno) en el piso frente a la cabina; el café queda solo como un mostrador angosto con barista y cartel vertical CAFE, pegado a la cabina; perchas con ropa con menos espacio vacío a los costados; plantita adelante a la izquierda de la entrada.
- Música F7-T5b: ya no hay que presionar E. Suena sola desde el primer toque, clic o tecla en la página (los navegadores no dejan sonar antes). Muy bajito lejos de la cabina y más fuerte al acercarse, hasta el volumen elegido (control en la mitad por defecto). Botón redondo play/pausa (arranca mostrando pausa); si se pausa, se recuerda («benev-haul-musica»).
- Pruebas F7-T5b: primer clic → suena; volumen medido en vivo: 0,013 en la entrada, 0,26 frente a la cabina, baja al alejarse; play/pausa y recordatorio; hablar con Dami y la barista; sentarse junto a Dami; mesas frente a la cabina y mostrador pegado; entrada con plantita y perchas compactas; mobile 375 px sin desborde; consola sin errores nuevos; pedido 139/0 PASSED. NOT TESTED: escucharlo con auriculares, iPhone real, salto al minuto de la hora en producción.
- Producción (commit d6a26d4): audio servido con 206 Partial Content, audio/mp4 y caché de 7 días; haul.js nuevo; primer clic → suena y entra en el minuto según la hora (5139 s contra 5140 esperados) PASSED; consola sin errores con el CSP real PASSED. NOT TESTED: volumen al oído y en iPhone real (lo prueba el usuario).

### F7-T6 — Haul: ventanita al taller, diálogos de Pedro y Gian, nubecitas y arranque de la música en celular — PUBLICADA (2026-12-18, publicación autorizada por el usuario)
- Pedido del usuario al publicar: un trozo de tela celeste pastel clarito en el taller (la que se está cortando sobre la mesa y un rollo del estante).
- Corrección (reporte del usuario en el celular): la música no arrancaba hasta refrescar o tocar pausa/play. Causa: en celular, touchstart y pointerdown no habilitan el sonido en el navegador. Ahora arranca con click, touchend, pointerup o una tecla.
- Ventanita en la pared, entre el mostrador y las perchas (sin agrandar la tienda). E/tocar «Mirar» abre una vista en primera persona del taller (ilustración): dos mesas largas, cuatro máquinas de coser (dos con alguien cosiendo, dos libres), alguien parado cortando tela sobre la mesa y alguien planchando adelante a la derecha. Telas con los colores reales del catálogo. Solo se mira: flechas, botones ‹ › o arrastrar giran la vista; se cierra con × o Escape. Manos del personaje apoyadas en el borde, con el color de la prenda puesta. Sin animación con prefers-reduced-motion.
- Pedro y Gian hablan (E/tocar). Pedro cuenta el secreto de la ventanita. Gian remite a Pedro y a las mesitas. Sin datos inventados.
- Nubecita «…» sin texto arriba de cada personaje con diálogo (vendedora, Bruno, Dami, Pedro, Gian, barista) al pasar cerca.
- Pruebas locales: ventanita con flecha y aviso «Mirar», vista del taller y giro a la derecha (se ve quien plancha), Pedro dice el secreto en su globo, nubecitas de Bruno y Dami, el clic en un botón arranca la música, play/pausa con ícono, ventanita en mobile 375 px sin desborde, consola sin errores nuevos, pedido 139/0 PASSED. NOT TESTED: arranque de la música con el dedo en un celular real (lo prueba el usuario).
- Producción (commit eb6d023): haul.js con el celeste servido; la ventanita abre la vista del taller en benevoficial.vercel.app; consola sin errores con el CSP real PASSED. NOT TESTED: arranque de la música con el dedo en un celular real (lo prueba el usuario).
- Ajuste F7-T6b (pedido del usuario, publicado): la ventanita solo se abre después de que Pedro cuenta el secreto (dura lo que dura la visita). Antes, al tocarla, aparece un globo arriba de la ventanita y el aviso «Para asomarte a la ventanita, primero hablá con Pedro, el DJ.». Prueba local: bloqueada con globo → hablar con Pedro → se abre, consola sin errores, pedido 139/0 PASSED.
- Ajuste F7-T6c (pedido del usuario, publicado): en celular y tablet el personaje se mueve solo con el joystick; tocar la sala ya no lo hace caminar (se ignoran los toques que no son de mouse). Con mouse, el clic para caminar sigue igual. Texto de ayuda táctil: «Movete con el joystick…». Pruebas locales: toque en la sala no mueve, clic con mouse sí, joystick mueve (mobile 375 px), consola sin errores nuevos, pedido 139/0 PASSED. NOT TESTED: en un celular real.
- Producción F7-T6c (commit 4156371): en vista de celular un toque en la sala no mueve al personaje y la ayuda dice «Movete con el joystick»; consola sin errores PASSED. NOT TESTED: con el dedo en un celular real (lo prueba el usuario).
- Ajuste F7-T6d (pedido del usuario, publicado directo): en celular la ventanita se mira solo arrastrando; se ocultan los botones ‹ › y la ayuda dice «Arrastrá con el dedo para mirar a los costados». En computadora siguen flechas, botones y arrastre. Pruebas locales (mobile 375 px y desktop) y pedido 139/0 PASSED.
- Corrección F7-T6e (reporte del usuario, publicada): Dami y el aviso de «Llevar al probador» decían que el probador estaba al fondo; ahora dicen que está pasando las perchas. Sintaxis y pedido 139/0 PASSED.

### F1-T2b — Legales con los datos del usuario (2026-12-19) — PUBLICADA
- Titular, CUIT, email y medios de pago ya estaban cargados. Envíos: se agrega Correo Argentino o servicio exprés. Cambios: 7 días corridos (antes 10); se aclara que el reembolso va por el botón de arrepentimiento (10 días por ley, sin cambios). Fecha de actualización al 19/12/2026. Revisado en local: textos correctos, consola limpia (PASSED).
- Otras decisiones del usuario: selector de ángulos, fotos de detalle y tela (frisa) ya están hechos; Perfil de Empresa de Google DESCARTADO (no hay local físico); Search Console ya verificado (archivo google47f78d9db7433c6b.html). Ficha premium: tomar altura y talle del modelo del Instagram de Benev. Banco de ideas: «Avisame cuando vuelva mi talle» con base de datos (a definir), métricas livianas del Haul, reacciones en la cabina, compartir look solo con un sentido claro; set con horario NO por ahora.

### F7-T7 — Métricas anónimas del Haul (2026-12-19) — PUBLICADA
- Supabase (autorizado por el usuario): tabla `haul_metricas` (día, evento, cantidad) con RLS y sin acceso de lectura público; función `sumar_haul(evento)` que solo acepta entrada, prenda, probador, carrito y ventana. No guarda nada de la persona.
- haul.js: `medir()` suma al cargar la tienda (1 vez por visita), al ver una prenda, al llevarla al probador, al agregar al carrito y al asomarse a la ventanita (1 vez por visita). Si falla, no interrumpe nada.
- Pruebas: entrada contada 1 vez y no repetida al recargar (PASSED); lectura pública bloqueada, error 42501 (PASSED); evento inválido ignorado (PASSED); consola limpia (PASSED). Fila de prueba borrada. Prenda, probador, carrito y ventana: NOT TESTED en navegador (mismo camino de código).
- Para ver los números: Supabase → Table Editor → haul_metricas.
- Usuario: SMTP de Gmail ya configurado en Supabase. Aviso de talle: con cuenta, guarda WhatsApp; mail automático al cliente y lista para el dueño (a planificar).
- Producción (commit e1878dc): legales con 7 días y Correo Argentino; Haul suma entrada, prenda y probador en `haul_metricas` (PASSED); consola limpia (PASSED). Carrito y ventana: NOT TESTED. La entrada de ese día incluye 1 visita de verificación.

### F6-T7 — Aviso de talle agotado (2026-12-19) — PUBLICADA
- Supabase (plan aprobado): extensión pg_net; tabla `avisos_talle` (usuario, variante, WhatsApp, creado, avisado) con RLS: cada cuenta ve, crea y borra solo lo suyo y el admin ve todo; anónimos sin acceso. Disparador en `variantes`: si el stock pasa de 0 a más de 0 y hay pendientes, llama a la función `avisar-talle`.
- Función `avisar-talle` (sin JWT: no confía en lo que recibe, vuelve a leer stock y pendientes): marca los avisos y manda mail a cada cliente con el link a la prenda, más un mail al dueño con la lista y un botón de WhatsApp ya escrito. Si un mail falla, el aviso queda pendiente. Secretos GMAIL_USER y GMAIL_APP_PASSWORD cargados por el usuario.
- Ficha (products.js, product.css): «¿Se agotó tu talle? Avisame cuando vuelva» si hay talles agotados; elige talle y WhatsApp (se normaliza a 549…). Sin sesión pide entrar a la cuenta. legales.html: avisos de talle en la política de privacidad.
- Pruebas: formulario visible solo con talles agotados (PASSED); sin sesión pide cuenta y la base rechaza el alta, error 42501 (PASSED); función con aviso real a la cuenta admin: 200, enviados 1, aviso marcado (PASSED; llegada a la bandeja la confirma el usuario); aviso de prueba borrado; asesor de seguridad sin alertas nuevas; pedido 139/0 (PASSED). NOT TESTED: alta con sesión iniciada en el navegador (no se crean cuentas de prueba en producción); disparador real 0→1 (cambiaría stock real).
- Producción (commit ece0c55): ficha del Buzo Melange muestra «Avisame cuando vuelva» con el talle M agotado; legales con avisos de talle; consola limpia (PASSED). Alta con sesión y llegada de mails: la confirma el usuario.
