/*==================================================
BENEV — BOTÓN DE ARREPENTIMIENTO (F6-T3, Res. 424/2020)
Sin cuenta: el cliente completa sus datos, recibe en el
momento un código de solicitud y envía el pedido ya
escrito por WhatsApp o email. No se guarda nada en la web.
==================================================*/
(function () {
    const form = document.getElementById("form-arrepentimiento");
    if (!form) return;
    const msg = form.querySelector(".cuenta-msg");

    function codigoSolicitud() {
        const hoy = new Date();
        const fecha = [hoy.getFullYear() % 100, hoy.getMonth() + 1, hoy.getDate()]
            .map(n => String(n).padStart(2, "0")).join("");
        const azar = Array.from(crypto.getRandomValues(new Uint8Array(3)))
            .map(n => n.toString(16).padStart(2, "0")).join("").toUpperCase();
        return `ARR-${fecha}-${azar}`;
    }

    form.addEventListener("submit", ev => {
        ev.preventDefault();
        const d = Object.fromEntries(new FormData(form));
        const nombre = String(d.nombre || "").trim();
        const contacto = String(d.contacto || "").trim();
        const pedido = String(d.pedido || "").trim();
        if (!nombre || !contacto || !pedido) {
            msg.textContent = "Completá los tres datos para poder identificar tu compra.";
            msg.className = "cuenta-msg is-error";
            return;
        }
        const codigo = codigoSolicitud();
        const texto = [
            "Hola Benev, quiero ejercer mi derecho de arrepentimiento (art. 34, Ley 24.240).",
            "",
            `Código de solicitud: ${codigo}`,
            `Nombre: ${nombre}`,
            `Contacto: ${contacto}`,
            `Compra: ${pedido}`
        ].join("\n");

        document.getElementById("arrepentimiento-codigo").textContent = codigo;
        document.getElementById("arrepentimiento-wa").href =
            `${BENEV_WHATSAPP_URL}?text=${encodeURIComponent(texto)}`;
        document.getElementById("arrepentimiento-mail").href =
            `mailto:oficial.benev@gmail.com?subject=${encodeURIComponent("Arrepentimiento " + codigo)}&body=${encodeURIComponent(texto)}`;
        msg.textContent = "";
        msg.className = "cuenta-msg";
        form.hidden = true;
        const ok = document.getElementById("arrepentimiento-ok");
        ok.hidden = false;
        ok.focus();
    });
})();
