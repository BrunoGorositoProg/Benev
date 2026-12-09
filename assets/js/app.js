/*==================================================
BENEV
APP
==================================================*/

document.addEventListener("DOMContentLoaded", async () => {

    try {

        await iniciarAplicacion();

    } catch (error) {

        console.error(error);

    }

});

async function iniciarAplicacion() {

    iniciarComponentes();

    iniciarAnimaciones();

    await cargarDatos();

}

function iniciarComponentes() {

    if (typeof Navbar !== "undefined") {

        new Navbar();

    }

    if (typeof Footer !== "undefined") {

        new Footer();

    }

}

async function cargarDatos() {

    if (typeof cargarProductos === "function") {

        await cargarProductos();

    }

    if (typeof cargarProducto === "function") {

        await cargarProducto();

    }

} 

function iniciarAnimaciones() {

    if (typeof Animation !== "undefined") {

        Animation.init();

    }
    if (typeof Lookbook !== "undefined") {
        Lookbook.init();
    }

}

/*==================================================
ENTRADA DE MARCA EN LA APP INSTALADA (F4-T2)
Solo al abrir Benev desde el acceso directo del celular,
una vez por sesión. Sin animaciones si el usuario las
tiene reducidas. En el navegador común no aparece.
==================================================*/
function esAppInstalada() {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

(function entradaDeMarca() {
    try {
        if (!esAppInstalada() || sessionStorage.getItem("benev-intro")) return;
        sessionStorage.setItem("benev-intro", "1");
    } catch (e) { return; }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const intro = document.createElement("div");
    intro.className = "app-intro";
    intro.setAttribute("aria-hidden", "true");
    intro.innerHTML = `<img src="assets/img/BenevSinFondoBlanco.png" alt=""><span>Hecho en Rafaela</span>`;
    document.body.appendChild(intro);
    setTimeout(() => intro.classList.add("is-saliendo"), 1100);
    setTimeout(() => intro.remove(), 1700);
})();

/*==================================================
AVISO DE REGALO (F6-T2)
Si el cliente tiene la sesión iniciada y le dimos un
cartoncito que todavía no abrió, se lo avisamos en
cualquier página (menos en Mi cuenta, donde se abre).
Sin sesión no se consulta nada.
==================================================*/
(async function avisoDeRegalo() {
    if (typeof DB === "undefined" || typeof DB.sesion !== "function") return;
    if (["cuenta", "admin"].includes(document.body.dataset.page)) return;
    let nuevos = 0;
    try {
        if (!(await DB.sesion())) return;
        nuevos = (await DB.misBeneficios()).filter(b => !b.visto).length;
    } catch (e) { console.error(e); return; }
    if (!nuevos) return;
    const aviso = document.createElement("div");
    aviso.className = "aviso-regalo";
    aviso.setAttribute("role", "status");
    aviso.innerHTML = `
        <div>
            <strong>Tenés ${nuevos === 1 ? "un regalo" : nuevos + " regalos"} de Benev</strong>
            <span>Te dejamos ${nuevos === 1 ? "un cartoncito" : "cartoncitos"} en tu cuenta.</span>
        </div>
        <a href="cuenta.html" class="aviso-regalo-abrir">Abrir</a>
        <button type="button" class="aviso-regalo-cerrar" aria-label="Cerrar aviso"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>`;
    document.body.appendChild(aviso);
    requestAnimationFrame(() => aviso.classList.add("is-visible"));
    aviso.querySelector(".aviso-regalo-cerrar").addEventListener("click", () => aviso.remove());
})();
