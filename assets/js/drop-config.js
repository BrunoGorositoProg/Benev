/*==================================================
BENEV — CONFIGURACIÓN DEL DROP / PREVENTA (F3-T3, F4-T3)
Un solo lugar para el lanzamiento en curso. Lo leen la página
Drop (drop.js) y el destacado de la Home.
Nada se inventa: si un dato falta, su bloque no se muestra.
- tipo: "drop" o "preventa".
- fecha: solo si hay una fecha REAL de apertura (ISO, hora de
  Argentina). Sin fecha no hay cuenta regresiva.
  En una preventa con fecha, antes de esa hora el público ve
  solo el anuncio y la cuenta regresiva (sin productos).
- fechaAnticipada (F6-T6, solo preventa): desde cuándo entran
  quienes tienen el cartoncito "acceso_preventa" (ej. 24 h antes
  de fecha). Vacía = sin acceso anticipado. Es un control del
  lado del navegador: oculta y frena el pedido, pero no es una
  barrera de seguridad (los datos del catálogo son públicos).
- productos: ids reales de Supabase (tabla productos), con
  fotos reales. Nunca mockups como si fueran la prenda.
- acento: color propio del lanzamiento.
- Preventa: se paga el total al confirmar por WhatsApp.
  limitePorPersona y entrega son datos reales o quedan vacíos.
Mientras activo sea false, la página muestra "Próximo drop",
no se indexa y la Home no muestra el destacado.
==================================================*/
const BENEV_DROP = {
    activo:     false,
    tipo:       "preventa",    // "drop" o "preventa"
    numero:     "",            // ej. "002" (solo drops)
    nombre:     "",            // ej. "Summer Season"
    frase:      "",
    manifiesto: "",
    acento:     "#14213d",     // azul noche Benev por defecto
    fecha:      null,          // ej. "2027-01-10T20:00:00-03:00"
    fechaAnticipada: null,     // preventa: ej. "2027-01-09T20:00:00-03:00" (24 h antes)
    imagen:     "",            // foto real de campaña (ruta en assets/img)
    productos:  [],            // ej. [3, 4, 5, 6]
    limitePorPersona: null,    // preventa: ej. 2 (unidades por persona)
    entrega:    ""             // preventa: ej. "segunda quincena de enero"
};

function etiquetaDrop(drop = BENEV_DROP) {
    if (drop.tipo === "preventa") return "Preventa";
    return drop.numero ? `Drop ${drop.numero}` : "Drop";
}

/* Condiciones de la preventa: solo las que tienen datos reales */
function condicionesPreventa(drop = BENEV_DROP) {
    if (drop.tipo !== "preventa") return [];
    const lista = ["Se abona el total al confirmar el pedido por WhatsApp."];
    const n = Number(drop.limitePorPersona);
    if (Number.isInteger(n) && n > 0) lista.push(`Hasta ${n} ${n === 1 ? "unidad" : "unidades"} por persona.`);
    if (drop.entrega) lista.push(`Entrega estimada: ${drop.entrega}.`);
    return lista;
}

/* ── F6-T6: ACCESO ANTICIPADO A LA PREVENTA ─────────────────
   "sin-preventa": no hay preventa activa · "abierta": abierta a todos
   "anticipada": solo para quienes tienen el cartoncito · "cerrada": todavía no abre */
function estadoPreventa(drop = BENEV_DROP, ahora = Date.now()) {
    if (!drop.activo || drop.tipo !== "preventa") return "sin-preventa";
    const publica = new Date(drop.fecha).getTime();
    if (!drop.fecha || !Number.isFinite(publica) || ahora >= publica) return "abierta";
    const anticipada = new Date(drop.fechaAnticipada).getTime();
    if (drop.fechaAnticipada && Number.isFinite(anticipada) && ahora >= anticipada) return "anticipada";
    return "cerrada";
}

function esProductoPreventa(id, drop = BENEV_DROP) {
    return estadoPreventa(drop) !== "sin-preventa" && Array.isArray(drop.productos) && drop.productos.includes(Number(id));
}

/* { email } si hay sesión con un cartoncito acceso_preventa vigente; null si no.
   Se consulta una vez por página y solo si hay sesión. */
let accesoAnticipadoPromesa = null, accesoAnticipadoValor;
function accesoAnticipado() {
    if (!accesoAnticipadoPromesa) accesoAnticipadoPromesa = (async () => {
        if (typeof DB === "undefined" || typeof DB.sesion !== "function") return null;
        try {
            const sesion = await DB.sesion();
            if (!sesion) return null;
            const ok = (await DB.misBeneficios()).some(b =>
                b.tipo === "acceso_preventa" && !(b.vence && new Date(b.vence) < new Date()));
            return ok ? { email: sesion.user?.email || "" } : null;
        } catch (e) { console.error(e); return null; }
    })().then(v => (accesoAnticipadoValor = v));
    return accesoAnticipadoPromesa;
}
/* Valor ya resuelto (undefined mientras se consulta): lo usa el carrito, que no puede esperar */
const accesoAnticipadoGuardado = () => accesoAnticipadoValor;

/* ¿Este visitante puede ver y pedir la preventa ahora? */
async function preventaVisible(drop = BENEV_DROP) {
    const estado = estadoPreventa(drop);
    if (estado === "abierta" || estado === "sin-preventa") return true;
    if (estado === "anticipada") return !!(await accesoAnticipado());
    return false;
}

/* Tienda, Home y relacionados: sin acceso, los productos de la preventa no se listan */
async function quitarPreventaOculta(lista, drop = BENEV_DROP) {
    if (!Array.isArray(lista) || estadoPreventa(drop) === "sin-preventa" || await preventaVisible(drop)) return lista;
    return lista.filter(p => !esProductoPreventa(p.id, drop));
}

function textoFechaPreventa(fecha) {
    const d = new Date(fecha);
    if (!Number.isFinite(d.getTime())) return "";
    const zona = "America/Argentina/Buenos_Aires";
    const dia = d.toLocaleDateString("es-AR", { day: "numeric", month: "long", timeZone: zona });
    const hora = d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: zona });
    return `${dia} a las ${hora} h`;
}

/* Destacado en la Home: solo con un lanzamiento activo */
function pintarDestacadoDrop(drop = BENEV_DROP) {
    const bloque = document.getElementById("drop-destacado");
    if (!bloque || !drop.activo || !drop.nombre) return;
    const acento = drop.acento || "#14213d";
    bloque.style.setProperty("--drop-acento", acento);
    if (typeof colorTextoSobre === "function") bloque.style.setProperty("--drop-texto", colorTextoSobre(acento));
    bloque.querySelector(".drop-destacado-etiqueta").textContent = etiquetaDrop(drop);
    bloque.querySelector("h2").textContent = drop.nombre;
    const frase = bloque.querySelector(".drop-destacado-frase");
    frase.textContent = drop.frase || "";
    frase.hidden = !drop.frase;
    const cta = bloque.querySelector("a");
    cta.textContent = drop.tipo === "preventa" ? "Ver la preventa" : "Ver el drop";
    bloque.hidden = false;
}

/* Texto blanco o negro según lo claro que sea el acento (contraste legible) */
function colorTextoSobre(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
    if (!m) return "#fff";
    const [r, g, b] = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16) / 255)
        .map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    const luz = .2126 * r + .7152 * g + .0722 * b;
    return luz > .32 ? "#0e0e0e" : "#fff";
}

document.addEventListener("DOMContentLoaded", () => {
    pintarDestacadoDrop();
    /* F6-T6: durante el acceso anticipado se consulta ya, así el carrito lo tiene al enviar */
    if (estadoPreventa() === "anticipada") accesoAnticipado();
    /* F6-T1: el carrito se dibuja antes de que exista BENEV_DROP; con un cupón aplicado,
       se recalcula para excluir la preventa si el cupón no la incluye */
    if (typeof cart !== "undefined" && cart.cupon) cart.render();
});
