/*==================================================
BENEV — ESTADÍSTICAS DE VISITAS (Google Analytics 4)
Solo cuenta visitas y páginas vistas. Sin señales de Google
ni personalización de anuncios. Se carga únicamente en el
sitio publicado (no en pruebas locales ni vistas previas).
Si BENEV_GA_ID queda vacío, no se carga nada.
==================================================*/
const BENEV_GA_ID = "G-1SC4K93ZW1";

(function () {
    if (!BENEV_GA_ID || location.hostname !== "benevoficial.vercel.app") return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", BENEV_GA_ID, {
        allow_google_signals: false,
        allow_ad_personalization_signals: false
    });
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(BENEV_GA_ID);
    document.head.appendChild(s);
})();
