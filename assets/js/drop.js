/*==================================================
BENEV — PLANTILLA DE DROP (F3-T3)
Cada lanzamiento se arma completando BENEV_DROP.
Nada se inventa: si un dato falta, su bloque no se muestra.
- fecha: solo si hay una fecha REAL de lanzamiento (ISO, hora
  de Argentina). Sin fecha no hay cuenta regresiva.
- productos: ids reales de Supabase (tabla productos).
- acento: color propio del drop (ej. "#7fd1c7" Aqua Splash).
Mientras activo sea false, la página muestra "Próximo drop"
y no se indexa.
==================================================*/
const BENEV_DROP = {
    activo:     false,
    numero:     "",            // ej. "002"
    nombre:     "",            // ej. "Nombre del drop"
    frase:      "",
    manifiesto: "",
    acento:     "#14213d",     // azul noche Benev por defecto
    fecha:      null,          // ej. "2027-03-15T20:00:00-03:00"
    imagen:     "",            // foto real de campaña (ruta en assets/img)
    productos:  []             // ej. [1, 2]
};

/* Texto blanco o negro según lo claro que sea el acento (contraste legible) */
function colorTextoSobre(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
    if (!m) return "#fff";
    const [r, g, b] = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16) / 255)
        .map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    const luz = .2126 * r + .7152 * g + .0722 * b;
    return luz > .32 ? "#0e0e0e" : "#fff";
}

function iniciarCuentaRegresiva(el, fecha) {
    const objetivo = new Date(fecha).getTime();
    if (!Number.isFinite(objetivo)) return;
    el.hidden = false;
    const pintar = () => {
        const resta = objetivo - Date.now();
        if (resta <= 0) {
            el.innerHTML = `<span class="drop-disponible">Disponible ahora</span>`;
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

    const ctaActivo = document.getElementById("drop-cta");
    if (ctaActivo) { ctaActivo.textContent = "Ver el drop"; ctaActivo.href = "#drop-productos"; }
    document.title = `${drop.nombre || "Drop"} | Benev`;
    document.querySelector('meta[name="robots"]')?.remove();
    set("drop-numero", drop.numero ? `Drop ${drop.numero}` : "Drop");
    set("drop-nombre", drop.nombre);
    set("drop-frase", drop.frase);

    if (drop.manifiesto) {
        set("drop-manifiesto-texto", drop.manifiesto);
        document.getElementById("drop-manifiesto").hidden = false;
    }
    if (drop.fecha) iniciarCuentaRegresiva(document.getElementById("drop-countdown"), drop.fecha);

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
