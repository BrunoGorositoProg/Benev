/* ============================================================
   BENEV CART — drawer + lógica en un solo archivo
   Se carga DESPUÉS de navbar.js (que inyecta #cart-drawer)
   ============================================================ */

/* ── 1. Inyectar el drawer en el contenedor que crea navbar ── */
const _drawerContainer = document.getElementById("cart-drawer");
if (_drawerContainer) {
    _drawerContainer.innerHTML = `
<div id="cart-overlay" class="cart-overlay"></div>

<aside id="cart-drawer-panel" class="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title" inert>

    <div class="cart-header">
        <div class="cart-header-info">
            <span class="cart-label">Tu bolsa</span>
            <h2 id="cart-title">Carrito</h2>
        </div>
        <button id="close-cart" class="close-cart" aria-label="Cerrar carrito">
            <i class="fa-solid fa-xmark"></i>
        </button>
    </div>

    <div id="cart-items" class="cart-items">
        <div class="cart-empty">
            <i class="fa-solid fa-bag-shopping"></i>
            <h3>Tu bolsa está vacía</h3>
            <p>Agregá productos para empezar tu pedido.</p>
        </div>
    </div>

    <div class="cart-footer">
        <div class="cart-cupon">
            <form id="cupon-form" class="cupon-form" novalidate>
                <label for="cupon-input">¿Tenés un cupón?</label>
                <div class="cupon-row">
                    <input id="cupon-input" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40">
                    <button type="submit" id="cupon-aplicar" class="cupon-btn">Aplicar</button>
                </div>
            </form>
            <div id="cupon-aplicado" class="cupon-aplicado" hidden>
                <span id="cupon-nombre"></span>
                <button type="button" id="cupon-quitar" class="cupon-quitar">Quitar</button>
            </div>
            <div id="cupon-cartoncitos" class="cupon-cartoncitos" hidden></div>
            <p id="cupon-msg" class="cupon-msg" role="status" aria-live="polite"></p>
        </div>
        <div class="cart-descuento" id="cart-descuento-fila" hidden>
            <span>Descuento</span>
            <span id="cart-descuento"></span>
        </div>
        <div class="cart-total">
            <span>Total</span>
            <strong id="cart-total" aria-live="polite">$0</strong>
        </div>
        <button id="checkout-btn" class="cart-checkout">
            Realizar pedido por WhatsApp
        </button>
    </div>

</aside>`;
}

/* ============================================================
   CART CLASS
   ============================================================ */
class Cart {

    constructor() {
        this.storageKey = "benev-cart";
        this.cuponKey   = "benev-cupon";   /* F6-T1: cupón aplicado (se vuelve a verificar al enviar) */
        this.items      = [];
        this.cupon      = null;

        /* referencias al DOM — existen porque el drawer ya fue inyectado */
        this.drawer          = document.getElementById("cart-drawer-panel");
        this.overlay         = document.getElementById("cart-overlay");
        this.itemsContainer  = document.getElementById("cart-items");
        this.totalElement    = document.getElementById("cart-total");
        this.counterElement  = document.getElementById("cart-count");
        this.checkoutButton  = document.getElementById("checkout-btn");
        this.cuponForm       = document.getElementById("cupon-form");
        this.cuponInput      = document.getElementById("cupon-input");
        this.cuponMsg        = document.getElementById("cupon-msg");

        this.load();
        this.events();
        this.render();
        this.sync();
    }

    /* ── STORAGE ─────────────────────────────────────────── */
    load() {
        /* Si el contenido guardado está corrupto, se arranca con la bolsa vacía
           en lugar de romper todo el carrito. */
        try {
            const data = JSON.parse(localStorage.getItem(this.storageKey));
            this.items = Array.isArray(data) ? data : [];
        } catch {
            this.items = [];
        }
        try {
            const cupon = JSON.parse(localStorage.getItem(this.cuponKey));
            this.cupon = this.esCuponValido(cupon) ? cupon : null;
        } catch {
            this.cupon = null;
        }
    }
    save() {
        localStorage.setItem(this.storageKey, JSON.stringify(this.items));
    }

    /* ── CUPÓN (F6-T1) ───────────────────────────────────── */
    esCuponValido(c) {
        return !!c && typeof c.codigo === "string" && c.codigo !== ""
            && (c.tipo === "porcentaje" || c.tipo === "monto")
            && Number.isFinite(Number(c.valor)) && Number(c.valor) > 0;
    }
    guardarCupon() {
        if (this.cupon) localStorage.setItem(this.cuponKey, JSON.stringify(this.cupon));
        else localStorage.removeItem?.(this.cuponKey);
    }
    mensajeCupon(texto) {
        if (this.cuponMsg) this.cuponMsg.textContent = texto || "";
    }
    /* ids de productos de la preventa activa (si la hay), para cupones que no la incluyen */
    productosPreventa() {
        const d = typeof BENEV_DROP !== "undefined" ? BENEV_DROP : null;
        return d && d.activo && d.tipo === "preventa" && Array.isArray(d.productos) ? d.productos : [];
    }
    getDescuento() {
        if (!this.cupon) return 0;
        const excluidos = this.cupon.aplica_preventa ? [] : this.productosPreventa();
        const base = this.items
            .filter(i => !i.noDisponible && !excluidos.includes(i.id))
            .reduce((acc, i) => acc + i.precio * i.cantidad, 0);
        if (!Number.isFinite(base) || base <= 0) return 0;
        const valor = Number(this.cupon.valor);
        return this.cupon.tipo === "porcentaje"
            ? Math.round(base * Math.min(valor, 100) / 100)
            : Math.min(valor, base);
    }
    textoCupon() {
        if (!this.cupon) return "";
        const v = Number(this.cupon.valor);
        return this.cupon.tipo === "porcentaje" ? `${this.cupon.codigo} (${v}%)` : `${this.cupon.codigo} (-$${v.toLocaleString("es-AR")})`;
    }
    async aplicarCupon(codigo) {
        codigo = String(codigo || "").trim().toUpperCase();
        if (!codigo) { this.mensajeCupon("Escribí el código del cupón."); return; }
        if (typeof DB === "undefined" || typeof DB.validarCupon !== "function") {
            this.mensajeCupon("No pudimos validar el cupón. Probá de nuevo en un momento.");
            return;
        }
        this.mensajeCupon("Validando…");
        let cupon = null;
        try {
            cupon = await DB.validarCupon(codigo);
        } catch (e) {
            console.error(e);
            this.mensajeCupon("No pudimos validar el cupón. Revisá tu conexión y probá de nuevo.");
            return;
        }
        if (!this.esCuponValido(cupon)) {
            this.mensajeCupon("Ese cupón no existe, venció o ya fue usado.");
            return;
        }
        this.cupon = { codigo: cupon.codigo, tipo: cupon.tipo, valor: Number(cupon.valor), aplica_preventa: !!cupon.aplica_preventa };
        this.guardarCupon();
        this.render();
        if (this.cuponInput) this.cuponInput.value = "";
        this.mensajeCupon(this.getDescuento() > 0 || this.items.length === 0
            ? "Cupón aplicado. Se usa al enviar el pedido."
            : "Cupón aplicado, pero no descuenta sobre productos de preventa.");
    }
    /* F6-T2: con la sesión iniciada, los cartoncitos de descuento disponibles se aplican con un toque */
    async cargarCartoncitos() {
        const caja = document.getElementById("cupon-cartoncitos");
        if (!caja || typeof DB === "undefined" || typeof DB.misBeneficios !== "function") return;
        let lista = [];
        try {
            if (!(await DB.sesion())) { caja.hidden = true; return; }
            lista = (await DB.misBeneficios()).filter(b => b.codigo && !b.usado && !(b.vence && new Date(b.vence) < new Date()));
        } catch (e) { console.error(e); return; }
        if (!lista.length) { caja.hidden = true; return; }
        const e = typeof escapeHTML === "function" ? escapeHTML : v => String(v ?? "");
        caja.innerHTML = `<span>Tus cartoncitos</span>` + lista.map(b => `<button type="button" data-codigo="${e(b.codigo)}">${
            b.tipo === "porcentaje" ? e(Number(b.valor)) + "% OFF" : "$" + e(Number(b.valor).toLocaleString("es-AR")) + " OFF"}</button>`).join("");
        caja.querySelectorAll("button").forEach(bt => { bt.onclick = () => this.aplicarCupon(bt.dataset.codigo); });
        caja.hidden = !!this.cupon;
    }
    quitarCupon(mensaje = "") {
        this.cupon = null;
        this.guardarCupon();
        this.render();
        this.mensajeCupon(mensaje);
    }

    /* ── DRAWER ──────────────────────────────────────────── */
    /* B6: cerrado queda `inert` (fuera del Tab y del lector de pantalla);
       al abrir, el foco entra al carrito y al cerrar vuelve a donde estaba. */
    isOpen() {
        return !!this.drawer?.classList.contains("active");
    }
    open() {
        this.sync();
        this.cargarCartoncitos();
        if (!this.isOpen()) this.focoPrevio = document.activeElement;
        this.drawer?.removeAttribute("inert");
        this.drawer?.classList.add("active");
        this.overlay?.classList.add("active");
        document.getElementById("cart-button")?.setAttribute("aria-expanded", "true");
        document.body.style.overflow = "hidden";
        document.getElementById("close-cart")?.focus({ preventScroll: true });
    }
    close() {
        const estabaAbierto = this.isOpen();
        this.drawer?.classList.remove("active");
        this.drawer?.setAttribute("inert", "");
        this.overlay?.classList.remove("active");
        document.getElementById("cart-button")?.setAttribute("aria-expanded", "false");
        document.body.style.overflow = "";
        if (estabaAbierto && this.focoPrevio?.isConnected) this.focoPrevio.focus({ preventScroll: true });
        this.focoPrevio = null;
    }

    /* ── EVENTS ──────────────────────────────────────────── */
    events() {
        document.addEventListener("click", e => {
            if (e.target.closest("#cart-button"))  this.open();
            if (e.target.closest("#close-cart"))   this.close();
            if (e.target === this.overlay)          this.close();
        });

        /* cerrar con Escape */
        document.addEventListener("keydown", e => {
            if (!this.isOpen()) return;
            if (e.key === "Escape") { this.close(); return; }
            /* B6: con el carrito abierto, Tab recorre solo el carrito */
            if (e.key === "Tab") {
                const focusables = [...this.drawer.querySelectorAll("button:not([disabled]), a[href], input:not([disabled])")]
                    .filter(el => !el.closest("[hidden]"));
                if (!focusables.length) return;
                const primero = focusables[0], ultimo = focusables[focusables.length - 1];
                if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
                else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
                else if (!this.drawer.contains(document.activeElement)) { e.preventDefault(); primero.focus(); }
            }
        });

        this.checkoutButton?.addEventListener("click", () => this.checkout());

        this.cuponForm?.addEventListener("submit", e => {
            e.preventDefault();
            this.aplicarCupon(this.cuponInput?.value);
        });
        document.getElementById("cupon-quitar")?.addEventListener("click", () => {
            this.quitarCupon("Cupón quitado.");
            this.cuponInput?.focus?.({ preventScroll: true });
        });
    }

    /* ── ADD ─────────────────────────────────────────────── */
    add(producto, variante) {
        const existente = this.items.find(i =>
            i.id === producto.id && i.varianteId === variante.id
        );
        if (existente) {
            existente.cantidad++;
        } else {
            this.items.push({
                id:        producto.id,
                nombre:    producto.nombre,
                imagen:    producto.imagen_principal,
                precio:    Number(producto.precio),
                color:     producto.color || null,
                varianteId: variante.id,
                talle:     variante.talle,
                stock:     variante.stock ?? null,
                cantidad:  1
            });
        } 
        this.save();
        this.render();
        this.open();
    }

    /* ── SYNC CON EL CATÁLOGO ────────────────────────────── */
    /* Actualiza precio, color, nombre, imagen y stock de lo guardado en la
       bolsa con los datos actuales de Supabase. Si falla la consulta, la
       bolsa queda como estaba. Devuelve true si pudo sincronizar. */
    async sync() {
        if (this.items.length === 0) return true;
        if (typeof DB === "undefined" || typeof DB.getCartSnapshot !== "function") return false;

        let snap = null;
        try {
            snap = await DB.getCartSnapshot(
                [...new Set(this.items.map(i => i.id))],
                [...new Set(this.items.map(i => i.varianteId))]
            );
        } catch (e) {
            console.error(e);
        }
        if (!snap) return false;

        const antes = JSON.stringify(this.items);

        this.items.forEach(item => {
            const p = snap.productos.find(x => x.id === item.id);
            const v = snap.variantes.find(x => x.id === item.varianteId && x.producto_id === item.id);

            if (!p || !v || v.activo === false || v.stock === 0) {
                item.noDisponible = true;
                return;
            }
            delete item.noDisponible;

            const precio = Number(p.precio);
            if (Number.isFinite(precio) && precio !== item.precio) {
                item.precio = precio;
                item.precioActualizado = true;
            }
            item.nombre = p.nombre;
            item.imagen = p.imagen_principal;
            item.color  = p.color || null;
            item.talle  = v.talle;
            item.stock  = v.stock ?? null;

            if (item.stock !== null && item.cantidad > item.stock) {
                item.cantidad = item.stock;
                item.ajustado = true;
            }
        });

        if (JSON.stringify(this.items) !== antes) {
            this.save();
            this.render();
        }
        return true;
    }

    /* ── REMOVE / INCREASE / DECREASE / CLEAR ────────────── */
    remove(index)   { this.items.splice(index, 1); this.save(); this.render(); }
    increase(index) {
        const item = this.items[index];
        if (item.stock !== undefined && item.cantidad >= item.stock) return;
        item.cantidad++;
        delete item.ajustado;
        delete item.precioActualizado;
        this.save();
        this.render();
    }
    decrease(index) {
        if (this.items[index].cantidad > 1) {
            this.items[index].cantidad--;
            delete this.items[index].ajustado;
            delete this.items[index].precioActualizado;
            this.save();
            this.render();
        } else {
            this.remove(index);
        }
    }
    clear() { this.items = []; this.save(); this.render(); }

    /* ── RENDER ──────────────────────────────────────────── */
    render() {
        this.renderCounter();
        if (!this.itemsContainer) return;

        if (this.items.length === 0) {
            this.itemsContainer.innerHTML = `
            <div class="cart-empty">
                <i class="fa-solid fa-bag-shopping"></i>
                <h3>Tu bolsa está vacía</h3>
                <p>Agregá productos para empezar tu pedido.</p>
            </div>`;
            if (this.totalElement) this.totalElement.textContent = "$0";
            this.renderCupon(0);
            return;
        }

        let total = 0;
        this.itemsContainer.innerHTML = this.items.map((item, i) => {
            if (!item.noDisponible) {
                total += Number.isFinite(item.precio) ? item.precio * item.cantidad : NaN;
            }
            return this.itemTemplate(item, i);
        }).join("");

        const descuento = Number.isFinite(total) ? this.getDescuento() : 0;
        if (this.totalElement) {
            this.totalElement.textContent = Number.isFinite(total) ? "$" + (total - descuento).toLocaleString("es-AR") : "—";
        }
        this.renderCupon(descuento);

        this.bindItemEvents();
    }

    renderCupon(descuento) {
        const aplicado = document.getElementById("cupon-aplicado");
        const fila = document.getElementById("cart-descuento-fila");
        if (this.cuponForm) this.cuponForm.hidden = !!this.cupon;
        const cartoncitos = document.getElementById("cupon-cartoncitos");
        if (cartoncitos && cartoncitos.innerHTML) cartoncitos.hidden = !!this.cupon;
        if (aplicado) aplicado.hidden = !this.cupon;
        const nombre = document.getElementById("cupon-nombre");
        if (nombre) nombre.textContent = this.cupon ? "Cupón " + this.textoCupon() : "";
        if (fila) fila.hidden = !(this.cupon && descuento > 0);
        const celda = document.getElementById("cart-descuento");
        if (celda) celda.textContent = descuento > 0 ? "−$" + descuento.toLocaleString("es-AR") : "";
    }

    /* ── ITEM TEMPLATE ───────────────────────────────────── */
    itemTemplate(item, index) {
        const e = typeof escapeHTML === "function" ? escapeHTML : v => String(v ?? "");
        return `
<div class="cart-item${item.noDisponible ? " is-unavailable" : ""}">

    <div class="cart-item-img">
        <img src="${e(typeof fotoLiviana === "function" ? fotoLiviana(item.imagen, 200) : item.imagen)}" alt="${e(item.nombre)}" loading="lazy">
    </div>

    <div class="cart-item-info">
        <span class="cart-item-name">${e(item.nombre)}</span>
        <span class="cart-item-meta">${item.color ? `Color: ${e(item.color)} · ` : ""}Talle: ${e(item.talle)}</span>
        <span class="cart-item-price">${Number.isFinite(item.precio) ? "$" + item.precio.toLocaleString("es-AR") : "Precio no disponible"}</span>
        ${item.noDisponible ? `<span class="cart-item-alert" role="status">Sin stock. Eliminalo para continuar.</span>` : ""}
        ${!item.noDisponible && item.ajustado ? `<span class="cart-item-alert" role="status">Ajustamos la cantidad al stock disponible.</span>` : ""}
        ${!item.noDisponible && item.precioActualizado ? `<span class="cart-item-alert" role="status">Precio actualizado.</span>` : ""}

        <div class="cart-qty">
            <button class="cart-qty-btn cart-minus" data-index="${index}" aria-label="Reducir cantidad de ${e(item.nombre)} talle ${e(item.talle)}">−</button>
            <span class="cart-qty-num">${e(item.cantidad)}</span>
            <button class="cart-qty-btn cart-plus"  data-index="${index}" aria-label="Aumentar cantidad de ${e(item.nombre)} talle ${e(item.talle)}">+</button>
        </div>

        <button class="cart-item-remove" data-index="${index}" aria-label="Eliminar ${e(item.nombre)} talle ${e(item.talle)}">Eliminar</button>
    </div>

</div>`;
    }

    /* ── COUNTER ─────────────────────────────────────────── */
    renderCounter() {
        if (!this.counterElement) return;
        const total = this.items.reduce((acc, i) => acc + i.cantidad, 0);
        this.counterElement.textContent = total;
        this.counterElement.style.display = total > 0 ? "flex" : "none";
        document.getElementById("cart-button")?.setAttribute("aria-label",
            total > 0 ? `Abrir carrito, ${total} ${total === 1 ? "producto" : "productos"}` : "Abrir carrito");
    }

    /* ── BIND ITEM EVENTS ────────────────────────────────── */
    bindItemEvents() {
        /* B6: al redibujar la lista, el foco vuelve al mismo botón (o al de cerrar si el ítem se fue) */
        const conFoco = (clase, accion) => {
            this.itemsContainer.querySelectorAll(`.${clase}`).forEach(btn => {
                btn.onclick = () => {
                    const index = Number(btn.dataset.index);
                    accion(index);
                    const mismo = this.itemsContainer.querySelector?.(`.${clase}[data-index="${index}"]`);
                    (mismo || document.getElementById("close-cart"))?.focus?.({ preventScroll: true });
                };
            });
        };
        conFoco("cart-plus",        i => this.increase(i));
        conFoco("cart-minus",       i => this.decrease(i));
        conFoco("cart-item-remove", i => this.remove(i));
    }

    /* ── CHECKOUT → WHATSAPP ─────────────────────────────── */
    getSubtotal() {
        return this.items.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
    }

    checkout() {
        if (this.items.length === 0) {
            alert("Tu bolsa está vacía.");
            return;
        }

        /* No se envía un pedido con datos incompletos o con precio inválido
           (evita mensajes con "$NaN", "undefined" o montos en cero). */
        if (!this.items.every(item => this.isValidOrderItem(item))) {
            alert("Hay un producto con datos incompletos en tu bolsa. Eliminalo y volvé a agregarlo antes de enviar el pedido.");
            return;
        }

        /* Productos que se quedaron sin stock desde que se agregaron. */
        if (this.items.some(item => item.noDisponible)) {
            alert("Hay productos sin stock en tu bolsa. Eliminalos para continuar con el pedido.");
            return;
        }

        if (typeof BENEV_WHATSAPP_URL === "undefined") {
            alert("No pudimos abrir WhatsApp. Escribinos desde el enlace de contacto.");
            return;
        }

        const marca = this.controlPreventa();
        if (marca === null) return;

        const descuento = this.getDescuento();
        if (this.cupon && descuento > 0) return this.checkoutConCupon(descuento, marca);

        window.open(`${BENEV_WHATSAPP_URL}?text=${encodeURIComponent(this.armarMensaje(null, 0, marca))}`, "_blank");
        this.medirPedido(0, null);
    }

    /* F6-T10: cuenta en Google Analytics cada pedido enviado por WhatsApp
       (evento generate_lead). Solo prendas, talles y montos: ningún dato personal.
       Si Analytics no está cargado (pruebas, bloqueadores), no hace nada. */
    medirPedido(descuento = 0, cupon = null) {
        if (typeof window.gtag !== "function") return;
        try {
            window.gtag("event", "generate_lead", {
                currency: "ARS",
                value: Math.max(0, this.getSubtotal() - descuento),
                coupon: cupon ? "si" : undefined,
                items: this.items.map(i => ({
                    item_id: String(i.id),
                    item_name: i.nombre,
                    item_variant: [i.color, i.talle].filter(Boolean).join(" / "),
                    price: Number(i.precio) || 0,
                    quantity: Number(i.cantidad) || 1
                }))
            });
        } catch (e) { console.error(e); }
    }

    /* F6-T6: con productos de una preventa que todavía no abrió al público, solo se envía
       con acceso anticipado. Devuelve la marca para el mensaje ("" si no hace falta)
       o null si el pedido no se puede enviar. Control del lado del navegador. */
    controlPreventa() {
        const ids = this.productosPreventa();
        if (typeof estadoPreventa !== "function" || !this.items.some(i => ids.includes(i.id))) return "";
        const estado = estadoPreventa();
        if (estado === "abierta" || estado === "sin-preventa") return "";
        const acceso = estado === "anticipada" ? accesoAnticipadoGuardado() : null;
        if (acceso) return acceso.email ? `Acceso anticipado — cuenta: ${acceso.email}` : "Acceso anticipado";
        if (acceso === undefined) {
            accesoAnticipado();
            alert("Estamos verificando tu acceso anticipado. Probá de nuevo en un momento.");
            return null;
        }
        const apertura = textoFechaPreventa(BENEV_DROP.fecha);
        alert(`La preventa todavía no abrió${apertura ? `: abre el ${apertura}` : ""}. Quitá esos productos de tu bolsa para enviar el resto del pedido.`);
        return null;
    }

    /* El cupón se gasta en Supabase justo antes de abrir WhatsApp (un solo uso).
       La pestaña se abre antes de esperar la respuesta para que el navegador no la bloquee. */
    async checkoutConCupon(descuento, marca = "") {
        const cupon = this.cupon;
        if (typeof DB === "undefined" || typeof DB.canjearCupon !== "function") {
            alert("No pudimos confirmar el cupón. Probá de nuevo en un momento.");
            return;
        }
        const ventana = window.open("", "_blank");
        let canjeado = null;
        try {
            canjeado = await DB.canjearCupon(cupon.codigo);
        } catch (e) {
            console.error(e);
        }
        if (canjeado !== true) {
            ventana?.close?.();
            if (canjeado === false) {
                this.quitarCupon("Este cupón ya fue usado o venció. Podés enviar el pedido sin él.");
                alert("Este cupón ya fue usado o venció. Lo quitamos de tu bolsa: revisá el total y enviá el pedido de nuevo.");
            } else {
                alert("No pudimos confirmar el cupón. Revisá tu conexión y probá de nuevo.");
            }
            return;
        }
        const url = `${BENEV_WHATSAPP_URL}?text=${encodeURIComponent(this.armarMensaje(cupon, descuento, marca))}`;
        if (ventana) ventana.location.href = url;
        else window.location.href = url;
        this.medirPedido(descuento, cupon);
        this.quitarCupon("Cupón usado en tu pedido.");
    }

    armarMensaje(cupon = null, descuento = 0, marca = "") {
        let msg = `*Benev — Built Different*\n\n`;
        msg += `*Pedido:*\n\n`;
        this.items.forEach(item => {
            msg += `• ${item.nombre}\n`;
            if (item.color) msg += `  Color: ${item.color}\n`;
            msg += `  Talle: ${item.talle}\n`;
            msg += `  Cantidad: ${item.cantidad}\n`;
            msg += `  Subtotal: $${(item.precio * item.cantidad).toLocaleString("es-AR")}\n\n`;
        });
        const subtotal = this.getSubtotal();
        if (cupon && descuento > 0) {
            const v = Number(cupon.valor);
            msg += `Subtotal: $${subtotal.toLocaleString("es-AR")}\n`;
            msg += `Cupón ${cupon.codigo}${cupon.tipo === "porcentaje" ? ` (${v}%)` : ""}: -$${descuento.toLocaleString("es-AR")}\n`;
        }
        msg += `*TOTAL: $${(subtotal - descuento).toLocaleString("es-AR")}*`;
        if (marca) msg += `\n\n${marca}`; /* sin cursiva: un "_" del email la rompería */

        /* Se codifica UNA sola vez (en checkout): así "&", "#", "+", "%" o acentos
           en un nombre no cortan ni alteran el mensaje. */
        return msg;
    }

    isValidOrderItem(item) {
        return !!item
            && typeof item.nombre === "string" && item.nombre.trim() !== ""
            && item.talle !== undefined && item.talle !== null && String(item.talle).trim() !== ""
            && Number.isInteger(item.cantidad) && item.cantidad >= 1
            && typeof item.precio === "number" && Number.isFinite(item.precio) && item.precio > 0;
    }

    /* ── HELPERS ─────────────────────────────────────────── */
    exists(productoId, varianteId) {
        return this.items.find(i => i.id === productoId && i.varianteId === varianteId);
    }
    getTotalItems() {
        return this.items.reduce((acc, i) => acc + i.cantidad, 0);
    }
}

/* ── Instancia global ────────────────────────────────────── */
const cart = new Cart();
window.cart = cart;

/* cart.html: la página muestra el carrito lateral abierto y un botón para reabrirlo. */
if (document.body?.dataset?.page === "cart") {
    document.getElementById("cart-page-open")?.addEventListener("click", () => cart.open());
    window.addEventListener("load", () => cart.open());
}

/* Sincronizar entre tabs */
window.addEventListener("storage", () => { cart.load(); cart.render(); });