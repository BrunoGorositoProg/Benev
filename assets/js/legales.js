/*==================================================
BENEV — BOTÓN DE ARREPENTIMIENTO (F6-T3, Res. 424/2020)
Sin cuenta: el cliente completa sus datos, recibe en el
momento un código de solicitud y envía el pedido ya
escrito por WhatsApp o email.
F6-T5: la solicitud además queda registrada en Supabase
(el código lo genera el servidor). Si el guardado falla,
el código se genera acá y WhatsApp/email siguen igual.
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

    async function registrar(datos) {
        try {
            if (typeof DB === "undefined" || !DB.registrarArrepentimiento) throw new Error("Sin conexión a la base");
            const codigo = await DB.registrarArrepentimiento(datos);
            if (!/^ARR-\d{6}-[0-9A-F]{6}$/.test(codigo || "")) throw new Error("Respuesta inesperada");
            return { codigo, guardado: true };
        } catch (e) {
            console.error("No se pudo registrar el arrepentimiento:", e);
            return { codigo: codigoSolicitud(), guardado: false };
        }
    }

    let enviando = false;
    form.addEventListener("submit", async ev => {
        ev.preventDefault();
        if (enviando) return;
        const d = Object.fromEntries(new FormData(form));
        const nombre = String(d.nombre || "").trim();
        const contacto = String(d.contacto || "").trim();
        const pedido = String(d.pedido || "").trim();
        if (!nombre || !contacto || !pedido) {
            msg.textContent = "Completá los tres datos para poder identificar tu compra.";
            msg.className = "cuenta-msg is-error";
            return;
        }
        const boton = form.querySelector('button[type="submit"]');
        enviando = true;
        boton.disabled = true;
        msg.textContent = "Registrando tu solicitud…";
        msg.className = "cuenta-msg";
        const { codigo, guardado } = await registrar({ nombre, contacto, pedido });
        enviando = false;
        boton.disabled = false;
        document.getElementById("arrepentimiento-aviso").hidden = guardado;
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
