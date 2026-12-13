/*==================================================
BENEV — DESVÍO DE ROBOTS DE VISTA PREVIA (F6-T11)
Routing Middleware de Vercel: corre ANTES de servir archivos,
solo en /product.html. Un rewrite de vercel.json no sirve acá
porque Vercel entrega product.html (archivo existente) antes de
mirar los rewrites.

- Robot de vista previa (WhatsApp, Facebook/Instagram, X, Telegram…):
  recibe la respuesta de /api/vista-previa con el nombre, precio
  y foto de la prenda.
- Personas, el navegador interno de Instagram y Google: siguen de
  largo y reciben product.html como siempre.
- Si algo falla, sigue de largo (vista previa general de Benev).
Sin dependencias.
==================================================*/
export const config = { matcher: "/product.html" };

const ROBOTS = /WhatsApp|facebookexternalhit|Facebot|meta-externalagent|Twitterbot|TelegramBot|Slackbot|Discordbot|LinkedInBot|Pinterestbot|SkypeUriPreview/i;

/* Equivale a next() de @vercel/functions: dejar pasar el pedido. */
const seguir = () => new Response(null, { headers: { "x-middleware-next": "1" } });

export default async function middleware(request) {
    try {
        const ua = request.headers.get("user-agent") || "";
        const url = new URL(request.url);
        if (!ROBOTS.test(ua) || url.searchParams.has("vista")) return seguir();
        const destino = new URL("/api/vista-previa", url.origin);
        const id = url.searchParams.get("id");
        if (id) destino.searchParams.set("id", id);
        const r = await fetch(destino, { headers: { "user-agent": ua } });
        if (!r.ok) return seguir();
        return new Response(await r.text(), {
            status: 200,
            headers: {
                "content-type": "text/html; charset=utf-8",
                /* nunca cachear bajo /product.html: las personas comparten esa URL */
                "cache-control": "private, no-store",
                "x-robots-tag": "noindex"
            }
        });
    } catch (e) {
        return seguir();
    }
}
