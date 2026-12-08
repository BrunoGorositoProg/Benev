class Card {

    constructor(producto) {
        this.producto = producto;
    }

    render() {
        const p   = this.producto;
        const e   = escapeHTML;
        const img2 = p.imagen2 || p.imagen_principal;

        return `
<article class="product-card fade-up">
    <a class="product-card-link" href="product.html?id=${encodeURIComponent(p.id)}">

        <div class="product-image">
            <img class="img-front" src="${e(p.imagen_principal)}" alt="${e(p.nombre)}" loading="lazy">
            <img class="img-back"  src="${e(img2)}"               alt="${e(p.nombre)}" loading="lazy">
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