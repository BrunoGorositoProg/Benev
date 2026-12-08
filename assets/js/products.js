let productos = [];
let productosFiltrados = [];

/*==================================
CARGAR TODOS LOS PRODUCTOS
==================================*/
async function cargarProductos() {
    /* B16: solo Home y Tienda muestran el catálogo; la ficha no lo descarga. */
    if (!document.getElementById("featured-products") && !document.getElementById("shop-products")) return;
    try {
        const resultado = await DB.getProductos();
        if (resultado === null) throw new Error("No se pudo leer el catálogo");
        productos = resultado;
        productosFiltrados = [...productos];
        renderHomeProducts();
        renderShopProducts();
        iniciarFiltros();
        iniciarOrdenamiento();
    } catch (error) {
        console.error("Error cargando productos:", error);
        ["featured-products", "shop-products"].forEach(idContenedor => {
            const contenedor = document.getElementById(idContenedor);
            if (contenedor) renderErrorCatalogo(contenedor, cargarProductos);
        });
    }
}

/*==================================
B3 — ERROR DE CONEXIÓN CON EL CATÁLOGO
Mensaje claro, reintento y salida por WhatsApp
para no perder el pedido.
==================================*/
function renderErrorCatalogo(contenedor, reintentar) {
    const whatsapp = typeof BENEV_WHATSAPP_URL !== "undefined"
        ? `${BENEV_WHATSAPP_URL}?text=${encodeURIComponent("Hola Benev, quiero consultar por sus productos.")}`
        : null;
    contenedor.innerHTML = `
        <div class="catalog-error" role="alert">
            <h2>No pudimos cargar los productos.</h2>
            <p>Puede ser un problema de conexión. Probá de nuevo o escribinos por WhatsApp y te ayudamos con tu pedido.</p>
            <div class="catalog-error-actions">
                <button type="button" class="btn-primary catalog-error-retry">Reintentar</button>
                ${whatsapp ? `<a class="btn-outline" href="${whatsapp}" target="_blank" rel="noopener">Escribir por WhatsApp</a>` : ""}
            </div>
        </div>`;
    const boton = contenedor.querySelector(".catalog-error-retry");
    boton.addEventListener("click", async () => {
        boton.disabled = true;
        boton.textContent = "Cargando…";
        await reintentar();
    });
}

/*==================================
HOME — destacados
==================================*/
function renderHomeProducts() {
    const container = document.getElementById("featured-products");
    if (!container) return;
    const destacados = productos.filter(p => p.destacado).slice(0, 3);
    container.innerHTML = destacados.map(p => new Card(p).render()).join("");
    if (typeof Animation !== "undefined") Animation.fadeElements();
}

/*==================================
SHOP — grilla completa
==================================*/
function renderShopProducts() {
    const container = document.getElementById("shop-products");
    if (!container) return;

    if (productosFiltrados.length === 0) {
        container.innerHTML = `
            <div class="shop-empty">
                <h2>No hay productos disponibles.</h2>
                <p>Volvé más tarde.</p>
            </div>`;
        return;
    }

    container.innerHTML = productosFiltrados.map(p => new Card(p).render()).join("");

    if (typeof Animation !== "undefined") Animation.fadeElements();
}

/*==================================
FILTROS DE CATEGORÍA
==================================*/
function iniciarFiltros() {
    const btns = document.querySelectorAll(".filter-btn");
    if (!btns.length) return;

    /* B9: el filtro queda en la URL (?cat=hoodie) para poder compartirlo
       y para que "atrás" vuelva al mismo filtro. */
    const aplicarFiltro = (btn, actualizarURL) => {
        btns.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");

        const filtro = btn.dataset.filter;
        productosFiltrados = filtro === "all"
            ? [...productos]
            : productos.filter(p => p.categoria?.toLowerCase() === filtro);

        renderShopProducts();

        if (actualizarURL) {
            const url = new URL(window.location.href);
            if (filtro === "all") url.searchParams.delete("cat");
            else url.searchParams.set("cat", filtro);
            history.replaceState(null, "", url);
        }
    };

    btns.forEach(btn => {
        btn.addEventListener("click", () => aplicarFiltro(btn, true));
    });

    const inicial = new URLSearchParams(window.location.search).get("cat");
    const btnInicial = inicial && [...btns].find(b => b.dataset.filter === inicial);
    if (btnInicial) aplicarFiltro(btnInicial, false);
}

/*==================================
ORDENAMIENTO
==================================*/
function iniciarOrdenamiento() {
    const select = document.getElementById("sort-products");
    if (!select) return;

    select.addEventListener("change", () => {
        switch (select.value) {
            case "new":
                productosFiltrados.sort((a, b) => b.id - a.id);
                break;
            case "price-asc":
                productosFiltrados.sort((a, b) => a.precio - b.precio);
                break;
            case "price-desc":
                productosFiltrados.sort((a, b) => b.precio - a.precio);
                break;
        }
        renderShopProducts();
    });
}  

/*==================================
ORDEN DE TALLES
==================================*/
const ORDEN_TALLES = ["XL", "L", "M", "S", "XS"];

function ordenarVariantes(variantes) {
    return [...variantes].sort((a, b) => {
        const ia = ORDEN_TALLES.indexOf(a.talle.toUpperCase());
        const ib = ORDEN_TALLES.indexOf(b.talle.toUpperCase());
        // Si el talle no está en la lista (ej: numérico), va al final alfabético
        if (ia === -1 && ib === -1) return a.talle.localeCompare(b.talle);
        if (ia === -1) return 1;
        if (ib === -1) return -1;
        return ia - ib;
    }); 
} 

/*==================================
METADATOS DE LA FICHA (SEO)
Título, descripción y URL canónica con los datos reales del producto.
Google ejecuta JS y los lee; WhatsApp/Instagram usan los fijos del HTML.
==================================*/
function actualizarMetadatosProducto(producto) {
    document.title = `${producto.nombre} | Benev`;

    /* Solo datos reales de la base: descripción, fit, gramaje, composición y color. */
    const limpio = v => (v || "").toString().trim();
    const desc = limpio(producto.descripcion);
    const detalles = [desc, limpio(producto.fit), limpio(producto.gramaje), limpio(producto.composicion).toLowerCase()]
        .filter((v, i, arr) => v && arr.findIndex(x => x.toLowerCase() === v.toLowerCase()) === i);
    let descripcion = `${producto.nombre} de Benev.`
        + (detalles.length ? ` ${detalles.join(", ")}.` : "")
        + (producto.color ? ` Color ${producto.color}.` : "")
        + " Pedí por WhatsApp.";
    if (descripcion.length > 160) descripcion = descripcion.slice(0, 157).trimEnd() + "…";

    const setMeta = (selector, attr, valor) => {
        const el = document.querySelector(selector);
        if (el) el.setAttribute(attr, valor);
    };
    setMeta('meta[name="description"]', "content", descripcion);
    setMeta('meta[property="og:title"]', "content", document.title);
    setMeta('meta[property="og:description"]', "content", descripcion);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
        canonical = document.createElement("link");
        canonical.rel = "canonical";
        document.head.appendChild(canonical);
    }
    canonical.href = `https://benevoficial.vercel.app/product.html?id=${producto.id}`;
}

/*==================================
PÁGINA DE PRODUCTO
==================================*/
async function cargarProducto() {
    const container = document.getElementById("product-page");
    if (!container) return;

    const id = Number(new URLSearchParams(window.location.search).get("id"));
    if (!id) return;

    /* B16: las 3 consultas de la ficha van en paralelo (antes, una tras otra). */
    let producto, variantesRaw, imagenesDB;
    try {
        [producto, variantesRaw, imagenesDB] = await Promise.all([
            DB.getProducto(id),
            DB.getVariantes(id),
            DB.getImagenes(id)
        ]);
        /* B3: sin variantes no se puede elegir talle; se trata como falla y no como "sin talles". */
        if (variantesRaw === null) throw new Error("No se pudieron leer los talles");
    } catch (error) {
        console.error("Error cargando producto:", error);
        renderErrorCatalogo(container, cargarProducto);
        return;
    }
    if (!producto) {
        container.innerHTML = `<h2 style="padding:120px 0;text-align:center">Producto no encontrado.</h2>`;
        document.title = "Producto no encontrado | Benev";
        return;
    }

    actualizarMetadatosProducto(producto);

    const e = escapeHTML;
    const variantes    = ordenarVariantes(variantesRaw); // ← ORDER FIX
    let imagenes = imagenesDB;

    if (!imagenes || imagenes.length === 0) {
        imagenes = [
            producto.imagen_principal,
            producto.imagen2,
            producto.imagen3,
            producto.imagen4,
            producto.imagen5,
            producto.imagen6,
            producto.imagen7,
            producto.imagen8
        ].filter(Boolean).map(imagen => ({ imagen }));
    }

    container.innerHTML = `
<section class="product-view">

    <div class="product-gallery">

        <div class="gallery-thumbnails" id="gallery-thumbnails"></div>

        <div class="gallery-main">
            <img
                id="main-product-image"
                src="${e(imagenes[0]?.imagen)}"
                alt="${e(producto.nombre)}">
        </div>

    </div>

    <div class="product-information">

        <span class="product-category">${e(producto.categoria)}</span>

        <h1>${e(producto.nombre)}</h1>

        <p class="product-price">$${Number(producto.precio).toLocaleString("es-AR")}</p>

        <p class="product-description">${e(producto.descripcion)}</p>

        ${producto.fit ? `
        <div class="product-fit-row">
            <span class="product-fit-label">${e(producto.fit)}</span>
            ${producto.size_guide_id ? `
            <button class="size-guide-btn" id="size-guide-btn">
                Guía de talles
            </button>` : ""}
        </div>` : ""}

        <div class="size-guide-modal" id="size-guide-modal" hidden>
            <div class="size-guide-backdrop" id="size-guide-backdrop"></div>
            <div class="size-guide-panel">
                <button class="size-guide-close" id="size-guide-close">&#x2715;</button>
                <p class="size-guide-product">${e(producto.nombre)}</p>
                <h2 class="size-guide-title">Guía de talles</h2>
                <div class="size-guide-body">
                    <div class="size-guide-illustration" id="size-guide-illustration"></div>
                    <div class="size-guide-right">
                        <table class="size-guide-table">
                            <thead>
                                <tr>
                                    <th>Talle</th>
                                    <th>Largo (cm)</th>
                                    <th>Ancho (cm)</th>
                                </tr>
                            </thead>
                            <tbody id="size-guide-body"></tbody>
                        </table>
                        <p class="size-guide-note">Medidas en cm, prenda en plano.</p>
                    </div>
                </div>
            </div>
        </div>

        <span class="size-label" id="size-label">Talle</span>
        <div class="size-selector" id="size-selector" role="group" aria-labelledby="size-label"></div>
        <p class="size-error" id="size-error" role="alert" hidden>Elegí un talle para continuar.</p>

        <button class="btn-primary btn-add-cart" id="add-cart-btn">
            Agregar al carrito
        </button>

        <ul class="product-details">
            ${producto.fit        ? `<li>${e(producto.fit)}</li>` : ""}
            ${producto.gramaje    ? `<li>${e(producto.gramaje)}</li>` : ""}
            ${producto.composicion? `<li>${e(producto.composicion)}</li>` : ""}
        </ul>

    </div>

</section>`;

    /* miniaturas */
    const thumbs = document.getElementById("gallery-thumbnails");
    imagenes.forEach((img, i) => {
        /* B7: miniaturas como botones, para usarlas con teclado y lector de pantalla */
        const div = document.createElement("button");
        div.type = "button";
        div.className = "gallery-thumb" + (i === 0 ? " active" : "");
        div.setAttribute("aria-label", `Ver imagen ${i + 1} de ${imagenes.length}`);
        div.setAttribute("aria-pressed", String(i === 0));
        div.innerHTML = `<img src="${e(img.imagen)}" alt="">`;
        div.addEventListener("click", () => {
            document.querySelectorAll(".gallery-thumb").forEach(t => {
                t.classList.remove("active");
                t.setAttribute("aria-pressed", "false");
            });
            div.classList.add("active");
            div.setAttribute("aria-pressed", "true");
            changeImage(img.imagen);
        });
        thumbs.appendChild(div);
    });

    /* talles — ya vienen ordenados */
    const sizeContainer = document.getElementById("size-selector");
    variantes.forEach(v => {
        const sinStock = (v.stock ?? 0) <= 0;
        const btn = document.createElement("button");
        btn.className     = "size-btn" + (sinStock ? " sin-stock" : "");
        btn.dataset.id    = v.id;
        btn.dataset.stock = v.stock ?? 0;
        btn.disabled      = sinStock;
        btn.type          = "button";
        btn.title         = sinStock ? "Sin stock" : `Stock: ${v.stock}`;
        btn.textContent   = v.talle;
        /* B8: el nombre accesible es el talle (antes se anunciaba "Stock: 2") */
        btn.setAttribute("aria-label", sinStock ? `${v.talle}, sin stock` : v.talle);
        btn.setAttribute("aria-pressed", "false");
        btn.addEventListener("click", () => {
            document.querySelectorAll(".size-btn").forEach(b => {
                b.classList.remove("selected");
                b.setAttribute("aria-pressed", "false");
            });
            btn.classList.add("selected");
            btn.setAttribute("aria-pressed", "true");
            const aviso = document.getElementById("size-error");
            if (aviso) aviso.hidden = true;
        });
        sizeContainer.appendChild(btn);
    });

    /* ── ADD TO CART ── */
    const addBtn = document.getElementById("add-cart-btn");
    addBtn?.addEventListener("click", () => {
        const selectedBtn = document.querySelector(".size-btn.selected");
        if (!selectedBtn) {
            sizeContainer.style.outline = "1px solid red";
            setTimeout(() => sizeContainer.style.outline = "", 1200);
            /* B8: el aviso también se dice en texto, no solo con el borde rojo */
            const aviso = document.getElementById("size-error");
            if (aviso) aviso.hidden = false;
            sizeContainer.querySelector(".size-btn:not([disabled])")?.focus();
            return;
        }
        const variante = variantes.find(v => v.id === Number(selectedBtn.dataset.id));
        if (!variante || !window.cart) return;

        const stockDisponible = variante.stock ?? 0;
        const enCarrito = window.cart.items
            .filter(i => i.varianteId === variante.id)
            .reduce((acc, i) => acc + i.cantidad, 0);

        if (enCarrito >= stockDisponible) {
            addBtn.textContent = "Sin stock disponible";
            setTimeout(() => { addBtn.textContent = "Agregar al carrito"; }, 2000);
            return;
        }

        window.cart.add(producto, variante);
    });

    /* ── GUÍA DE TALLES ── */
    if (producto.size_guide_id) {
        const guideBtn = document.getElementById("size-guide-btn");
        const modal    = document.getElementById("size-guide-modal");
        const closeBtn = document.getElementById("size-guide-close");
        const backdrop = document.getElementById("size-guide-backdrop");
        const tbody    = document.getElementById("size-guide-body");

        const openModal  = () => { modal.hidden = false; document.body.style.overflow = "hidden"; };
        const closeModal = () => { modal.hidden = true;  document.body.style.overflow = ""; };

        guideBtn?.addEventListener("click", async () => {
            if (!tbody.hasChildNodes()) {
                const guide = await DB.getSizeGuide(producto.size_guide_id);
                if (guide?.talles) {
                    tbody.innerHTML = guide.talles.map(t => `
                        <tr>
                            <td>${e(t.talle)}</td>
                            <td>${e(t.largo)}</td>
                            <td>${e(t.ancho)}</td>
                        </tr>`).join("");
                }
                if (guide?.imagen_guia) {
                    const illustration = document.getElementById("size-guide-illustration");
                    if (illustration) {
                        illustration.innerHTML = `<img src="${e(guide.imagen_guia)}" alt="Guía de talles ${e(producto.nombre)}">`;
                    }
                }
            }
            openModal();
        });

        closeBtn?.addEventListener("click", closeModal);
        backdrop?.addEventListener("click", closeModal);
        document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });
    }

    /* relacionados */
    cargarRelacionados(producto.categoria, id);
}

/*==================================
PRODUCTOS RELACIONADOS
==================================*/
async function cargarRelacionados(categoria, idActual) {
    const container = document.getElementById("related-products");
    if (!container) return;

    /* B16: pide solo hasta 4 productos de la misma categoría. */
    const relacionados = await DB.getRelacionados(categoria, idActual, 4);

    if (!relacionados.length) {
        document.querySelector(".related-products")?.remove();
        return;
    }

    container.innerHTML = relacionados.map(p => new Card(p).render()).join("");
    if (typeof Animation !== "undefined") Animation.fadeElements();
}

/*==================================
CAMBIAR IMAGEN PRINCIPAL
==================================*/
function changeImage(url) {
    const img = document.getElementById("main-product-image");
    if (!img) return;
    img.style.opacity = 0;
    setTimeout(() => {
        img.src = url;
        img.onload = () => { img.style.opacity = 1; };
    }, 150);
}

window.changeImage = changeImage;