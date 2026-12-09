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
        setAttribute() {}, removeAttribute() {}, focus() {},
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
    check("add: guarda el ítem (con color, F1-T4)", JSON.stringify(c.items[0]) === JSON.stringify({ id: 1, nombre: "Buzo", imagen: "a.jpg", precio: 45000, color: null, varianteId: 10, talle: "M", stock: 2, cantidad: 1 }), JSON.stringify(c.items[0]));
    c.add({ id: 1, nombre: "Buzo", imagen_principal: "a.jpg", precio: "45000" }, { id: 10, talle: "M", stock: 2 });
    check("add: misma variante suma cantidad", c.items.length === 1 && c.items[0].cantidad === 2);
    c.increase(0);
    check("increase: respeta el stock", c.items[0].cantidad === 2);
    c.decrease(0); c.decrease(0);
    check("decrease: elimina al llegar a 0", c.items.length === 0);
    check("Persistencia en localStorage (benev-cart)", b.store["benev-cart"] === "[]");
    check("Contador oculto con bolsa vacía", b.els["cart-count"].style.display === "none");
}

/* ── 6b. F1-T6 (B11): datos escapados en el drawer, mensaje intacto ── */
{
    const malo = '<img src=x onerror="alert(1)">';
    const b = boot([item({ nombre: "Buzo " + malo, color: malo, talle: "M<b>", imagen: 'a.jpg" onerror="x' })]);
    const html = b.els["cart-items"]?.innerHTML || "";
    check("B11: escapeHTML definido globalmente", vm.runInContext("typeof escapeHTML", b.ctx) === "function");
    check("B11: el drawer no inserta etiquetas del nombre/color", !html.includes("<img src=x") && html.includes("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;"));
    check("B11: el talle se escapa", html.includes("M&lt;b&gt;"));
    check("B11: el src de la imagen no se rompe", html.includes('src="a.jpg&quot; onerror=&quot;x"'));
    b.cart.checkout();
    check("B11: el mensaje de WhatsApp lleva el texto original", (texto(b.opened[0]?.url || "x") || "").includes("• Buzo " + malo));
}

/* ── 7. F1-T4: color en el pedido y sincronización con el catálogo ── */
function bootConDB(stored, snapshot) {
    const b = boot(stored);
    // DB simulado: se inyecta después del arranque para controlar cuándo sincroniza.
    b.ctx.DB = { getCartSnapshot: async () => (typeof snapshot === "function" ? snapshot() : snapshot) };
    return b;
}
const prodDB = (o = {}) => Object.assign({ id: 1, nombre: "Buzo Essential", precio: 45000, color: "Negro", imagen_principal: "a.jpg" }, o);
const varDB = (o = {}) => Object.assign({ id: 10, producto_id: 1, talle: "M", stock: 5, activo: true }, o);

(async () => {
    {
        const b = boot([item({ color: "Negro" })]);
        b.cart.checkout();
        const t = texto(b.opened[0]?.url || "x");
        check("Color: aparece en el mensaje", (t || "").includes("• Buzo Essential\n  Color: Negro\n  Talle: M\n"), JSON.stringify(t));
        check("Color: aparece en el drawer", (b.els["cart-items"]?.innerHTML || "").includes("Color: Negro"));
    }
    {
        const b = bootConDB([item()], { productos: [prodDB({ precio: 50000 })], variantes: [varDB()] });
        const ok = await b.cart.sync();
        check("Sync: devuelve true con datos", ok === true);
        check("Sync: actualiza el precio", b.cart.items[0].precio === 50000);
        check("Sync: agrega el color del catálogo", b.cart.items[0].color === "Negro");
        check("Sync: avisa 'Precio actualizado'", (b.els["cart-items"]?.innerHTML || "").includes("Precio actualizado"));
        check("Sync: guarda en localStorage", JSON.parse(b.store["benev-cart"])[0].precio === 50000);
        b.cart.checkout();
        check("Sync: el pedido usa el precio nuevo", (texto(b.opened[0]?.url || "x") || "").includes("Subtotal: $50.000"));
    }
    {
        const b = bootConDB([item({ cantidad: 4 })], { productos: [prodDB()], variantes: [varDB({ stock: 2 })] });
        await b.cart.sync();
        check("Sync: ajusta la cantidad al stock", b.cart.items[0].cantidad === 2 && b.cart.items[0].stock === 2);
        check("Sync: avisa el ajuste", (b.els["cart-items"]?.innerHTML || "").includes("Ajustamos la cantidad"));
    }
    for (const [nombre, snap] of [
        ["Sin stock", { productos: [prodDB()], variantes: [varDB({ stock: 0 })] }],
        ["Variante inactiva", { productos: [prodDB()], variantes: [varDB({ activo: false })] }],
        ["Producto inactivo o borrado", { productos: [], variantes: [varDB()] }],
        ["Variante borrada", { productos: [prodDB()], variantes: [] }]
    ]) {
        const b = bootConDB([item(), item({ id: 2, varianteId: 20, nombre: "Remera" })], () => ({
            productos: [...snap.productos, prodDB({ id: 2, nombre: "Remera", precio: 18000 })],
            variantes: [...snap.variantes, varDB({ id: 20, producto_id: 2 })]
        }));
        await b.cart.sync();
        check(`${nombre}: marca el ítem no disponible`, b.cart.items[0].noDisponible === true && !b.cart.items[1].noDisponible);
        check(`${nombre}: el drawer avisa "Sin stock"`, (b.els["cart-items"]?.innerHTML || "").includes("Sin stock"));
        check(`${nombre}: el total excluye el ítem`, b.els["cart-total"]?.textContent === "$18.000", b.els["cart-total"]?.textContent);
        b.cart.checkout();
        check(`${nombre}: bloquea el pedido y avisa`, b.opened.length === 0 && b.alerts.length === 1);
        b.cart.remove(0);
        b.cart.checkout();
        check(`${nombre}: al eliminarlo, el pedido sale`, b.opened.length === 1);
    }
    {
        const b = bootConDB([item({ precio: 45000 })], null);
        const ok = await b.cart.sync();
        check("Supabase falla: sync devuelve false", ok === false);
        check("Supabase falla: la bolsa queda igual", b.cart.items[0].precio === 45000 && !b.cart.items[0].noDisponible);
        b.cart.checkout();
        check("Supabase falla: el pedido igual sale", b.opened.length === 1);
    }
    {
        const b = bootConDB([item()], async () => { throw new Error("red caída"); });
        let lanzo = false;
        try { await b.cart.sync(); } catch { lanzo = true; }
        check("Error de red en sync: no rompe", !lanzo);
    }
    {
        const b = bootConDB([item({ cantidad: 4 })], { productos: [prodDB()], variantes: [varDB({ stock: 2 })] });
        await b.cart.sync();
        b.cart.decrease(0);
        check("Al tocar la cantidad se limpia el aviso", !(b.els["cart-items"]?.innerHTML || "").includes("Ajustamos"));
    }
    /* ── 9. F6-T1: cupones de un solo uso ── */
    function bootCupon(items, cupon, db) {
        const b = boot(items);
        const ventana = { location: {}, cerrada: false, close() { this.cerrada = true; } };
        b.ctx.open = (u, t) => { b.opened.push({ url: u, target: t }); return ventana; };
        b.ctx.location = {};
        b.ctx.DB = db;
        b.ventana = ventana;
        if (cupon) { b.cart.cupon = cupon; b.cart.render(); }
        return b;
    }
    const PCT = { codigo: "BENEV10", tipo: "porcentaje", valor: 10, aplica_preventa: false };
    {
        const canjes = [];
        const b = bootCupon([item()], PCT, { canjearCupon: async c => { canjes.push(c); return true; } });
        check("Cupón %: el total del drawer descuenta", b.els["cart-total"]?.textContent === "$40.500", b.els["cart-total"]?.textContent);
        check("Cupón %: muestra la fila de descuento", b.els["cart-descuento"]?.textContent === "−$4.500", b.els["cart-descuento"]?.textContent);
        await b.cart.checkout();
        const t2 = texto(b.ventana.location.href || "x");
        check("Cupón %: se gasta una vez con el código", canjes.length === 1 && canjes[0] === "BENEV10");
        check("Cupón %: mensaje con subtotal, cupón y total", (t2 || "").endsWith("Subtotal: $45.000\nCupón BENEV10 (10%): -$4.500\n*TOTAL: $40.500*"), JSON.stringify(t2));
        check("Cupón %: va a WhatsApp", (b.ventana.location.href || "").startsWith("https://wa.me/" + NUMERO + "?text="));
        check("Cupón %: queda quitado tras usarse", b.cart.cupon === null && !b.store["benev-cupon"]);
    }
    {
        const b = bootCupon([item({ precio: 3000 })], { codigo: "MENOS5000", tipo: "monto", valor: 5000 }, { canjearCupon: async () => true });
        check("Cupón monto: no deja el total en negativo", b.els["cart-total"]?.textContent === "$0", b.els["cart-total"]?.textContent);
    }
    {
        const b = bootCupon([item()], PCT, { canjearCupon: async () => false });
        await b.cart.checkout();
        check("Cupón usado/vencido: no envía, cierra la pestaña y avisa", !b.ventana.location.href && b.ventana.cerrada && b.alerts.length === 1);
        check("Cupón usado/vencido: lo quita y el total vuelve", b.cart.cupon === null && b.els["cart-total"]?.textContent === "$45.000");
    }
    {
        const b = bootCupon([item()], PCT, { canjearCupon: async () => { throw new Error("red caída"); } });
        await b.cart.checkout();
        check("Cupón sin conexión: no envía, avisa y conserva el cupón", !b.ventana.location.href && b.alerts.length === 1 && b.cart.cupon?.codigo === "BENEV10");
    }
    {
        const canjes = [];
        const b = bootCupon([item()], null, { canjearCupon: async () => { canjes.push(1); return true; } });
        b.ctx.BENEV_DROP = { activo: true, tipo: "preventa", productos: [1] };
        b.cart.cupon = PCT; b.cart.render();
        check("Preventa: cupón que no la incluye no descuenta", b.els["cart-total"]?.textContent === "$45.000");
        b.cart.checkout();
        check("Preventa: el pedido sale sin gastar el cupón", b.opened.length === 1 && canjes.length === 0 && texto(b.opened[0].url) === esperado([item()]));
        b.cart.cupon = Object.assign({}, PCT, { aplica_preventa: true }); b.cart.render();
        check("Preventa: cupón que la incluye sí descuenta", b.els["cart-total"]?.textContent === "$40.500");
    }
    for (const [nombre, validar, esperaCupon, msg] of [
        ["Validar: código válido", async () => ({ codigo: "BENEV10", tipo: "porcentaje", valor: "10", aplica_preventa: false }), true, "Cupón aplicado"],
        ["Validar: código inexistente", async () => null, false, "no existe"],
        ["Validar: sin conexión", async () => { throw new Error("x"); }, false, "conexión"]
    ]) {
        const b = bootCupon([item()], null, { validarCupon: validar });
        await b.cart.aplicarCupon(" benev10 ");
        check(nombre, !!b.cart.cupon === esperaCupon && (b.els["cupon-msg"]?.textContent || "").includes(msg), b.els["cupon-msg"]?.textContent);
        if (esperaCupon) check("Validar: guarda el cupón y el valor como número", JSON.parse(b.store["benev-cupon"]).valor === 10);
    }
    {
        const b = boot([item()]);
        b.store["benev-cupon"] = "{roto";
        b.cart.load();
        check("Cupón guardado corrupto: se ignora", b.cart.cupon === null);
    }
    finish();
})();

/* ── 8. Largo del enlace (informativo) ──────────────────── */
{
    const muchos = Array.from({ length: 20 }, (_, k) => item({ id: k, varianteId: k, nombre: "Buzo Oversized Essential Edición " + k }));
    const b = boot(muchos);
    b.cart?.checkout();
    const largo = b.opened[0] ? b.opened[0].url.length : 0;
    console.log(`INFO  Enlace con 20 productos: ${largo} caracteres (límite real de WhatsApp no verificado)`);
}

function finish() {
    console.log(`\nResultado: ${pass} PASS / ${fail} FAIL`);
    process.exit(fail ? 1 : 0);
}
