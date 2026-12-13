/*==================================================
BENEV — MI CUENTA (F6-T2)
Ingreso con email y contraseña, registro, recuperar la
contraseña y los "cartoncitos" (beneficios) del cliente.
Los cartoncitos nuevos llegan dados vuelta y se abren
con una animación; recién ahí se marcan como vistos.
El registro está ABIERTO desde que Supabase envía con el
Gmail de la marca (SMTP propio). Para cerrarlo, poner false:
queda solo para pruebas con cuenta.html?registro.
==================================================*/
const BENEV_REGISTRO_ABIERTO = true;

const registroHabilitado = () =>
    BENEV_REGISTRO_ABIERTO || new URLSearchParams(location.search).has("registro");

/* ── Cartoncito: lo usan Mi cuenta y la vista previa del panel ── */
const CARTONCITO_TIPOS = {
    porcentaje:      { etiqueta: "Descuento",         valor: b => `${Number(b.valor)}% OFF` },
    monto:           { etiqueta: "Descuento",         valor: b => `$${Number(b.valor).toLocaleString("es-AR")} OFF` },
    acceso_preventa: { etiqueta: "Acceso anticipado", valor: () => "Preventa" }
};

function estadoCartoncito(b) {
    if (b.usado) return "usado";
    if (b.vence && new Date(b.vence) < new Date()) return "vencido";
    return "disponible";
}

function renderCartoncito(b, { oculto = false, conAccion = true } = {}) {
    const e = escapeHTML;
    const tipo = CARTONCITO_TIPOS[b.tipo] || CARTONCITO_TIPOS.monto;
    const estado = estadoCartoncito(b);
    const logo = b.tipo === "monto" ? "assets/img/BenevSinFondo.png" : "assets/img/BenevSinFondoBlanco.png";
    const vence = b.vence ? new Date(b.vence).toLocaleDateString("es-AR") : "";
    const usable = conAccion && b.codigo && estado === "disponible";
    return `
<article class="cartoncito cartoncito--${e(b.tipo)} is-${estado}${oculto ? " is-oculto" : ""}"
         ${oculto ? `tabindex="0" role="button" aria-label="Tenés un regalo de Benev. Tocá para abrirlo."` : ""}>
    <div class="cartoncito-giro">
        <div class="cartoncito-cara cartoncito-frente">
            <div class="cartoncito-top">
                <img src="${logo}" alt="Benev" width="90" height="28">
                <span>${tipo.etiqueta}</span>
            </div>
            <strong class="cartoncito-valor">${e(tipo.valor(b))}</strong>
            ${b.mensaje ? `<p class="cartoncito-mensaje">${e(b.mensaje)}</p>` : ""}
            <div class="cartoncito-pie">
                ${b.codigo ? `<span>Código <b>${e(b.codigo)}</b></span>` : `<span>Entrás antes con tu cuenta</span>`}
                ${vence ? `<span>Vence ${e(vence)}</span>` : ""}
            </div>
            ${estado !== "disponible" ? `<span class="cartoncito-sello">${estado === "usado" ? "Usado" : "Vencido"}</span>` : ""}
        </div>
        <div class="cartoncito-cara cartoncito-dorso" aria-hidden="true">
            <img src="assets/img/BenevSinFondoBlanco.png" alt="" width="120" height="38">
            <strong>Tenés un regalo</strong>
            <span>Tocá para abrirlo</span>
        </div>
    </div>
    ${usable ? `<button type="button" class="cartoncito-usar" data-codigo="${e(b.codigo)}">Usar en mi pedido</button>` : ""}
</article>`;
}

/* ── Mensajes de error de Supabase Auth, en castellano ── */
function textoErrorCuenta(error) {
    const m = `${error?.code || ""} ${error?.message || ""}`.toLowerCase();
    if (m.includes("invalid login") || m.includes("invalid_credentials")) return "Email o contraseña incorrectos.";
    if (m.includes("not confirmed")) return "Confirmá tu email: te mandamos un link cuando creaste la cuenta.";
    if (m.includes("already registered") || m.includes("user_already_exists")) return "Ya hay una cuenta con ese email. Probá ingresar.";
    if (m.includes("not_authorized") || m.includes("not authorized")) return "Todavía no podemos enviar emails a esa dirección. Escribinos por WhatsApp.";
    if (m.includes("rate") || m.includes("429")) return "Demasiados intentos. Esperá unos minutos y probá de nuevo.";
    if (m.includes("password") && m.includes("6")) return "La contraseña es muy corta.";
    if (m.includes("fetch") || m.includes("network")) return "No pudimos conectarnos. Revisá tu conexión.";
    return "Algo salió mal. Probá de nuevo en un momento.";
}

const Cuenta = {
    raiz: null,

    async iniciar() {
        this.raiz = document.getElementById("cuenta-app");
        if (!this.raiz) return;
        /* llega desde el link de "olvidé mi contraseña" */
        if (location.hash.includes("type=recovery")) {
            supabaseClient.auth.onAuthStateChange(evento => {
                if (evento === "PASSWORD_RECOVERY") this.vistaNuevaClave();
            });
            return;
        }
        let sesion = null;
        try { sesion = await DB.sesion(); } catch (e) { console.error(e); }
        if (sesion) await this.vistaPerfil(sesion);
        else this.vistaIngreso("ingresar");
    },

    mensaje(texto, tipo = "") {
        const p = this.raiz.querySelector(".cuenta-msg");
        if (!p) return;
        p.textContent = texto || "";
        p.className = "cuenta-msg" + (tipo ? " is-" + tipo : "");
    },

    vistaIngreso(modo) {
        const registro = modo === "registro" && registroHabilitado();
        this.raiz.innerHTML = `
<section class="cuenta-acceso">
    <span class="label">Benev</span>
    <h1>${registro ? "Crear cuenta" : "Mi cuenta"}</h1>
    <p class="cuenta-intro">Tu cuenta guarda tus cartoncitos: descuentos y accesos anticipados que te damos después de cada compra.</p>
    ${registroHabilitado() ? `
    <div class="cuenta-tabs">
        <button type="button" data-modo="ingresar" class="${registro ? "" : "active"}" aria-pressed="${!registro}">Ingresar</button>
        <button type="button" data-modo="registro" class="${registro ? "active" : ""}" aria-pressed="${registro}">Crear cuenta</button>
    </div>` : ""}
    <form id="form-cuenta" class="cuenta-form" novalidate>
        ${registro ? `
        <label>Nombre<input name="nombre" type="text" autocomplete="given-name" maxlength="80" required></label>` : ""}
        <label>Email<input name="email" type="email" autocomplete="email" required></label>
        <label>Contraseña<input name="password" type="password" autocomplete="${registro ? "new-password" : "current-password"}" minlength="8" required></label>
        <button type="submit" class="btn-primary">${registro ? "Crear cuenta" : "Ingresar"}</button>
        ${registro ? `<p class="cuenta-legal">Al crear tu cuenta aceptás los <a href="legales.html#terminos">términos</a> y la <a href="legales.html#privacidad">política de privacidad</a>.</p>` : `<button type="button" class="cuenta-link" id="olvide">Olvidé mi contraseña</button>`}
        <p class="cuenta-msg" role="status" aria-live="polite"></p>
    </form>
    ${registroHabilitado() ? "" : `<p class="cuenta-nota">Las cuentas abren muy pronto. Si ya compraste, te avisamos por WhatsApp.</p>`}
</section>`;

        this.raiz.querySelectorAll(".cuenta-tabs button").forEach(b =>
            b.addEventListener("click", () => this.vistaIngreso(b.dataset.modo)));

        const form = this.raiz.querySelector("#form-cuenta");
        form.addEventListener("submit", async ev => {
            ev.preventDefault();
            const datos = Object.fromEntries(new FormData(form));
            const email = String(datos.email || "").trim();
            const password = String(datos.password || "");
            const nombre = String(datos.nombre || "").trim();
            if (!email.includes("@")) return this.mensaje("Escribí un email válido.", "error");
            if (password.length < 8) return this.mensaje("La contraseña tiene que tener al menos 8 caracteres.", "error");
            if (registro && !nombre) return this.mensaje("Escribí tu nombre.", "error");
            const boton = form.querySelector('button[type="submit"]');
            boton.disabled = true;
            this.mensaje(registro ? "Creando tu cuenta…" : "Ingresando…");
            try {
                if (registro) {
                    const r = await DB.registrar(email, password, nombre);
                    if (r.session) return this.vistaPerfil(r.session);
                    /* email ya registrado: Supabase no avisa ni manda mail, devuelve el usuario sin identidades */
                    if (r.user && Array.isArray(r.user.identities) && r.user.identities.length === 0) {
                        this.mensaje("Ese email ya tiene cuenta. Ingresá o usá \"Olvidé mi contraseña\".", "error");
                        boton.disabled = false;
                        return;
                    }
                    this.mensaje("Te mandamos un email para confirmar tu cuenta. Abrí el link y volvé a ingresar.", "ok");
                } else {
                    const s = await DB.ingresar(email, password);
                    return this.vistaPerfil(s);
                }
            } catch (e) {
                console.error(e);
                this.mensaje(textoErrorCuenta(e), "error");
            }
            boton.disabled = false;
        });

        this.raiz.querySelector("#olvide")?.addEventListener("click", async () => {
            const email = String(new FormData(form).get("email") || "").trim();
            if (!email.includes("@")) return this.mensaje("Escribí tu email y tocá de nuevo \"Olvidé mi contraseña\".", "error");
            try {
                await DB.recuperarClave(email);
                this.mensaje("Si ese email tiene cuenta, te llega un link para crear una contraseña nueva.", "ok");
            } catch (e) {
                console.error(e);
                this.mensaje(textoErrorCuenta(e), "error");
            }
        });
    },

    vistaNuevaClave() {
        this.raiz.innerHTML = `
<section class="cuenta-acceso">
    <span class="label">Mi cuenta</span>
    <h1>Contraseña nueva</h1>
    <form id="form-clave" class="cuenta-form" novalidate>
        <label>Contraseña nueva<input name="password" type="password" autocomplete="new-password" minlength="8" required></label>
        <button type="submit" class="btn-primary">Guardar</button>
        <p class="cuenta-msg" role="status" aria-live="polite"></p>
    </form>
</section>`;
        const form = this.raiz.querySelector("#form-clave");
        form.addEventListener("submit", async ev => {
            ev.preventDefault();
            const password = String(new FormData(form).get("password") || "");
            if (password.length < 8) return this.mensaje("La contraseña tiene que tener al menos 8 caracteres.", "error");
            try {
                await DB.cambiarClave(password);
                history.replaceState(null, "", "cuenta.html");
                this.vistaPerfil(await DB.sesion());
            } catch (e) {
                console.error(e);
                this.mensaje(textoErrorCuenta(e), "error");
            }
        });
    },

    async vistaPerfil(sesion) {
        const usuario = sesion.user;
        let perfil = null, beneficios = [], fallo = false;
        try {
            [perfil, beneficios] = await Promise.all([DB.miPerfil(usuario.id), DB.misBeneficios()]);
        } catch (e) {
            console.error(e);
            fallo = true;
        }
        const nombre = perfil?.nombre || usuario.user_metadata?.nombre || "";
        const nuevos = beneficios.filter(b => !b.visto);

        this.raiz.innerHTML = `
<section class="cuenta-perfil">
    <div class="cuenta-cabecera">
        <div>
            <span class="label">Mi cuenta</span>
            <h1>Hola${nombre ? ", " + escapeHTML(nombre) : ""}</h1>
            <p class="cuenta-email">${escapeHTML(usuario.email || "")}</p>
        </div>
        <div class="cuenta-acciones">
            ${perfil?.es_admin ? `<a href="admin.html" class="btn-outline">Panel</a>` : ""}
            <button type="button" class="btn-outline" id="salir">Salir</button>
        </div>
    </div>
    <h2 class="cuenta-subtitulo">Tus cartoncitos</h2>
    ${fallo ? `<p class="cuenta-vacio">No pudimos cargar tus cartoncitos. Recargá la página para intentar de nuevo.</p>` :
      beneficios.length ? `<div class="cartoncitos">${beneficios.map(b => renderCartoncito(b, { oculto: !b.visto })).join("")}</div>` :
      `<p class="cuenta-vacio">Todavía no tenés cartoncitos. Después de tu compra te dejamos uno acá.</p>`}
</section>`;

        this.raiz.querySelector("#salir").addEventListener("click", async () => {
            await DB.salir();
            this.vistaIngreso("ingresar");
        });

        this.raiz.querySelectorAll(".cartoncito-usar").forEach(boton => boton.addEventListener("click", async () => {
            if (typeof cart === "undefined") return;
            cart.open();
            await cart.aplicarCupon(boton.dataset.codigo);
        }));

        /* revelar los nuevos: se dan vuelta al tocarlos (o solos, uno tras otro) */
        if (nuevos.length) {
            const ocultos = [...this.raiz.querySelectorAll(".cartoncito.is-oculto")];
            let marcados = false;
            const abrir = carta => {
                if (!carta.classList.contains("is-oculto")) return;
                carta.classList.remove("is-oculto");
                carta.removeAttribute("role");
                carta.removeAttribute("tabindex");
                carta.removeAttribute("aria-label");
                if (!marcados) {
                    marcados = true;
                    DB.marcarBeneficiosVistos().catch(e => console.error(e));
                }
            };
            ocultos.forEach(carta => {
                carta.addEventListener("click", () => abrir(carta));
                carta.addEventListener("keydown", ev => {
                    if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); abrir(carta); }
                });
            });
            ocultos.forEach((carta, i) => setTimeout(() => abrir(carta), 1600 + i * 700));
        }
    }
};

document.addEventListener("DOMContentLoaded", () => { Cuenta.iniciar(); });
