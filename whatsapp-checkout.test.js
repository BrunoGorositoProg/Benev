/* ============================================================
   BENEV — Pruebas del pedido por WhatsApp (Node puro, DOM simulado)
   Uso:  node whatsapp-checkout.test.js <carpeta-del-repo>
   Carga components/footer.js y assets/js/cart.js en un contexto
   aislado. No reemplaza probar en un navegador ni en WhatsApp real.
   ============================================================ */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const repo = path.resolve(process.argv[2] || __dirname);
const read = f => fs.readFileSync(path.join(repo, f), "utf8");
const FOOTER = read("components/footer.js");
const CART = read("assets/js/cart.js");
const NUMERO = "5493492603416";

let pass = 0, fail = 0;
function check(nombre, ok, detalle = "") {
    if (ok) { pass++; console.log("PASS  " + nombre); }
    else { fail++; console.log("FAIL  " + nombre + (detalle ? "  -> " + detalle : "")); }
}

/* ── DOM mínimo ─────────────────────────────────────────── */
function makeEl() {
    const handlers = {};
    return {
        innerHTML: "", textContent: "", style: {},
        classList: { add() {}, remove() {}, contains() { return false; } },
        addEventListener(t, fn) { handlers[t] = fn; },
        querySelectorAll() { return []; },
        _handlers: handlers
    };
}

function boot(stored) {
    const els = {};
    const opened = [], alerts = [];
    const store = {};
    if (stored !== undefined) store["benev-cart"] = typeof stored === "string" ? stored : JSON.stringify(stored);
    const ctx = {
        console,
        document: {
            body: { style: {} },
            getElementById: id => (els[id] = els[id] || makeEl()),
            addEventListener() {}
        },
        localStorage: {
            getItem: k => (k in store ? store[k] : null),
            setItem: (k, v) => { store[k] = String(v); }
        },
        alert: m => alerts.push(m),
        open: (u, t) => opened.push({ url: u, target: t }),
        addEventListener() {}
    };
    ctx.window = ctx;
    vm.createContext(ctx);
    let error = null;
    try {
        vm.runInContext(FOOTER, ctx, { filename: "footer.js" });
        vm.runInContext(CART, ctx, { filename: "cart.js" });
    } catch (e) { error = e; }
    return { ctx, els, opened, alerts, store, error, cart: ctx.cart };
}

const fmt = n => n.toLocaleString("es-AR");
function esperado(items) {
    let m = "*Benev — Built Different*\n\n*Pedido:*\n\n";
    let total = 0;
    items.forEach(i => {
        m += `• ${i.nombre}\n  Talle: ${i.talle}\n  Cantidad: ${i.cantidad}\n  Subtotal: $${fmt(i.precio * i.cantidad)}\n\n`;
        total += i.precio * i.cantidad;
    });
    return m + `*TOTAL: $${fmt(total)}*`;
}
const item = (o = {}) => Object.assign({ id: 1, nombre: "Buzo Essential", imagen: "a.jpg", precio: 45000, varianteId: 10, talle: "M", stock: 5, cantidad: 1 }, o);
function texto(url) { try { return new URL(url).searchParams.get("text"); } catch { return null; } }

/* ── 1. Enlace único ────────────────────────────────────── */
{
    const b = boot([]);
    check("Carga sin errores", !b.error, b.error && b.error.message);
    let url = null;
    try { url = vm.runInContext("typeof BENEV_WHATSAPP_URL !== 'undefined' ? BENEV_WHATSAPP_URL : null", b.ctx); } catch {}
    check("BENEV_WHATSAPP_URL definido", url === "https://wa.me/" + NUMERO, String(url));
    check("Footer usa el mismo enlace", (b.els.footer?.innerHTML || "").includes(`href="https://wa.me/${NUMERO}"`));
    check("El número no está repetido en cart.js", !CART.includes(NUMERO));
    check("El número aparece una sola vez en footer.js", FOOTER.split(NUMERO).length - 1 === 1);
}

/* ── 2. Mensaje correcto y codificado una sola vez ─────── */
const casos = [
    ["Pedido simple", [item()]],
    ["Varios productos y cantidades", [item(), item({ id: 2, varianteId: 20, nombre: "Remera Core", precio: 18500, talle: "L", cantidad: 3 })]],
    ["Nombre con & # + % ? = acentos y emoji", [item({ nombre: "Buzo & Co #1 + 50% ¿Ñandú? a=b 🔥" })]],
    ["Talle con barra y espacios", [item({ talle: "XL / 2" })]],
    ["Precio con decimales", [item({ precio: 1234.5, cantidad: 2 })]]
];
for (const [nombre, items] of casos) {
    const b = boot(items);
    b.cart?.checkout();
    const o = b.opened[0];
    check(`${nombre}: abre WhatsApp una vez`, b.opened.length === 1 && b.alerts.length === 0, `aperturas=${b.opened.length} alertas=${b.alerts.length}`);
    if (!o) { check(`${nombre}: mensaje exacto`, false, "sin URL"); continue; }
    check(`${nombre}: destino correcto`, o.url.startsWith(`https://wa.me/${NUMERO}?text=`) && o.target === "_blank", o.url.slice(0, 50));
    let claves = [];
    try { claves = [...new URL(o.url).searchParams.keys()]; } catch {}
    check(`${nombre}: un solo parámetro (text)`, claves.length === 1 && claves[0] === "text", JSON.stringify(claves));
    check(`${nombre}: mensaje exacto`, texto(o.url) === esperado(items), JSON.stringify(texto(o.url)));
    check(`${nombre}: sin doble codificación`, !/%25[0-9A-F]{2}/i.test(o.url) && !(texto(o.url) || "").includes("%0A"));
    check(`${nombre}: sin NaN ni undefined`, !/NaN|undefined/.test(texto(o.url) || "NaN"));
}

/* ── 3. Carrito vacío o corrupto ────────────────────────── */
for (const [nombre, stored] of [["Vacío", []], ["Sin datos guardados", undefined], ["JSON corrupto", "{no es json"], ["JSON que no es lista", "{\"a\":1}"]]) {
    const b = boot(stored);
    check(`${nombre}: el carrito se inicia`, !b.error && !!b.cart, b.error && b.error.message);
    try { b.cart?.checkout(); } catch (e) { check(`${nombre}: checkout no lanza error`, false, e.message); }
    check(`${nombre}: no abre WhatsApp`, b.opened.length === 0);
    check(`${nombre}: avisa al usuario`, b.alerts.length === 1);
}

/* ── 4. Ítems inválidos bloquean el pedido ──────────────── */
const invalidos = [
    ["Precio NaN (null tras guardar)", { precio: null }],
    ["Precio texto", { precio: "abc" }],
    ["Precio 0", { precio: 0 }],
    ["Precio negativo", { precio: -100 }],
    ["Cantidad 0", { cantidad: 0 }],
    ["Cantidad decimal", { cantidad: 1.5 }],
    ["Nombre vacío", { nombre: "  " }],
    ["Sin talle", { talle: undefined }]
];
for (const [nombre, o] of invalidos) {
    const b = boot([item(), item(Object.assign({ id: 9, varianteId: 90 }, o))]);
    check(`${nombre}: el carrito se inicia`, !b.error && !!b.cart, b.error && b.error.message);
    try { b.cart?.checkout(); } catch (e) { check(`${nombre}: checkout no lanza error`, false, e.message); }
    check(`${nombre}: no abre WhatsApp`, b.opened.length === 0, b.opened[0] && texto(b.opened[0].url));
    check(`${nombre}: avisa al usuario`, b.alerts.length === 1);
}

{
    const b = boot([item({ precio: null })]);
    check("Precio inválido: el drawer muestra 'Precio no disponible'", (b.els["cart-items"]?.innerHTML || "").includes("Precio no disponible"));
    check("Precio inválido: el total no muestra $NaN", b.els["cart-total"]?.textContent === "—", b.els["cart-total"]?.textContent);
}

/* ── 5. El botón dispara el pedido ──────────────────────── */
{
    const b = boot([item()]);
    const click = b.els["checkout-btn"]?._handlers.click;
    check("Botón del drawer tiene el evento", typeof click === "function");
    click && click();
    check("Botón del drawer abre WhatsApp", b.opened.length === 1);
}

/* ── 6. Regresión del resto del carrito ─────────────────── */
{
    const b = boot([]);
    const c = b.cart;
    c.add({ id: 1, nombre: "Buzo", imagen_principal: "a.jpg", precio: "45000" }, { id: 10, talle: "M", stock: 2 });
    check("add: guarda el ítem con la forma original", JSON.stringify(c.items[0]) === JSON.stringify({ id: 1, nombre: "Buzo", imagen: "a.jpg", precio: 45000, varianteId: 10, talle: "M", stock: 2, cantidad: 1 }));
    c.add({ id: 1, nombre: "Buzo", imagen_principal: "a.jpg", precio: "45000" }, { id: 10, talle: "M", stock: 2 });
    check("add: misma variante suma cantidad", c.items.length === 1 && c.items[0].cantidad === 2);
    c.increase(0);
    check("increase: respeta el stock", c.items[0].cantidad === 2);
    c.decrease(0); c.decrease(0);
    check("decrease: elimina al llegar a 0", c.items.length === 0);
    check("Persistencia en localStorage (benev-cart)", b.store["benev-cart"] === "[]");
    check("Contador oculto con bolsa vacía", b.els["cart-count"].style.display === "none");
}

/* ── 7. Largo del enlace (informativo) ──────────────────── */
{
    const muchos = Array.from({ length: 20 }, (_, k) => item({ id: k, varianteId: k, nombre: "Buzo Oversized Essential Edición " + k }));
    const b = boot(muchos);
    b.cart?.checkout();
    const largo = b.opened[0] ? b.opened[0].url.length : 0;
    console.log(`INFO  Enlace con 20 productos: ${largo} caracteres (límite real de WhatsApp no verificado)`);
}

console.log(`\nResultado: ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
