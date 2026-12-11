class Card {

    constructor(producto) {
        this.producto = producto;
    }

    /* primera: la tarjeta que se ve al entrar carga su foto enseguida (F5-T6) */
    render(primera = false) {
        const p   = this.producto;
        const carga = primera ? `loading="eager" fetchpriority="high"` : `loading="lazy"`;
        const e   = escapeHTML;
        const img2 = p.imagen2 || p.imagen_principal;

        return `
<article class="product-card fade-up">
    <a class="product-card-link" href="product.html?id=${encodeURIComponent(p.id)}">

        <div class="product-image">
            <img class="img-front" src="${e(fotoLiviana(p.imagen_principal, 600))}" srcset="${e(srcsetLiviano(p.imagen_principal))}" sizes="(max-width: 768px) 50vw, 33vw" alt="${e(p.nombre)}" ${carga} decoding="async">
            <img class="img-back"  src="${e(fotoLiviana(img2, 600))}" srcset="${e(srcsetLiviano(img2))}" sizes="(max-width: 768px) 50vw, 33vw" alt="" loading="lazy" decoding="async">
            ${p.nuevo ? `<span class="product-tag">Nuevo</span>` : ""}
            ${p.destacado && !p.nuevo ? `<span class="product-tag">Destacado</span>` : ""}
        </div>

        <div class="product-info">
            <span class="product-category">${e(p.categoria)}</span>
            <div class="product-row">
                <span class="product-name">${e(p.nombre)}</span>
                <span class="product-price">$${Number(p.precio).toLocaleString("es-AR")}</span>
            </div>
            ${p.fit ? `<span class="product-fit">${e(p.fit)}</span>` : ""}
        </div>

    </a>
</article>`; 
    }
}

window.Card = Card;