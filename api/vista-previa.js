/*==================================================
BENEV — VISTA PREVIA AL COMPARTIR UNA FICHA (F6-T11)
Función de Vercel. Solo la reciben los robots que arman
vistas previas (WhatsApp, Instagram/Facebook, X, Telegram…):
vercel.json los desvía hasta acá cuando piden product.html.
Las personas siguen recibiendo product.html como siempre.
Si una persona llegara acá por error, el refresh la lleva a la ficha
con ?vista=1, que la regla de vercel.json no vuelve a desviar.

Lee la prenda en Supabase en el momento (nombre, precio,
descripción y foto principal) y devuelve un HTML mínimo con
las etiquetas Open Graph. Si algo falla, devuelve la vista
previa general de Benev. Sin dependencias.
==================================================*/
const SITIO = "https://benevoficial.vercel.app";
/* Misma URL y clave pública (publishable) que assets/js/supabase.js:
   solo permite leer el catálogo activo, igual que desde la web. */
const SUPABASE_URL = "https://mojwlddkxztnkbntpulh.supabase.co";
const SUPABASE_KEY = "sb_publishable_-jVVmWkAH8ragZhJoU5eeA_SS6L_h19";

const GENERAL = {
    titulo: "Benev | Built Different",
    descripcion: "Prendas diseñadas para el día a día. Construidas para durar.",
    imagen: `${SITIO}/assets/img/og/benev-og.jpg`,
    ancho: 1200,
    alto: 630,
    alt: "Benev — Built Different",
    url: `${SITIO}/shop.html`,
    precio: null
};

/* WhatsApp suele no mostrar imágenes de más de ~300 KB: para las fotos
   principales hay una copia liviana en assets/img/og (800 px de ancho). */
const FOTOS_OG = {
    "assets/img/BuzoSolo/FrenteNegro.jpeg":    { src: "assets/img/og/FrenteNegro-og.jpg",    ancho: 800, alto: 807 },
    "assets/img/BuzoSolo/FrenteMelange2.jpeg": { src: "assets/img/og/FrenteMelange2-og.jpg", ancho: 800, alto: 828 }
};

const esc = t => String(t ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const precioTexto = n => "$" + Number(n).toLocaleString("es-AR", { maximumFractionDigits: 0 });

async function leerProducto(id) {
    const ctrl = new AbortController();
    const corte = setTimeout(() => ctrl.abort(), 3000);
    try {
        const url = `${SUPABASE_URL}/rest/v1/productos?select=id,nombre,precio,descripcion,imagen_principal`
            + `&id=eq.${encodeURIComponent(id)}&activo=eq.true&limit=1`;
        const r = await fetch(url, { headers: { apikey: SUPABASE_KEY }, signal: ctrl.signal });
        if (!r.ok) return null;
        const filas = await r.json();
        return Array.isArray(filas) && filas.length ? filas[0] : null;
    } catch (e) {
        return null;
    } finally {
        clearTimeout(corte);
    }
}

function armarHTML(d) {
    const precio = d.precio != null ? `
  <meta property="product:price:amount" content="${esc(Number(d.precio).toFixed(2))}">
  <meta property="product:price:currency" content="ARS">` : "";
    const tamano = d.ancho ? `
  <meta property="og:image:width" content="${d.ancho}">
  <meta property="og:image:height" content="${d.alto}">` : "";
    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>${esc(d.titulo)}</title>
  <meta name="description" content="${esc(d.descripcion)}">
  <link rel="canonical" href="${esc(d.url)}">
  <meta property="og:type" content="${d.precio != null ? "product" : "website"}">
  <meta property="og:site_name" content="Benev">
  <meta property="og:locale" content="es_AR">
  <meta property="og:url" content="${esc(d.url)}">
  <meta property="og:title" content="${esc(d.titulo)}">
  <meta property="og:description" content="${esc(d.descripcion)}">
  <meta property="og:image" content="${esc(d.imagen)}">${tamano}
  <meta property="og:image:alt" content="${esc(d.alt)}">${precio}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(d.titulo)}">
  <meta name="twitter:description" content="${esc(d.descripcion)}">
  <meta name="twitter:image" content="${esc(d.imagen)}">
  <meta http-equiv="refresh" content="0; url=${esc(d.url + (d.url.includes("?") ? "&" : "?") + "vista=1")}">
</head>
<body>
  <p><a href="${esc(d.url)}">${esc(d.titulo)}</a></p>
</body>
</html>`;
}

async function datosVistaPrevia(idCrudo) {
    const id = String(idCrudo ?? "").trim();
    if (!/^\d{1,9}$/.test(id)) return GENERAL;
    const p = await leerProducto(id);
    if (!p || !p.nombre) return GENERAL;
    const precio = Number(p.precio);
    const tienePrecio = Number.isFinite(precio) && precio > 0;
    const base = (p.descripcion || "").trim().replace(/\s+/g, " ");
    const descripcion = [tienePrecio ? precioTexto(precio) : "", base || GENERAL.descripcion]
        .filter(Boolean).join(" · ").slice(0, 200);
    const og = FOTOS_OG[p.imagen_principal];
    const imagen = og ? `${SITIO}/${og.src}`
        : p.imagen_principal ? new URL(p.imagen_principal, SITIO + "/").href
        : GENERAL.imagen;
    return {
        titulo: `${p.nombre} | Benev`,
        descripcion,
        imagen,
        ancho: og ? og.ancho : p.imagen_principal ? null : GENERAL.ancho,
        alto: og ? og.alto : p.imagen_principal ? null : GENERAL.alto,
        alt: p.nombre,
        url: `${SITIO}/product.html?id=${id}`,
        precio: tienePrecio ? precio : null
    };
}

module.exports = async (req, res) => {
    const id = req.query && req.query.id;
    const datos = await datosVistaPrevia(Array.isArray(id) ? id[0] : id);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=600, stale-while-revalidate=86400");
    res.setHeader("X-Robots-Tag", "noindex");
    res.statusCode = 200;
    res.end(armarHTML(datos));
};

module.exports.datosVistaPrevia = datosVistaPrevia;
module.exports.armarHTML = armarHTML;
