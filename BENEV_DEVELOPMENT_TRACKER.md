# BENEV — Development Tracker

Archivo excluido del deploy por `.vercelignore` (`*.md`). No escribir credenciales ni datos sensibles.

## Estado actual
- **Fase actual:** 1 — Fundamentos, estabilidad y correcciones.
- **Última tarea:** F1-T1 Pedido por WhatsApp — **aprobada y publicada** (2026-12-08, push autorizado, commit `edba847`).
  Verificado en producción: pedido correcto en desktop y mobile (375 px), footer con el mismo número, consola sin errores.
  `resumen.md`, `CLAUDE.md`, el tracker, el test, `.env.local` y `.vercelignore` responden 404 en el sitio.
- **Próximo paso:** definir con el usuario la tarea legal/confianza (políticas y avisos) y la siguiente de Fase 1.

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

## Backlog Fase 1 (ninguno autorizado todavía)
B2 precio/stock congelados en el carrito · B1b color en el pedido · B17 "Oversized Fit" inventado ·
B5 tarjetas desplazadas sin fade · B4 galería recortada en mobile · B16 ficha descarga todo el catálogo ·
B3 sin respaldo si Supabase falla · B6–B8 accesibilidad · B9–B10 scroll/filtros/metadatos · B11 innerHTML sin escapar.
