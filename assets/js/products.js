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
        /* F6-T6: sin acceso, la preventa que todavía no abrió no se lista */
        productos = typeof quitarPreventaOculta === "function" ? await quitarPreventaOculta(resultado) : resultado;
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
    renderPercheroHome();
}

/*==================================
F4-T5 — "ENCONTRÁ TU PRÓXIMA PRENDA"
Perchero deslizable en la Home. Usa fotos REALES de cada
prenda con el fondo recortado (la prenda no se modifica).
Solo aparecen los productos que tienen recorte; si no hay
ninguno, quedan las tarjetas de siempre.
==================================*/
const PERCHERO_RECORTES = {
    1: "assets/img/perchero/negro.webp",    // Buzo Negro con capucha
    2: "assets/img/perchero/melange.webp"   // Buzo Melange con capucha
};
const GANCHO_SVG = `<svg class="perchero-gancho" viewBox="0 0 40 70" aria-hidden="true" focusable="false"><path d="M20 70V36c0-5 8-6 8-15a8 8 0 0 0-16 0"/></svg>`;

function renderPercheroHome() {
    const bloque = document.getElementById("perchero-home");
    if (!bloque) return;
    const lista = productos.filter(p => PERCHERO_RECORTES[p.id]);
    if (!lista.length) return;

    const e = escapeHTML;
    const pista = bloque.querySelector(".perchero-pista");
    pista.innerHTML = lista.map((p, i) => `
        <li class="perchero-colgada" data-i="${i}">
            <button type="button" class="perchero-prenda-btn" aria-label="${e(p.nombre)}, $${Number(p.precio).toLocaleString("es-AR")}">
                ${GANCHO_SVG}
                <img src="${e(PERCHERO_RECORTES[p.id])}" srcset="${e(PERCHERO_RECORTES[p.id].replace(".webp", "-400.webp"))} 400w, ${e(PERCHERO_RECORTES[p.id])} 900w" sizes="(max-width: 600px) 190px, 360px" alt="" width="900" height="900" loading="lazy" draggable="false">
            </button>
        </li>`).join("");

    bloque.hidden = false;
    document.getElementById("featured-products").hidden = true;
    const titulo = document.querySelector("#featured .featured-header h2");
    if (titulo) titulo.textContent = "Encontrá tu próxima prenda";

    const viewport = bloque.querySelector(".perchero-viewport");
    const items = [...pista.children];
    const prev = bloque.querySelector(".perchero-prev");
    const next = bloque.querySelector(".perchero-next");
    const info = {
        cat: bloque.querySelector(".perchero-info-cat"),
        nombre: bloque.querySelector(".perchero-info-nombre"),
        precio: bloque.querySelector(".perchero-info-precio"),
        cta: bloque.querySelector(".perchero-info-cta")
    };
    const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let activa = 0, desplazamiento = 0;

    const centrar = (extra = 0) => {
        const item = items[activa];
        desplazamiento = viewport.clientWidth / 2 - (item.offsetLeft + item.offsetWidth / 2);
        pista.style.transform = `translateX(${desplazamiento + extra}px)`;
    };
    const mostrar = (i, mecer = true) => {
        activa = Math.max(0, Math.min(lista.length - 1, i));
        const p = lista[activa];
        items.forEach((li, k) => {
            li.classList.toggle("is-activa", k === activa);
            li.querySelector("button").setAttribute("aria-current", k === activa ? "true" : "false");
        });
        info.cat.textContent = p.categoria || "";
        info.nombre.textContent = p.nombre;
        info.precio.textContent = "$" + Number(p.precio).toLocaleString("es-AR");
        info.cta.href = `product.html?id=${encodeURIComponent(p.id)}`;
        prev.disabled = activa === 0;
        next.disabled = activa === lista.length - 1;
        bloque.classList.toggle("es-unica", lista.length === 1);
        centrar();
        if (mecer && !sinMovimiento) {
            const li = items[activa];
            li.classList.remove("se-mece");
            void li.offsetWidth;            /* reinicia la animación */
            li.classList.add("se-mece");
        }
    };

    prev.addEventListener("click", () => mostrar(activa - 1));
    next.addEventListener("click", () => mostrar(activa + 1));
    viewport.addEventListener("keydown", ev => {
        if (ev.key === "ArrowLeft") { ev.preventDefault(); mostrar(activa - 1); }
        if (ev.key === "ArrowRight") { ev.preventDefault(); mostrar(activa + 1); }
    });

    /* deslizar con el dedo o el mouse; un toque elige la prenda y,
       si ya estaba elegida, abre su ficha */
    let inicioX = null, movido = false;
    viewport.addEventListener("pointerdown", ev => {
        inicioX = ev.clientX; movido = false;
        pista.classList.add("arrastrando");
    });
    viewport.addEventListener("pointermove", ev => {
        if (inicioX === null) return;
        const dx = ev.clientX - inicioX;
        if (Math.abs(dx) > 6) movido = true;
        if (movido) {
            pista.style.transform = `translateX(${desplazamiento + dx}px)`;
            if (!sinMovimiento) pista.style.setProperty("--inclinacion", `${Math.max(-6, Math.min(6, -dx / 25))}deg`);
        }
    });
    const soltar = ev => {
        if (inicioX === null) return;
        const dx = (ev.clientX ?? inicioX) - inicioX;
        inicioX = null;
        pista.classList.remove("arrastrando");
        pista.style.setProperty("--inclinacion", "0deg");
        if (movido && Math.abs(dx) > 50) mostrar(activa + (dx < 0 ? 1 : -1));
        else centrar();
        setTimeout(() => { movido = false; }, 0);   /* el click que sigue al arrastre se ignora; después, todo normal */
    };
    viewport.addEventListener("pointerup", soltar);
    viewport.addEventListener("pointercancel", soltar);
    viewport.addEventListener("pointerleave", soltar);
    items.forEach((li, k) => li.querySelector("button").addEventListener("click", () => {
        if (movido) return;
        if (k === activa) window.location.href = info.cta.href;
        else mostrar(k);
    }));

    window.addEventListener("resize", () => centrar());
    /* arranca centrado y, cuando se ve en pantalla, la primera prenda se mece */
    mostrar(0, false);
    items.forEach(li => li.querySelector("img").addEventListener("load", () => centrar(), { once: true }));
    if ("IntersectionObserver" in window && !sinMovimiento) {
        const obs = new IntersectionObserver(entradas => {
            if (entradas.some(en => en.isIntersecting)) { mostrar(activa); obs.disconnect(); }
        }, { threshold: .4 });
        obs.observe(viewport);
    }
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

    container.innerHTML = productosFiltrados.map((p, i) => new Card(p).render(i === 0)).join("");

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
F2-T4 — "ENCONTRÁ TU TALLE BENEV"
Referencias REALES dadas por Benev (personas que usan los
buzos, 2026-12-08). Si la persona queda lejos de todas, no
se adivina: se deriva a WhatsApp. No se guarda ningún dato.
Para sumar referencias, agregar filas acá.
==================================*/
const REFERENCIAS_TALLE = [
    { altura: 183, pesoMin: 69, pesoMax: 69, talles: { ajustado: "S",  normal: "M", holgado: "L"  } },
    { altura: 188, pesoMin: 80, pesoMax: 90, talles: { ajustado: "M",  normal: "L", holgado: "XL" } },
    { altura: 174, pesoMin: 60, pesoMax: 60, talles: { ajustado: "XS", normal: "S", holgado: "M"  } }
];
const CALCE_TEXTO = { ajustado: "ajustado", normal: "normal", holgado: "holgado u oversize" };

/* Distancia normalizada: 8 cm o 10 kg pesan lo mismo. Más de 1,25 = sin referencia cercana. */
function buscarReferenciaTalle(altura, peso) {
    let mejor = null, mejorDist = Infinity;
    REFERENCIAS_TALLE.forEach(ref => {
        const dPeso = peso < ref.pesoMin ? ref.pesoMin - peso : peso > ref.pesoMax ? peso - ref.pesoMax : 0;
        const dist = Math.hypot((altura - ref.altura) / 8, dPeso / 10);
        if (dist < mejorDist) { mejorDist = dist; mejor = ref; }
    });
    return mejorDist <= 1.25 ? mejor : null;
}

/* v2 — regla por holgura (2026-12-08), calibrada con las 3 referencias reales:
   pecho estimado ≈ 93 + 0,56 × (peso − 69) cm; contorno de la prenda = ancho en plano × 2;
   holgura = contorno − pecho. Holgura objetivo: ajustado 13,5 · normal 19,5 · holgado 26 cm
   (con estos valores la regla devuelve exactamente lo que usan las 3 referencias).
   Si ningún talle queda a menos de 6 cm del objetivo, o los datos están fuera de rango, no se adivina. */
const HOLGURA_OBJETIVO = { ajustado: 13.5, normal: 19.5, holgado: 26 };

function calcularTallePorHolgura(altura, peso, calce, tallesGuia) {
    if (!Array.isArray(tallesGuia) || !tallesGuia.length) return null;
    if (altura < 150 || altura > 205 || peso < 45 || peso > 130) return "fuera";
    const pecho = 93 + 0.56 * (peso - 69);
    const objetivo = HOLGURA_OBJETIVO[calce] ?? HOLGURA_OBJETIVO.normal;
    let mejor = null;
    tallesGuia.forEach(t => {
        const ancho = Number(t.ancho), largo = Number(t.largo);
        if (!Number.isFinite(ancho)) return;
        const holgura = ancho * 2 - pecho;
        const dif = Math.abs(holgura - objetivo);
        /* empate: se queda con el talle más grande (más cómodo) */
        if (!mejor || dif < mejor.dif || (dif === mejor.dif && ancho > mejor.ancho)) {
            mejor = { talle: String(t.talle).toUpperCase(), ancho, largo, holgura, dif, contorno: ancho * 2, pecho };
        }
    });
    if (!mejor || mejor.dif > 6) return "fuera";
    mejor.cortoDeLargo = Number.isFinite(mejor.largo) && mejor.largo < altura * 0.39 - 3;
    return mejor;
}

function iniciarRecomendador(producto, variantes) {
    const toggle = document.getElementById("fit-finder-toggle");
    const panel  = document.getElementById("fit-finder");
    const form   = document.getElementById("fit-finder-form");
    const salida = document.getElementById("fit-finder-result");
    if (!toggle || !panel || !form || !salida) return;
    const e = escapeHTML;
    let guia; // medidas reales de la prenda (Supabase), se piden una sola vez

    toggle.addEventListener("click", () => {
        const abrir = panel.hidden;
        panel.hidden = !abrir;
        toggle.setAttribute("aria-expanded", String(abrir));
        if (abrir) form.querySelector('input[name="altura"]').focus();
    });

    const linkWhatsApp = texto => typeof BENEV_WHATSAPP_URL !== "undefined"
        ? `<a class="fit-finder-link" href="${BENEV_WHATSAPP_URL}?text=${encodeURIComponent(texto)}" target="_blank" rel="noopener">Escribinos por WhatsApp</a>`
        : "";

    form.addEventListener("submit", async ev => {
        ev.preventDefault();
        const altura = Number(form.altura.value);
        const peso   = Number(form.peso.value);
        const calce  = form.calce.value || "normal";
        if (!(altura >= 140 && altura <= 210) || !(peso >= 40 && peso <= 150)) {
            salida.innerHTML = `<p class="fit-finder-error">Completá tu altura (140 a 210 cm) y tu peso (40 a 150 kg).</p>`;
            return;
        }

        const sinReferencia = () => {
            salida.innerHTML = `
                <p>Para encontrar tu talle justo preferimos asesorarte en persona: escribinos y lo vemos juntos.</p>
                ${linkWhatsApp(`Hola Benev, quiero ayuda para elegir mi talle del ${producto.nombre}.`)}`;
        };

        if (guia === undefined && producto.size_guide_id && typeof DB !== "undefined") {
            try { guia = await DB.getSizeGuide(producto.size_guide_id); } catch { guia = null; }
        }

        /* v2 (holgura): con medidas reales usa la regla; sin medidas, vuelve a las referencias (v1) */
        let talle, explicacion = "", nota = "";
        const calculo = calcularTallePorHolgura(altura, peso, calce, guia?.talles);
        if (calculo === "fuera") { sinReferencia(); return; }
        if (calculo) {
            talle = calculo.talle;
            /* Texto neutro: se habla de la prenda, nunca del cuerpo de la persona */
            explicacion = `Para el calce ${CALCE_TEXTO[calce]} que buscás, el talle ${talle} es el que mejor cae: `
                + `mide ${calculo.contorno} cm de contorno.`;
            if (calculo.cortoDeLargo) nota = "Si preferís más largo, mirá también el talle siguiente.";
        } else {
            const ref = buscarReferenciaTalle(altura, peso);
            if (!ref) { sinReferencia(); return; }
            talle = ref.talles[calce];
            const pesoRef = ref.pesoMin === ref.pesoMax ? `${ref.pesoMin} kg` : `entre ${ref.pesoMin} y ${ref.pesoMax} kg`;
            explicacion = `Una persona de ${ref.altura} cm y ${pesoRef} usa ${talle} para un calce ${CALCE_TEXTO[calce]}.`;
        }
        const medida = guia?.talles?.find(t => String(t.talle).toUpperCase() === talle);

        const variante = variantes.find(v => String(v.talle).toUpperCase() === talle && v.activo !== false);
        const hayStock = (variante?.stock ?? 0) > 0;

        salida.innerHTML = `
            <p class="fit-finder-talle">Te recomendamos talle <strong>${e(talle)}</strong></p>
            <p>${e(explicacion)}</p>
            ${medida ? `<p>El talle ${e(talle)} mide ${e(medida.largo)} cm de largo y ${e(medida.ancho)} cm de ancho (prenda en plano).</p>` : ""}
            ${nota ? `<p>${e(nota)}</p>` : ""}
            <p class="fit-finder-ref">Calibrado con personas reales de 174 a 188 cm que usan Benev.</p>
            ${hayStock
                ? `<button type="button" class="btn-outline fit-finder-elegir">Elegir talle ${e(talle)}</button>`
                : `<p>El talle ${e(talle)} no tiene stock en este momento.</p>
                   ${linkWhatsApp(`Hola Benev, me interesa el ${producto.nombre} en talle ${talle}. ¿Van a reponer?`)}`}`;

        salida.querySelector(".fit-finder-elegir")?.addEventListener("click", () => {
            const btn = document.querySelector(`.size-btn[data-id="${variante.id}"]`);
            btn?.click();
            btn?.focus();
        });
    });
}

/*==================================
F2-T2 — DATOS ESTRUCTURADOS (Schema.org Product)
Para que Google entienda nombre, precio y disponibilidad.
Solo datos reales de la base; la disponibilidad sale del
stock de las variantes activas.
==================================*/
function agregarDatosEstructurados(producto, variantes, imagenes) {
    const base = "https://benevoficial.vercel.app/";
    const url  = `${base}product.html?id=${producto.id}`;
    const precio = Number(producto.precio);
    const hayStock = variantes.some(v => v.activo !== false && (v.stock ?? 0) > 0);

    const datos = {
        "@context": "https://schema.org",
        "@type": "Product",
        name: producto.nombre,
        image: imagenes.filter(Boolean).map(src => new URL(src, base).href),
        brand: { "@type": "Brand", name: "Benev" },
        url
    };
    const descripcion = [producto.descripcion, producto.fit, producto.gramaje, producto.composicion]
        .map(v => (v || "").toString().trim())
        .filter((v, i, arr) => v && arr.findIndex(x => x.toLowerCase() === v.toLowerCase()) === i)
        .join(". ");
    if (descripcion) datos.description = descripcion;
    if (producto.color) datos.color = producto.color;
    if (producto.categoria) datos.category = producto.categoria;
    if (Number.isFinite(precio) && precio > 0) {
        datos.offers = {
            "@type": "Offer",
            url,
            priceCurrency: "ARS",
            price: precio,
            availability: hayStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            itemCondition: "https://schema.org/NewCondition",
            seller: { "@type": "Organization", name: "Benev" },
            /* Política real de legales.html: 10 días corridos, devolución sin costo. */
            hasMerchantReturnPolicy: {
                "@type": "MerchantReturnPolicy",
                applicableCountry: "AR",
                returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
                merchantReturnDays: 10,
                returnFees: "https://schema.org/FreeReturn"
            }
        };
    }

    let script = document.getElementById("producto-schema");
    if (!script) {
        script = document.createElement("script");
        script.type = "application/ld+json";
        script.id = "producto-schema";
        document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(datos).replace(/</g, "\\u003c");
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
    /* F2-T2: el fit se muestra una sola vez (antes aparecía como descripción, etiqueta y lista) */
    const textoPlano = v => (v || "").toString().trim().toLowerCase();
    const mostrarDescripcion = !!textoPlano(producto.descripcion)
        && textoPlano(producto.descripcion) !== textoPlano(producto.fit);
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

    agregarDatosEstructurados(producto, variantes, imagenes.map(i => i.imagen));

    container.innerHTML = `
<section class="product-view">

    <div class="product-gallery">

        <div class="gallery-thumbnails" id="gallery-thumbnails"></div>

        <div class="gallery-main${imagenes.length > 1 ? " has-nav" : ""}" id="gallery-main"
             role="region" aria-roledescription="galería" aria-label="Imágenes de ${e(producto.nombre)}" tabindex="0">
            <img
                id="main-product-image"
                src="${e(fotoLiviana(imagenes[0]?.imagen, 1200))}"
                fetchpriority="high"
                alt="${e(producto.nombre)}${imagenes.length > 1 ? `, imagen 1 de ${imagenes.length}` : ""}">
            ${imagenes.length > 1 ? `
            <button type="button" class="gallery-nav gallery-prev" aria-label="Imagen anterior"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
            <button type="button" class="gallery-nav gallery-next" aria-label="Imagen siguiente"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>
            <span class="gallery-counter" aria-hidden="true">1 / ${imagenes.length}</span>` : ""}
            <button type="button" class="gallery-zoom" aria-label="Ampliar imagen"><i class="fa-solid fa-expand" aria-hidden="true"></i></button>
        </div>

    </div>

    <div class="product-information">

        <span class="product-category">${e(producto.categoria)}</span>

        <h1>${e(producto.nombre)}</h1>

        <p class="product-price">$${Number(producto.precio).toLocaleString("es-AR")}</p>

        ${mostrarDescripcion ? `<p class="product-description">${e(producto.descripcion)}</p>` : ""}

        ${producto.fit || producto.size_guide_id ? `
        <div class="product-fit-row">
            ${producto.fit ? `<span class="product-fit-label">${e(producto.fit)}</span>` : ""}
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

        <button type="button" class="fit-finder-toggle" id="fit-finder-toggle" aria-expanded="false" aria-controls="fit-finder">¿Qué talle soy?</button>
        <div class="fit-finder" id="fit-finder" hidden>
            <p class="fit-finder-title">Encontrá tu talle Benev</p>
            <form class="fit-finder-form" id="fit-finder-form" novalidate>
                <label>Altura (cm)<input type="number" name="altura" min="140" max="210" inputmode="numeric" required></label>
                <label>Peso (kg)<input type="number" name="peso" min="40" max="150" inputmode="numeric" required></label>
                <fieldset>
                    <legend>¿Cómo te gusta usarlo?</legend>
                    <label><input type="radio" name="calce" value="ajustado"> Ajustado</label>
                    <label><input type="radio" name="calce" value="normal" checked> Normal</label>
                    <label><input type="radio" name="calce" value="holgado"> Holgado u oversize</label>
                </fieldset>
                <button type="submit" class="btn-outline">Ver mi talle</button>
            </form>
            <div class="fit-finder-result" id="fit-finder-result" aria-live="polite"></div>
            <p class="fit-finder-note">Orientación basada en personas reales que usan Benev. No es una medida exacta y no guardamos tus datos.</p>
        </div>

        <div class="aviso-talle" id="aviso-talle" hidden>
            <button type="button" class="aviso-talle-toggle" id="aviso-talle-toggle" aria-expanded="false" aria-controls="aviso-talle-form">¿Se agotó tu talle? Avisame cuando vuelva</button>
            <form class="fit-finder fit-finder-form aviso-talle-form" id="aviso-talle-form" hidden novalidate>
                <label>Talle<select name="variante" id="aviso-talle-variante"></select></label>
                <label>Tu WhatsApp<input type="tel" name="whatsapp" inputmode="tel" autocomplete="tel" placeholder="3492 123456" maxlength="20" required></label>
                <p class="aviso-talle-ayuda">Con código de área, sin 0 ni 15. Te avisamos por mail a tu cuenta y podemos escribirte por WhatsApp.</p>
                <button type="submit" class="btn-outline">Avisame</button>
                <p class="aviso-talle-msg" id="aviso-talle-msg" role="status"></p>
            </form>
        </div>

        <button class="btn-primary btn-add-cart" id="add-cart-btn">
            Agregar al carrito
        </button>

        ${producto.color || producto.gramaje || producto.composicion ? `
        <ul class="product-details">
            ${producto.color      ? `<li>Color: ${e(producto.color)}</li>` : ""}
            ${producto.gramaje    ? `<li>${e(producto.gramaje)}</li>` : ""}
            ${producto.composicion? `<li>${e(producto.composicion)}</li>` : ""}
        </ul>` : ""}

    </div>

</section>`;

    /* miniaturas, flechas, swipe, teclado y zoom (F2-T1) */
    iniciarGaleria(imagenes.map(i => i.imagen), producto.nombre);

    /* recomendador de talle (F2-T4) */
    iniciarRecomendador(producto, variantes);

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

    iniciarAvisoTalle(variantes);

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

    /* F6-T6: preventa que todavía no abrió para este visitante → no se puede agregar */
    if (addBtn && typeof esProductoPreventa === "function" && esProductoPreventa(producto.id) && !(await preventaVisible())) {
        const apertura = textoFechaPreventa(BENEV_DROP.fecha);
        addBtn.disabled = true;
        addBtn.textContent = apertura ? `Preventa: abre el ${apertura}` : "Preventa: todavía no abrió";
    }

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
    let relacionados = await DB.getRelacionados(categoria, idActual, 4);
    if (typeof quitarPreventaOculta === "function") relacionados = await quitarPreventaOculta(relacionados);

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
/*==================================
F2-T1 — GALERÍA DE LA FICHA
Miniaturas, flechas, swipe y teclado en la foto principal;
visor a pantalla completa con la foto entera (sin recorte)
y zoom que sigue al puntero o al dedo.
==================================*/
function iniciarGaleria(urls, nombre) {
    const thumbs = document.getElementById("gallery-thumbnails");
    const main   = document.getElementById("gallery-main");
    const img    = document.getElementById("main-product-image");
    if (!main || !img || !urls.length) return;

    const e     = escapeHTML;
    const total = urls.length;
    let actual  = 0;
    const altDe = i => total > 1 ? `${nombre}, imagen ${i + 1} de ${total}` : nombre;

    /* miniaturas (B7: botones) */
    urls.forEach((url, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "gallery-thumb" + (i === 0 ? " active" : "");
        btn.setAttribute("aria-label", `Ver imagen ${i + 1} de ${total}`);
        btn.setAttribute("aria-pressed", String(i === 0));
        btn.innerHTML = `<img src="${e(fotoLiviana(url, 200))}" alt="" decoding="async">`;
        btn.addEventListener("click", () => mostrar(i));
        thumbs?.appendChild(btn);
    });

    function mostrar(i) {
        actual = (i + total) % total;
        thumbs?.querySelectorAll(".gallery-thumb").forEach((t, n) => {
            const activa = n === actual;
            t.classList.toggle("active", activa);
            t.setAttribute("aria-pressed", String(activa));
            /* mobile: la miniatura activa queda a la vista sin mover la página */
            if (activa && thumbs.scrollWidth > thumbs.clientWidth) {
                const d = t.getBoundingClientRect().left - thumbs.getBoundingClientRect().left;
                thumbs.scrollLeft += d - (thumbs.clientWidth - t.clientWidth) / 2;
            }
        });
        changeImage(fotoLiviana(urls[actual], 1200));
        img.alt = altDe(actual);
        const contador = main.querySelector(".gallery-counter");
        if (contador) contador.textContent = `${actual + 1} / ${total}`;
        visor.actualizar();
    }

    /* swipe horizontal (el desplazamiento vertical de la página no se toca) */
    function detectarSwipe(zona, puede, alDeslizar) {
        let x0 = null, y0 = null;
        zona.addEventListener("touchstart", ev => {
            if (ev.touches.length !== 1 || !puede()) { x0 = null; return; }
            x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY;
        }, { passive: true });
        zona.addEventListener("touchend", ev => {
            if (x0 === null) return;
            const dx = ev.changedTouches[0].clientX - x0;
            const dy = ev.changedTouches[0].clientY - y0;
            x0 = null;
            if (total > 1 && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
                zona.dataset.swipe = "1";
                setTimeout(() => delete zona.dataset.swipe, 350);
                alDeslizar(dx < 0 ? 1 : -1);
            }
        }, { passive: true });
    }

    /* visor a pantalla completa */
    const visor = (() => {
        const el = document.createElement("div");
        el.className = "lightbox";
        el.hidden = true;
        el.setAttribute("role", "dialog");
        el.setAttribute("aria-modal", "true");
        el.setAttribute("aria-label", `Imágenes de ${nombre}`);
        el.innerHTML = `
            <button type="button" class="lightbox-btn lightbox-close" aria-label="Cerrar"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
            ${total > 1 ? `
            <button type="button" class="lightbox-btn lightbox-prev" aria-label="Imagen anterior"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
            <button type="button" class="lightbox-btn lightbox-next" aria-label="Imagen siguiente"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>` : ""}
            <div class="lightbox-stage"><img class="lightbox-img" alt=""></div>
            <p class="lightbox-info"><span class="lightbox-counter" aria-live="polite"></span><span class="lightbox-hint">Tocá la foto para ampliarla</span></p>`;
        document.body.appendChild(el);

        const stage = el.querySelector(".lightbox-stage");
        const foto  = el.querySelector(".lightbox-img");
        let focoPrevio = null;
        const abierto = () => !el.hidden;

        const moverOrigen = ev => {
            const r = stage.getBoundingClientRect();
            const x = Math.min(100, Math.max(0, (ev.clientX - r.left) / r.width * 100));
            const y = Math.min(100, Math.max(0, (ev.clientY - r.top) / r.height * 100));
            foto.style.transformOrigin = `${x}% ${y}%`;
        };
        const quitarZoom = () => { foto.classList.remove("zoomed"); foto.style.transformOrigin = ""; };

        function actualizar() {
            if (!abierto()) return;
            quitarZoom();
            foto.src = urls[actual];
            foto.alt = altDe(actual);
            const c = el.querySelector(".lightbox-counter");
            if (c) c.textContent = total > 1 ? `${actual + 1} / ${total}` : "";
        }
        function abrir() {
            focoPrevio = document.activeElement;
            el.hidden = false;
            document.body.style.overflow = "hidden";
            actualizar();
            el.querySelector(".lightbox-close").focus({ preventScroll: true });
        }
        function cerrar() {
            if (!abierto()) return;
            el.hidden = true;
            quitarZoom();
            document.body.style.overflow = "";
            if (focoPrevio?.isConnected) focoPrevio.focus({ preventScroll: true });
        }

        el.querySelector(".lightbox-close").addEventListener("click", cerrar);
        el.querySelector(".lightbox-prev")?.addEventListener("click", () => mostrar(actual - 1));
        el.querySelector(".lightbox-next")?.addEventListener("click", () => mostrar(actual + 1));
        el.addEventListener("click", ev => { if (ev.target === el || ev.target === stage) cerrar(); });

        foto.addEventListener("click", ev => {
            if (stage.dataset.swipe) return;
            if (foto.classList.toggle("zoomed")) moverOrigen(ev); else quitarZoom();
        });
        foto.addEventListener("pointermove", ev => {
            if (foto.classList.contains("zoomed")) moverOrigen(ev);
        });
        detectarSwipe(stage, () => !foto.classList.contains("zoomed"), paso => mostrar(actual + paso));

        document.addEventListener("keydown", ev => {
            if (!abierto()) return;
            if (ev.key === "Escape") { ev.stopImmediatePropagation(); cerrar(); return; }
            if (ev.key === "ArrowLeft"  && total > 1) { ev.preventDefault(); mostrar(actual - 1); return; }
            if (ev.key === "ArrowRight" && total > 1) { ev.preventDefault(); mostrar(actual + 1); return; }
            if (ev.key === "Tab") {
                const botones = [...el.querySelectorAll(".lightbox-btn")];
                const primero = botones[0], ultimo = botones[botones.length - 1];
                if (ev.shiftKey && document.activeElement === primero) { ev.preventDefault(); ultimo.focus(); }
                else if (!ev.shiftKey && document.activeElement === ultimo) { ev.preventDefault(); primero.focus(); }
                else if (!el.contains(document.activeElement)) { ev.preventDefault(); primero.focus(); }
            }
        }, true);

        return { abrir, actualizar };
    })();

    /* foto principal: flechas, clic para ampliar, teclado y swipe */
    main.querySelector(".gallery-prev")?.addEventListener("click", () => mostrar(actual - 1));
    main.querySelector(".gallery-next")?.addEventListener("click", () => mostrar(actual + 1));
    main.querySelector(".gallery-zoom")?.addEventListener("click", () => visor.abrir());
    img.addEventListener("click", () => { if (!main.dataset.swipe) visor.abrir(); });
    main.addEventListener("keydown", ev => {
        if (ev.key === "ArrowLeft"  && total > 1) { ev.preventDefault(); mostrar(actual - 1); }
        if (ev.key === "ArrowRight" && total > 1) { ev.preventDefault(); mostrar(actual + 1); }
        if ((ev.key === "Enter" || ev.key === " ") && ev.target === main) { ev.preventDefault(); visor.abrir(); }
    });
    detectarSwipe(main, () => true, paso => mostrar(actual + paso));
}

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

/*==================================
AVISO DE TALLE (F6-T7)
Con cuenta: guarda el pedido de aviso en Supabase. Cuando
el talle vuelve a tener stock, una función manda el mail.
==================================*/
function normalizarWhatsApp(texto) {
    let n = String(texto || "").replace(/\D/g, "");
    if (n.startsWith("00")) n = n.slice(2);
    if (n.startsWith("0")) n = n.slice(1);
    if (!n.startsWith("54")) n = "549" + n;
    else if (!n.startsWith("549")) n = "549" + n.slice(2);
    return /^[0-9]{12,15}$/.test(n) ? n : null;
}

function iniciarAvisoTalle(variantes) {
    const caja = document.getElementById("aviso-talle");
    const form = document.getElementById("aviso-talle-form");
    const toggle = document.getElementById("aviso-talle-toggle");
    const select = document.getElementById("aviso-talle-variante");
    const msg = document.getElementById("aviso-talle-msg");
    if (!caja || !form || typeof supabaseClient === "undefined") return;
    const agotados = variantes.filter(v => v.activo !== false && (v.stock ?? 0) <= 0);
    if (!agotados.length) return;
    agotados.forEach(v => {
        const o = document.createElement("option");
        o.value = v.id; o.textContent = v.talle;
        select.appendChild(o);
    });
    caja.hidden = false;
    toggle.addEventListener("click", () => {
        const abrir = form.hidden;
        form.hidden = !abrir;
        toggle.setAttribute("aria-expanded", String(abrir));
        if (abrir) select.focus();
    });
    form.addEventListener("submit", async ev => {
        ev.preventDefault();
        msg.textContent = "";
        const { data } = await supabaseClient.auth.getSession();
        if (!data?.session) {
            msg.innerHTML = 'Para avisarte necesitás una cuenta. <a href="cuenta.html">Entrá o creá tu cuenta</a> y volvé a esta prenda.';
            return;
        }
        const whatsapp = normalizarWhatsApp(form.whatsapp.value);
        if (!whatsapp) { msg.textContent = "Revisá el número: código de área y número, sin 0 ni 15."; form.whatsapp.focus(); return; }
        const boton = form.querySelector("button[type=submit]");
        boton.disabled = true;
        const varianteId = Number(select.value);
        const { error } = await supabaseClient.from("avisos_talle").insert({ variante_id: varianteId, whatsapp });
        boton.disabled = false;
        const talle = select.options[select.selectedIndex]?.textContent || "";
        if (!error) msg.textContent = `Listo: te avisamos por mail cuando vuelva el ${talle}.`;
        else if (error.code === "23505") msg.textContent = `Ya tenés un aviso pedido para el ${talle}.`;
        else msg.textContent = "No pudimos guardar el aviso. Probá de nuevo o escribinos por WhatsApp.";
    });
}
