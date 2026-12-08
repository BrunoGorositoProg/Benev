/* ============================================================
   BENEV CART — drawer + lógica en un solo archivo
   Se carga DESPUÉS de navbar.js (que inyecta #cart-drawer)
   ============================================================ */

/* ── 1. Inyectar el drawer en el contenedor que crea navbar ── */
const _drawerContainer = document.getElementById("cart-drawer");
if (_drawerContainer) {
    _drawerContainer.innerHTML = `
<div id="cart-overlay" class="cart-overlay"></div>

<aside id="cart-drawer-panel" class="cart-drawer">

    <div class="cart-header">
        <div class="cart-header-info">
            <span class="cart-label">Tu bolsa</span>
            <h2>Carrito</h2>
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
        <div class="cart-total">
            <span>Total</span>
            <strong id="cart-total">$0</strong>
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
        this.items      = [];

        /* referencias al DOM — existen porque el drawer ya fue inyectado */
        this.drawer          = document.getElementById("cart-drawer-panel");
        this.overlay         = document.getElementById("cart-overlay");
        this.itemsContainer  = document.getElementById("cart-items");
        this.totalElement    = document.getElementById("cart-total");
        this.counterElement  = document.getElementById("cart-count");
        this.checkoutButton  = document.getElementById("checkout-btn");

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
    }
    save() {
        localStorage.setItem(this.storageKey, JSON.stringify(this.items));
    }

    /* ── DRAWER ──────────────────────────────────────────── */
    open() {
        this.sync();
        this.drawer?.classList.add("active");
        this.overlay?.classList.add("active");
        document.body.style.overflow = "hidden";
    }
    close() {
        this.drawer?.classList.remove("active");
        this.overlay?.classList.remove("active");
        document.body.style.overflow = "";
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
            if (e.key === "Escape") this.close();
        });

        this.checkoutButton?.addEventListener("click", () => this.checkout());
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
            return;
        }

        let total = 0;
        this.itemsContainer.innerHTML = this.items.map((item, i) => {
            if (!item.noDisponible) {
                total += Number.isFinite(item.precio) ? item.precio * item.cantidad : NaN;
            }
            return this.itemTemplate(item, i);
        }).join("");

        if (this.totalElement) {
            this.totalElement.textContent = Number.isFinite(total) ? "$" + total.toLocaleString("es-AR") : "—";
        }

        this.bindItemEvents();
    }

    /* ── ITEM TEMPLATE ───────────────────────────────────── */
    itemTemplate(item, index) {
        const e = typeof escapeHTML === "function" ? escapeHTML : v => String(v ?? "");
        return `
<div class="cart-item${item.noDisponible ? " is-unavailable" : ""}">

    <div class="cart-item-img">
        <img src="${e(item.imagen)}" alt="${e(item.nombre)}" loading="lazy">
    </div>

    <div class="cart-item-info">
        <span class="cart-item-name">${e(item.nombre)}</span>
        <span class="cart-item-meta">${item.color ? `Color: ${e(item.color)} · ` : ""}Talle: ${e(item.talle)}</span>
        <span class="cart-item-price">${Number.isFinite(item.precio) ? "$" + item.precio.toLocaleString("es-AR") : "Precio no disponible"}</span>
        ${item.noDisponible ? `<span class="cart-item-alert" role="status">Sin stock. Eliminalo para continuar.</span>` : ""}
        ${!item.noDisponible && item.ajustado ? `<span class="cart-item-alert" role="status">Ajustamos la cantidad al stock disponible.</span>` : ""}
        ${!item.noDisponible && item.precioActualizado ? `<span class="cart-item-alert" role="status">Precio actualizado.</span>` : ""}

        <div class="cart-qty">
            <button class="cart-qty-btn cart-minus" data-index="${index}" aria-label="Reducir">−</button>
            <span class="cart-qty-num">${e(item.cantidad)}</span>
            <button class="cart-qty-btn cart-plus"  data-index="${index}" aria-label="Aumentar">+</button>
        </div>

        <button class="cart-item-remove" data-index="${index}">Eliminar</button>
    </div>

</div>`;
    }

    /* ── COUNTER ─────────────────────────────────────────── */
    renderCounter() {
        if (!this.counterElement) return;
        const total = this.items.reduce((acc, i) => acc + i.cantidad, 0);
        this.counterElement.textContent = total;
        this.counterElement.style.display = total > 0 ? "flex" : "none";
    }

    /* ── BIND ITEM EVENTS ────────────────────────────────── */
    bindItemEvents() {
        this.itemsContainer.querySelectorAll(".cart-plus").forEach(btn => {
            btn.onclick = () => this.increase(Number(btn.dataset.index));
        });
        this.itemsContainer.querySelectorAll(".cart-minus").forEach(btn => {
            btn.onclick = () => this.decrease(Number(btn.dataset.index));
        });
        this.itemsContainer.querySelectorAll(".cart-item-remove").forEach(btn => {
            btn.onclick = () => this.remove(Number(btn.dataset.index));
        });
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

        let msg = `*Benev — Built Different*\n\n`;
        msg += `*Pedido:*\n\n`;
        this.items.forEach(item => {
            msg += `• ${item.nombre}\n`;
            if (item.color) msg += `  Color: ${item.color}\n`;
            msg += `  Talle: ${item.talle}\n`;
            msg += `  Cantidad: ${item.cantidad}\n`;
            msg += `  Subtotal: $${(item.precio * item.cantidad).toLocaleString("es-AR")}\n\n`;
        });
        msg += `*TOTAL: $${this.getSubtotal().toLocaleString("es-AR")}*`;

        /* Se codifica UNA sola vez: así "&", "#", "+", "%" o acentos en un
           nombre no cortan ni alteran el mensaje. */
        window.open(`${BENEV_WHATSAPP_URL}?text=${encodeURIComponent(msg)}`, "_blank");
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

/* Sincronizar entre tabs */
window.addEventListener("storage", () => { cart.load(); cart.render(); });