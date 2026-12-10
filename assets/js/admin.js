/*==================================================
BENEV — PANEL (F6-T2)
Buscar un cliente y darle un cartoncito después de
validar su compra por WhatsApp. Todo se verifica en el
servidor (Supabase): si no sos admin, nada funciona.
==================================================*/
const Panel = {
    raiz: null,
    cliente: null,

    async iniciar() {
        this.raiz = document.getElementById("admin-app");
        if (!this.raiz) return;
        let sesion = null, perfil = null;
        try {
            sesion = await DB.sesion();
            if (sesion) perfil = await DB.miPerfil(sesion.user.id);
        } catch (e) { console.error(e); }
        if (!sesion) {
            this.raiz.innerHTML = `<section class="cuenta-acceso"><h1>Panel</h1><p class="cuenta-intro">Ingresá con tu cuenta de administrador.</p><a class="btn-primary" href="cuenta.html">Ingresar</a></section>`;
            return;
        }
        if (!perfil?.es_admin) {
            this.raiz.innerHTML = `<section class="cuenta-acceso"><h1>Panel</h1><p class="cuenta-intro">Tu cuenta no tiene acceso al panel.</p><a class="btn-outline" href="cuenta.html">Volver a mi cuenta</a></section>`;
            return;
        }
        this.render();
    },

    render() {
        this.raiz.innerHTML = `
<section class="panel">
    <div class="cuenta-cabecera">
        <div><span class="label">Benev</span><h1>Panel</h1></div>
        <div class="cuenta-acciones"><a class="btn-outline" href="cuenta.html">Mi cuenta</a></div>
    </div>

    <div class="panel-grid">
        <div class="panel-bloque">
            <h2 class="cuenta-subtitulo">1. Elegí el cliente</h2>
            <form id="panel-buscar" class="cuenta-form panel-buscar" novalidate>
                <label>Email o nombre<input name="texto" type="search" autocomplete="off" minlength="2"></label>
                <button type="submit" class="btn-primary">Buscar</button>
            </form>
            <ul class="panel-resultados" id="panel-resultados"></ul>
            <p class="panel-elegido" id="panel-elegido">Ningún cliente elegido.</p>
        </div>

        <div class="panel-bloque">
            <h2 class="cuenta-subtitulo">2. Armá el cartoncito</h2>
            <form id="panel-dar" class="cuenta-form" novalidate>
                <label>Tipo
                    <select name="tipo">
                        <option value="porcentaje">Descuento en %</option>
                        <option value="monto">Descuento en $</option>
                        <option value="acceso_preventa">Acceso anticipado a la preventa</option>
                    </select>
                </label>
                <label class="panel-valor">Valor<input name="valor" type="number" min="1" step="1" inputmode="numeric"></label>
                <label>Vence (opcional)<input name="vence" type="date"></label>
                <label class="panel-check panel-preventa"><input name="preventa" type="checkbox"> También vale en la preventa</label>
                <label>Mensaje (opcional)<input name="mensaje" type="text" maxlength="200" placeholder="Gracias por tu compra"></label>
                <div class="panel-preview" id="panel-preview"></div>
                <button type="submit" class="btn-primary">Dar cartoncito</button>
                <p class="cuenta-msg" role="status" aria-live="polite"></p>
            </form>
        </div>
    </div>

    <h2 class="cuenta-subtitulo">Últimos cartoncitos</h2>
    <div class="panel-tabla-wrap"><table class="panel-tabla" id="panel-recientes"></table></div>

    <h2 class="cuenta-subtitulo">Solicitudes de arrepentimiento</h2>
    <div class="panel-tabla-wrap"><table class="panel-tabla" id="panel-arrepentimientos"></table></div>
</section>`;

        const buscar = this.raiz.querySelector("#panel-buscar");
        buscar.addEventListener("submit", ev => { ev.preventDefault(); this.buscar(new FormData(buscar).get("texto")); });

        const dar = this.raiz.querySelector("#panel-dar");
        dar.addEventListener("input", () => this.preview());
        dar.addEventListener("change", () => this.preview());
        dar.addEventListener("submit", ev => { ev.preventDefault(); this.dar(); });
        this.preview();
        this.recientes();
        this.arrepentimientos();
    },

    datos() {
        const f = new FormData(this.raiz.querySelector("#panel-dar"));
        const tipo = f.get("tipo");
        const vence = f.get("vence");
        return {
            usuario: this.cliente?.id || null,
            tipo,
            valor: tipo === "acceso_preventa" ? null : Number(f.get("valor")),
            aplicaPreventa: tipo !== "acceso_preventa" && f.get("preventa") === "on",
            /* vence al final de ese día, hora de Argentina */
            vence: vence ? new Date(`${vence}T23:59:59-03:00`).toISOString() : null,
            mensaje: String(f.get("mensaje") || "").trim()
        };
    },

    preview() {
        const d = this.datos();
        const esAcceso = d.tipo === "acceso_preventa";
        this.raiz.querySelector(".panel-valor").hidden = esAcceso;
        this.raiz.querySelector(".panel-preventa").hidden = esAcceso;
        this.raiz.querySelector("#panel-preview").innerHTML = renderCartoncito({
            tipo: d.tipo, valor: d.valor || (d.tipo === "porcentaje" ? 10 : 5000),
            codigo: esAcceso ? null : "BNV-XXXXXXXX", mensaje: d.mensaje, vence: d.vence
        }, { conAccion: false });
    },

    async buscar(texto) {
        const lista = this.raiz.querySelector("#panel-resultados");
        texto = String(texto || "").trim();
        if (texto.length < 2) { lista.innerHTML = `<li class="panel-nada">Escribí al menos 2 letras.</li>`; return; }
        lista.innerHTML = `<li class="panel-nada">Buscando…</li>`;
        try {
            const clientes = await DB.adminBuscarClientes(texto);
            if (!clientes.length) { lista.innerHTML = `<li class="panel-nada">No hay clientes con "${escapeHTML(texto)}".</li>`; return; }
            lista.innerHTML = clientes.map((c, i) => `
                <li><button type="button" data-i="${i}">
                    <strong>${escapeHTML(c.nombre || "Sin nombre")}</strong>
                    <span>${escapeHTML(c.email)}</span>
                </button></li>`).join("");
            lista.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
                this.cliente = clientes[Number(b.dataset.i)];
                lista.querySelectorAll("button").forEach(x => x.classList.toggle("active", x === b));
                this.raiz.querySelector("#panel-elegido").textContent =
                    `Cliente: ${this.cliente.nombre || "Sin nombre"} (${this.cliente.email})`;
            }));
        } catch (e) {
            console.error(e);
            lista.innerHTML = `<li class="panel-nada">No se pudo buscar. Probá de nuevo.</li>`;
        }
    },

    async dar() {
        const form = this.raiz.querySelector("#panel-dar");
        const msg = t => { form.querySelector(".cuenta-msg").textContent = t; };
        const d = this.datos();
        if (!d.usuario) return msg("Primero elegí un cliente.");
        if (d.tipo !== "acceso_preventa" && !(d.valor > 0)) return msg("Escribí el valor del descuento.");
        if (d.tipo === "porcentaje" && d.valor > 100) return msg("El porcentaje no puede pasar de 100.");
        const boton = form.querySelector('button[type="submit"]');
        boton.disabled = true;
        msg("Guardando…");
        try {
            const codigo = await DB.adminDarBeneficio(d);
            msg(d.tipo === "acceso_preventa"
                ? `Listo: ${this.cliente.email} tiene acceso anticipado. Lo va a ver al entrar.`
                : `Listo: cartoncito ${codigo} para ${this.cliente.email}. Lo va a ver al entrar.`);
            this.recientes();
        } catch (e) {
            console.error(e);
            msg("No se pudo dar el cartoncito. Probá de nuevo.");
        }
        boton.disabled = false;
    },

    async recientes() {
        const tabla = this.raiz.querySelector("#panel-recientes");
        try {
            const filas = await DB.adminBeneficiosRecientes();
            const tipo = f => f.tipo === "acceso_preventa" ? "Acceso preventa"
                : f.tipo === "porcentaje" ? `${Number(f.valor)}%` : `$${Number(f.valor).toLocaleString("es-AR")}`;
            tabla.innerHTML = `<thead><tr><th>Fecha</th><th>Cliente</th><th>Cartoncito</th><th>Código</th><th>Estado</th></tr></thead><tbody>` +
                (filas.length ? filas.map(f => `<tr>
                    <td>${new Date(f.creado_en).toLocaleDateString("es-AR")}</td>
                    <td>${escapeHTML(f.nombre || "")}<br><small>${escapeHTML(f.email)}</small></td>
                    <td>${escapeHTML(tipo(f))}</td>
                    <td>${escapeHTML(f.codigo || "—")}</td>
                    <td>${f.usado ? "Usado" : f.visto ? "Visto" : "Sin abrir"}</td></tr>`).join("")
                  : `<tr><td colspan="5">Todavía no diste cartoncitos.</td></tr>`) + `</tbody>`;
        } catch (e) {
            console.error(e);
            tabla.innerHTML = `<tbody><tr><td>No se pudo cargar la lista.</td></tr></tbody>`;
        }
    },

    /* F6-T5: solicitudes del botón de arrepentimiento (legales.html). */
    async arrepentimientos() {
        const tabla = this.raiz.querySelector("#panel-arrepentimientos");
        try {
            const filas = await DB.adminArrepentimientosRecientes();
            tabla.innerHTML = `<thead><tr><th>Fecha</th><th>Código</th><th>Cliente</th><th>Compra</th><th>Atendida</th></tr></thead><tbody>` +
                (filas.length ? filas.map(f => `<tr>
                    <td>${new Date(f.creado_en).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}</td>
                    <td class="panel-nowrap">${escapeHTML(f.codigo)}</td>
                    <td>${escapeHTML(f.nombre)}<br><small>${escapeHTML(f.contacto)}</small></td>
                    <td>${escapeHTML(f.pedido)}${f.motivo ? `<br><small>${escapeHTML(f.motivo)}</small>` : ""}</td>
                    <td><label class="panel-check"><input type="checkbox" data-codigo="${escapeHTML(f.codigo)}" ${f.atendido ? "checked" : ""}
                        aria-label="Marcar ${escapeHTML(f.codigo)} como atendida"></label></td></tr>`).join("")
                  : `<tr><td colspan="5">No hay solicitudes de arrepentimiento.</td></tr>`) + `</tbody>`;
            tabla.querySelectorAll("input[data-codigo]").forEach(c => c.addEventListener("change", async () => {
                c.disabled = true;
                try {
                    await DB.adminMarcarArrepentimiento(c.dataset.codigo, c.checked);
                } catch (e) {
                    console.error(e);
                    c.checked = !c.checked;
                    alert("No se pudo guardar el cambio. Probá de nuevo.");
                }
                c.disabled = false;
            }));
        } catch (e) {
            console.error(e);
            tabla.innerHTML = `<tbody><tr><td>No se pudo cargar la lista.</td></tr></tbody>`;
        }
    }
};

document.addEventListener("DOMContentLoaded", () => { Panel.iniciar(); });
