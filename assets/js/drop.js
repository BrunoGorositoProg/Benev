/*==================================================
BENEV — PLANTILLA DE DROP / PREVENTA (F3-T3, F4-T3)
Los datos del lanzamiento están en assets/js/drop-config.js
(BENEV_DROP), que se carga antes que este archivo.
==================================================*/

function iniciarCuentaRegresiva(el, fecha, textoFinal = "Disponible ahora") {
    const objetivo = new Date(fecha).getTime();
    if (!Number.isFinite(objetivo)) return;
    el.hidden = false;
    const pintar = () => {
        const resta = objetivo - Date.now();
        if (resta <= 0) {
            el.innerHTML = `<span class="drop-disponible">${textoFinal}</span>`;
            clearInterval(timer);
            return;
        }
        const d = Math.floor(resta / 864e5), h = Math.floor(resta / 36e5) % 24,
              m = Math.floor(resta / 6e4) % 60, s = Math.floor(resta / 1e3) % 60;
        const dos = n => String(n).padStart(2, "0");
        el.innerHTML = [[d, "días"], [h, "horas"], [m, "min"], [s, "seg"]]
            .map(([n, t]) => `<div><strong>${dos(n)}</strong><span>${t}</span></div>`).join("");
        el.setAttribute("aria-label", `Faltan ${d} días, ${h} horas y ${m} minutos`);
    };
    const timer = setInterval(pintar, 1000);
    pintar();
}

async function iniciarDrop(drop = BENEV_DROP) {
    const pagina = document.getElementById("drop-page");
    if (!pagina) return;
    const set =(id, texto) => { const el = document.getElementById(id); if (el) el.textContent = texto || ""; };

    pagina.style.setProperty("--drop-acento", drop.acento || "#14213d");
    pagina.style.setProperty("--drop-texto", colorTextoSobre(drop.acento || "#14213d"));

    if (!drop.activo) {
        set("drop-numero", "Benev");
        set("drop-nombre", "Próximo drop");
        set("drop-frase", "Estamos preparando el próximo lanzamiento. Seguinos en Instagram para enterarte primero.");
        const cta = document.getElementById("drop-cta");
        if (cta) { cta.textContent = "Ver la colección actual"; cta.href = "shop.html"; }
        return;
    }

    const esPreventa = drop.tipo === "preventa";
    const ctaActivo = document.getElementById("drop-cta");
    if (ctaActivo) { ctaActivo.textContent = esPreventa ? "Reservar la tuya" : "Ver el drop"; ctaActivo.href = "#drop-productos"; }
    document.title = `${esPreventa ? "Preventa " : ""}${drop.nombre || "Drop"} | Benev`;
    document.querySelector('meta[name="robots"]')?.remove();
    set("drop-numero", etiquetaDrop(drop));

    const condiciones = condicionesPreventa(drop);
    const ul = document.getElementById("drop-condiciones");
    if (ul && condiciones.length) {
        ul.innerHTML = "";
        condiciones.forEach(texto => { const li = document.createElement("li"); li.textContent = texto; ul.appendChild(li); });
        ul.hidden = false;
    }
    set("drop-nombre", drop.nombre);
    set("drop-frase", drop.frase);

    if (drop.manifiesto) {
        set("drop-manifiesto-texto", drop.manifiesto);
        document.getElementById("drop-manifiesto").hidden = false;
    }
    if (drop.fecha) iniciarCuentaRegresiva(document.getElementById("drop-countdown"), drop.fecha, esPreventa ? "Preventa abierta" : "Disponible ahora");

    /* productos reales del drop */
    const grid = document.getElementById("drop-grid");
    let lista = [];
    try {
        const todos = await DB.getProductos();
        if (todos === null) throw new Error("No se pudo leer el catálogo");
        lista = todos.filter(p => drop.productos.includes(p.id));
    } catch (error) {
        console.error("Error cargando el drop:", error);
        if (grid && typeof renderErrorCatalogo === "function") renderErrorCatalogo(grid, () => iniciarDrop(drop));
        return;
    }
    if (grid) {
        grid.innerHTML = lista.map(p => new Card(p).render()).join("");
        if (typeof Animation !== "undefined") Animation.fadeElements();
    }

    /* foto de campaña: la indicada o, si no hay, la del primer producto */
    const src = drop.imagen || lista[0]?.imagen_principal;
    const fig = document.getElementById("drop-hero-img");
    if (src && fig) {
        const img = fig.querySelector("img");
        img.src = src;
        img.alt = `${drop.nombre || "Drop"} — Benev`; /* propiedad DOM: no necesita escapar */
        fig.hidden = false;
    }
}

document.addEventListener("DOMContentLoaded", () => { iniciarDrop(); });
