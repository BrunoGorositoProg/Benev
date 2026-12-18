/*==================================
HAUL (prototipo) — tienda Benev en pixel art
Las prendas salen del catálogo real (Supabase). El pixel art es solo
ambientación: al acercarse, cada prenda se muestra con su foto real,
precio y talles con stock. El pedido sigue por la bolsa y WhatsApp.
==================================*/
(function () {
    const canvas = document.getElementById("haul-canvas");
    if (!canvas || typeof DB === "undefined") return;
    const ctx = canvas.getContext("2d");

    const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const esTactil = window.matchMedia("(hover: none) and (pointer: coarse)").matches;

    /* ── Paleta (negro, blanco, beige, chocolate, neutros) ── */
    const C = {
        oscuro: "#1b1712", madera: "#2a211a", maderaClara: "#8a6a4a",
        pared: "#ece4d8", paredLinea: "#e0d6c6", zocalo: "#3a2c22",
        piso: "#7a5a42", pisoLinea: "#6a4d38", crema: "#f3ece2", beige: "#d8c3a5",
        cortina: "#5a3e2c", cortinaPliegue: "#4a3224", espejo: "#cfd6d2",
        piel: "#e2b48f", pelo: "#3b2a20"
    };

    /* Color de la tela según el color real cargado en el catálogo. */
    function colorDe(producto) {
        const n = String((producto && producto.color) || "").toLowerCase();
        if (/negro|black/.test(n))          return { base: "#1f1f22", sombra: "#0e0e10", alt: null };
        if (/melange|gris|grey|gray/.test(n)) return { base: "#a09f9b", sombra: "#7c7b77", alt: "#bbb9b4" };
        if (/blanc|white/.test(n))          return { base: "#efede7", sombra: "#d3cfc6", alt: null };
        if (/beige|crema|arena/.test(n))    return { base: "#d8c3a5", sombra: "#bba584", alt: null };
        if (/marr|choco|cafe|café/.test(n)) return { base: "#6b4a35", sombra: "#4f3526", alt: null };
        if (/azul|navy/.test(n))            return { base: "#24304d", sombra: "#161e33", alt: null };
        if (/verde/.test(n))                return { base: "#4b5a3c", sombra: "#36412b", alt: null };
        if (/rojo|bordo/.test(n))           return { base: "#7a2630", sombra: "#561a22", alt: null };
        return { base: "#b5aca0", sombra: "#958c80", alt: null };
    }
    function tipoDe(producto) {
        const c = String((producto && (producto.categoria + " " + producto.nombre)) || "").toLowerCase();
        if (/pantal|jogger|jean|short/.test(c)) return "pantalon";
        if (/hoodie|buzo|campera|sweat/.test(c)) return "buzo";
        return "remera";
    }

    /* ── Letras pixeladas 3x5 ── */
    const GLIFOS = {
        A:"010101111101101",B:"110101110101110",C:"011100100100011",D:"110101101101110",E:"111100110100111",
        F:"111100110100100",G:"011100101101011",H:"101101111101101",I:"111010010010111",J:"001001001101010",
        K:"101101110101101",L:"100100100100111",M:"101111111101101",N:"110101101101101",O:"010101101101010",
        P:"110101110100100",Q:"010101101110011",R:"110101110101101",S:"011100010001110",T:"111010010010010",
        U:"101101101101111",V:"101101101101010",W:"101101111111101",X:"101101010101101",Y:"101101010010010",
        Z:"111001010100111"
    };
    function normalizar(t) {
        return String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
    }
    function anchoTexto(t, e = 1) { return normalizar(t).length * 4 * e - e; }
    function texto(t, x, y, color, e = 1) {
        ctx.fillStyle = color;
        [...normalizar(t)].forEach((ch, i) => {
            const g = GLIFOS[ch];
            if (!g) return;
            for (let k = 0; k < 15; k++) {
                if (g[k] === "1") ctx.fillRect(x + (i * 4 + (k % 3)) * e, y + Math.floor(k / 3) * e, e, e);
            }
        });
    }

    function r(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
    /* Tela: color liso o jaspeado (melange) */
    function tela(x, y, w, h, col) {
        r(x, y, w, h, col.base);
        if (!col.alt) return;
        ctx.fillStyle = col.alt;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
            if (((x + i) * 73 + (y + j) * 151) % 7 < 2) ctx.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1);
        }
    }

    /* ── Mundo ── */
    const VH = 180, PISO = 112, Y_MIN = 122, Y_MAX = 172;
    let VW = 320, W = 600;
    let estantes = [];      // { x, w, titulo, slots: [{ x, producto }] }
    let probador = null;    // { x, w }
    const jugador = { x: 60, y: 146, dir: 1, mueve: false, paso: 0, t: 0 };
    const outfit = { arriba: null, abajo: null };
    let enProbador = [];    // productos llevados al probador
    let cerca = null;       // { tipo: "prenda"|"probador", slot? }
    let destino = null;     // { x, y, accion? } caminar tocando
    let cambio = null;      // animación de la cortina
    let camX = 0, cargado = false, reloj = 0;
    let sexo = "masculino";                 // personaje elegido: "femenino" | "masculino"
    const mostrador = { x: 64, w: 62 };     // mostrador con vendedora, apenas se entra
    const PASO_PERCHA = 30;

    function enBolsa(p) { return !!p && enProbador.some(x => x.id === p.id); }

    function armarMundo(lista) {
        const porCategoria = new Map();
        lista.forEach(p => {
            const cat = p.categoria || "Prendas";
            if (!porCategoria.has(cat)) porCategoria.set(cat, []);
            porCategoria.get(cat).push(p);
        });
        let x = 176;
        estantes = [];
        porCategoria.forEach((prods, cat) => {
            const w = Math.max(prods.length, 3) * PASO_PERCHA + 12;
            const desde = x + (w - prods.length * PASO_PERCHA) / 2 + PASO_PERCHA / 2;
            estantes.push({ x, w, titulo: cat, slots: prods.map((p, i) => ({ x: Math.round(desde + i * PASO_PERCHA), producto: p })) });
            x += w + 30;
        });
        /* Percha vacía: lo que viene. No muestra prendas inventadas. */
        estantes.push({ x, w: 3 * PASO_PERCHA + 12, titulo: "Proximamente", slots: [], vacio: 3 });
        x += 3 * PASO_PERCHA + 12 + 36;
        probador = { x, w: 72 };
        W = x + 72 + 34;
    }

    /* ── Dibujo del escenario ── */
    function dibujarSala() {
        r(0, 0, W, PISO, C.pared);
        for (let x = 20; x < W; x += 40) r(x, 8, 1, PISO - 12, C.paredLinea);
        r(0, 0, W, 6, C.madera);
        for (let x = 50; x < W; x += 90) { r(x, 6, 6, 2, C.madera); r(x + 1, 8, 4, 1, C.beige); }
        r(0, PISO - 4, W, 4, C.zocalo);
        r(0, PISO, W, VH - PISO, C.piso);
        for (let y = PISO + 9, f = 0; y < VH; y += 10, f++) {
            r(0, y, W, 1, C.pisoLinea);
            for (let x = (f % 2) * 30; x < W; x += 60) r(x, y - 9, 1, 9, C.pisoLinea);
        }
        /* Puerta y alfombra */
        r(14, 48, 34, PISO - 52, C.madera);
        r(18, 52, 26, PISO - 56, "#d9d4c8");
        r(30, 52, 2, PISO - 56, C.madera);
        r(40, 80, 2, 6, C.beige);
        r(10, PISO + 4, 42, 6, C.oscuro);
        /* Cartel BENEV */
        r(58, 16, anchoTexto("Benev", 3) + 12, 27, C.oscuro);
        texto("Benev", 64, 22, C.crema, 3);
        /* Planta */
        r(W - 22, 84, 12, 24, C.zocalo);
        r(W - 26, 64, 20, 20, "#5d6b4a"); r(W - 22, 58, 12, 8, "#6f7e58");
    }

    /* Mostrador con vendedora (detrás del mostrador, siempre al fondo) */
    function dibujarMostrador() {
        const m = mostrador, vx = m.x + 31;
        dibujarPersona({ x: vx, y: 97, dir: 1, sexo: "femenino", anda: false, paso: 0,
                         top: { base: "#1f1f22", sombra: "#0e0e10", alt: null }, tipoTop: "remera", logo: true });
        r(m.x + 6, 76, 9, 6, C.beige); r(m.x + 8, 74, 1, 2, C.madera); r(m.x + 12, 74, 1, 2, C.madera);
        r(m.x + m.w - 16, 77, 10, 5, C.oscuro); r(m.x + m.w - 15, 78, 8, 2, C.beige);
        r(m.x, 82, m.w, 3, C.madera);
        r(m.x + 2, 85, m.w - 4, PISO + 2 - 85, C.zocalo);
        r(m.x + 6, 89, m.w - 12, 1, C.maderaClara);
        const tw = anchoTexto("Benev");
        texto("Benev", Math.round(m.x + m.w / 2 - tw / 2), 95, C.crema);
        if (cerca && cerca.tipo === "mostrador") {
            const bx = vx + 6;
            r(bx, 48, anchoTexto("Hola") + 5, 9, "#fff");
            r(bx + 2, 57, 2, 2, "#fff");
            texto("Hola", bx + 3, 50, C.oscuro);
        }
    }

    function flecha(x) {
        const b = sinMovimiento ? 0 : Math.round(Math.sin(reloj * 6));
        r(x - 2, 33 + b, 5, 1, C.oscuro); r(x - 1, 34 + b, 3, 1, C.oscuro); r(x, 35 + b, 1, 1, C.oscuro);
    }

    function dibujarPercha(cx) {
        r(cx, 43, 1, 3, C.madera);
        r(cx - 5, 46, 11, 1, C.maderaClara); r(cx - 8, 47, 17, 1, C.maderaClara);
    }

    function dibujarEstante(e) {
        const tw = anchoTexto(e.titulo);
        const px = Math.round(e.x + e.w / 2 - tw / 2);
        r(px - 4, 18, tw + 8, 9, C.oscuro);
        texto(e.titulo, px, 20, C.crema);
        r(e.x, 42, e.w, 2, C.madera);
        r(e.x, 42, 2, 8, C.madera); r(e.x + e.w - 2, 42, 2, 8, C.madera);
        for (let i = 0; i < (e.vacio || 0); i++) dibujarPercha(e.x + 6 + PASO_PERCHA / 2 + i * PASO_PERCHA);
        e.slots.forEach(s => {
            /* La prenda que está en la bolsa deja la percha vacía */
            if (enBolsa(s.producto)) dibujarPercha(s.x);
            else dibujarPrendaColgada(s.x, tipoDe(s.producto), colorDe(s.producto));
            if (cerca && cerca.slot === s) flecha(s.x);
        });
    }

    /* Logo: blanco sobre prenda oscura, negro sobre prenda clara */
    function colorLogo(col) {
        const h = col.base.replace("#", "");
        const lum = 0.299 * parseInt(h.slice(0, 2), 16) + 0.587 * parseInt(h.slice(2, 4), 16) + 0.114 * parseInt(h.slice(4, 6), 16);
        return lum < 110 ? "#f3ece2" : "#141414";
    }

    /* Prenda colgada: lisa, con el logo chico en el pecho */
    function dibujarPrendaColgada(cx, tipo, col) {
        dibujarPercha(cx);
        if (tipo === "pantalon") {
            r(cx - 7, 47, 15, 2, col.sombra);
            tela(cx - 7, 49, 15, 6, col);
            tela(cx - 7, 55, 7, 22, col); tela(cx + 1, 55, 7, 22, col);
            r(cx, 52, 1, 25, col.sombra);
            r(cx - 6, 51, 2, 1, colorLogo(col));
            return;
        }
        if (tipo === "buzo") {
            r(cx - 4, 45, 9, 3, col.sombra);
            tela(cx - 8, 48, 17, 24, col);
            tela(cx - 11, 49, 3, 19, col); tela(cx + 9, 49, 3, 19, col);
            r(cx - 11, 67, 3, 2, col.sombra); r(cx + 9, 67, 3, 2, col.sombra);
            r(cx - 8, 70, 17, 2, col.sombra);
            r(cx + 8, 48, 1, 22, col.sombra);
            r(cx - 1, 54, 4, 2, colorLogo(col));
            return;
        }
        tela(cx - 8, 48, 17, 21, col);
        tela(cx - 11, 48, 3, 6, col); tela(cx + 9, 48, 3, 6, col);
        r(cx - 2, 48, 5, 1, col.sombra); r(cx - 8, 68, 17, 1, col.sombra);
        r(cx - 1, 53, 4, 2, colorLogo(col));
    }

    function dibujarProbador(cortinaFrente) {
        const p = probador;
        const tw = anchoTexto("Probador");
        r(p.x + p.w / 2 - tw / 2 - 4, 14, tw + 8, 9, C.oscuro);
        texto("Probador", Math.round(p.x + p.w / 2 - tw / 2), 16, C.crema);
        r(p.x, 28, p.w, 4, C.madera);
        r(p.x + 4, 32, p.w - 8, PISO - 32, "#d9cdbb");
        /* Espejo del fondo */
        r(p.x + p.w / 2 - 10, 40, 20, 56, C.madera);
        r(p.x + p.w / 2 - 8, 42, 16, 52, C.espejo);
        r(p.x + p.w / 2 - 6, 44, 2, 20, "#e8ece9");
        r(p.x, 28, 4, PISO - 28, C.madera); r(p.x + p.w - 4, 28, 4, PISO - 28, C.madera);
        r(p.x + 4, PISO, p.w - 8, 8, "#8a6c52");
        if (!cortinaFrente) dibujarCortina(14, PISO);
    }
    function dibujarCortina(ancho, hasta) {
        const p = probador;
        const x0 = p.x + 4;
        r(x0, 32, ancho, hasta - 32, C.cortina);
        for (let x = x0 + 3; x < x0 + ancho; x += 5) r(x, 32, 1, hasta - 32, C.cortinaPliegue);
    }

    /* ── Personaje ── */
    /* o: { x, y, dir, sexo, anda, paso, top, tipoTop, pant, logo, bolsa } */
    function dibujarPersona(o) {
        const { x, y, dir } = o;
        const anda = o.anda && !sinMovimiento;
        const b = anda && o.paso ? -1 : 0;
        const pant = o.pant || { base: "#2b2b30", sombra: "#1d1d21", alt: null };
        const top = o.top, tTop = o.tipoTop;
        const fem = o.sexo === "femenino";

        ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.fillRect(Math.round(x - 6), Math.round(y - 1), 12, 2);
        const s1 = anda && o.paso ? 1 : 0, s2 = anda && !o.paso ? 1 : 0;
        tela(x - 4, y - 13 + b, 3, 10 - s1, pant); tela(x + 1, y - 13 + b, 3, 10 - s2, pant);
        r(x - 5, y - 3 - s1, 4, 3, C.oscuro); r(x + 1, y - 3 - s2, 4, 3, C.oscuro);

        if (tTop === "buzo") r(x - 6, y - 32 + b, 12, 8, top.sombra);      // capucha bajada
        if (fem) r(x - 5, y - 34 + b, 11, 13, C.pelo);                       // pelo largo
        tela(x - 6, y - 24 + b, 12, 11, top);
        if (tTop === "buzo") {
            tela(x - 8, y - 23 + b, 2, 9, top); tela(x + 6, y - 23 + b, 2, 9, top);
            r(x - 8, y - 14 + b, 2, 2, C.piel); r(x + 6, y - 14 + b, 2, 2, C.piel);
            r(x - 6, y - 14 + b, 12, 1, top.sombra);
        } else {
            tela(x - 8, y - 24 + b, 2, 4, top); tela(x + 6, y - 24 + b, 2, 4, top);
            r(x - 8, y - 20 + b, 2, 8, C.piel); r(x + 6, y - 20 + b, 2, 8, C.piel);
            r(x - 2, y - 24 + b, 4, 1, top.sombra);
        }
        if (o.logo) r(x + 1, y - 21 + b, 3, 2, colorLogo(top));
        r(x - 1, y - 25 + b, 2, 1, C.piel);
        r(x - 4, y - 31 + b, 8, 6, C.piel);
        if (fem) {
            r(x - 4, y - 33 + b, 8, 2, C.pelo);
            r(dir > 0 ? x - 4 : x + 3, y - 31 + b, 1, 2, C.pelo);
            r(x - 2, y - 26 + b, 4, 1, "#c98f78");
        } else {
            r(x - 4, y - 33 + b, 8, 3, C.pelo);
            r(dir > 0 ? x - 4 : x + 3, y - 31 + b, 1, 3, C.pelo);
        }
        const ex = dir > 0 ? 1 : -1;
        r(x - 2 + ex, y - 29 + b, 1, 1, C.oscuro); r(x + 1 + ex, y - 29 + b, 1, 1, C.oscuro);

        if (o.bolsa) {                                                      // bolsa Benev en la mano
            const bx = dir > 0 ? x + 6 : x - 9;
            r(bx, y - 15 + b, 1, 2, C.madera); r(bx + 3, y - 15 + b, 1, 2, C.madera);
            r(bx - 1, y - 13 + b, 6, 7, C.beige);
            r(bx - 1, y - 13 + b, 6, 1, "#c4ad8c");
            r(bx + 1, y - 10 + b, 2, 1, C.oscuro);
        }
    }

    function dibujarJugador() {
        const conTop = !!outfit.arriba;
        dibujarPersona({
            x: jugador.x, y: jugador.y, dir: jugador.dir, sexo, anda: jugador.mueve, paso: jugador.paso,
            top: conTop ? colorDe(outfit.arriba) : { base: "#f1ede6", sombra: "#d6d0c6", alt: null },
            tipoTop: conTop ? tipoDe(outfit.arriba) : "remera",
            pant: outfit.abajo ? colorDe(outfit.abajo) : null,
            logo: conTop,
            bolsa: enProbador.length > 0
        });
    }

    /* ── Cámara y tamaño ── */
    function ajustarTamano() {
        const ancho = canvas.parentElement.clientWidth;
        VW = ancho < 620 ? 190 : 320;
        canvas.width = VW; canvas.height = VH;
        ctx.imageSmoothingEnabled = false;
    }

    function render() {
        camX = Math.max(0, Math.min(W - VW, jugador.x - VW / 2));
        ctx.setTransform(1, 0, 0, 1, -Math.round(camX), 0);
        dibujarSala();
        dibujarMostrador();
        estantes.forEach(dibujarEstante);
        dibujarProbador(!!cambio);
        dibujarJugador();
        if (cambio) {
            const p = probador, ancho = p.w - 8;
            let k = 1;
            if (cambio.fase === "cerrar") k = Math.min(1, cambio.t / 0.3);
            if (cambio.fase === "abrir") k = 1 - Math.min(1, cambio.t / 0.3);
            dibujarCortina(Math.max(14, Math.round(14 + (ancho - 14) * k)), PISO + 16);
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    /* ── Entrada ── */
    const teclas = new Set();
    const soltadas = new Set();   // se quitan después del próximo cuadro: un toque corto igual da un paso
    const pad = { left: false, right: false, up: false, down: false };
    const MAPA = { ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right",
                   ArrowUp: "up", w: "up", W: "up", ArrowDown: "down", s: "down", S: "down" };
    function dialogoAbierto() { return document.querySelector(".haul-dialogo[open]"); }

    canvas.addEventListener("keydown", ev => {
        if (dialogoAbierto()) return;
        if (MAPA[ev.key]) { ev.preventDefault(); teclas.add(MAPA[ev.key]); soltadas.delete(MAPA[ev.key]); destino = null; }
        if (ev.key === "e" || ev.key === "E" || ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); accionar(); }
    });
    canvas.addEventListener("keyup", ev => { if (MAPA[ev.key]) soltadas.add(MAPA[ev.key]); });
    canvas.addEventListener("blur", () => { teclas.clear(); soltadas.clear(); });

    document.querySelectorAll(".haul-pad-btn").forEach(btn => {
        const dir = btn.dataset.dir;
        const soltar = () => { pad[dir] = false; btn.classList.remove("activo"); };
        btn.addEventListener("pointerdown", ev => { ev.preventDefault(); pad[dir] = true; destino = null; btn.classList.add("activo"); });
        ["pointerup", "pointerleave", "pointercancel"].forEach(t => btn.addEventListener(t, soltar));
    });
    document.getElementById("haul-accion").addEventListener("click", accionar);

    /* Tocar o hacer clic: caminar hasta ahí (y abrir si era una prenda o el probador) */
    canvas.addEventListener("pointerdown", ev => {
        if (!cargado || cambio) return;
        canvas.focus({ preventScroll: true });
        const rect = canvas.getBoundingClientRect();
        const wx = (ev.clientX - rect.left) / rect.width * VW + camX;
        const wy = (ev.clientY - rect.top) / rect.height * VH;
        let accion = null, tx = wx, ty = Math.max(Y_MIN, Math.min(Y_MAX, wy));
        estantes.forEach(e => e.slots.forEach(s => {
            if (Math.abs(wx - s.x) <= 12 && wy >= 40 && wy <= 78) { accion = { tipo: "percha" }; tx = s.x; ty = 132; }
        }));
        if (!accion && wx >= probador.x && wx <= probador.x + probador.w && wy < PISO + 10) {
            accion = { tipo: "probador" }; tx = probador.x + probador.w / 2; ty = 126;
        }
        if (!accion && wx >= mostrador.x && wx <= mostrador.x + mostrador.w && wy < PISO + 4) {
            accion = { tipo: "mostrador" }; tx = mostrador.x + 31; ty = 130;
        }
        destino = { x: tx, y: ty, accion };
    });

    /* ── Lógica ── */
    function actualizar(dt) {
        reloj += dt;
        if (cambio) { avanzarCambio(dt); return; }
        let dx = 0, dy = 0;
        if (teclas.has("left") || pad.left) dx -= 1;
        if (teclas.has("right") || pad.right) dx += 1;
        if (teclas.has("up") || pad.up) dy -= 1;
        if (teclas.has("down") || pad.down) dy += 1;
        soltadas.forEach(k => teclas.delete(k));
        soltadas.clear();
        if (!dx && !dy && destino) {
            const ddx = destino.x - jugador.x, ddy = destino.y - jugador.y;
            const d = Math.hypot(ddx, ddy);
            if (d < 1.5) {
                const a = destino.accion; destino = null;
                if (a) { calcularCerca(); accionar(); }
            } else { dx = ddx / d; dy = ddy / d; }
        }
        const vel = 72;
        jugador.mueve = !!(dx || dy);
        if (jugador.mueve) {
            const n = Math.hypot(dx, dy) || 1;
            jugador.x = Math.max(8, Math.min(W - 8, jugador.x + dx / n * vel * dt));
            jugador.y = Math.max(Y_MIN, Math.min(Y_MAX, jugador.y + dy / n * vel * 0.7 * dt));
            if (dx) jugador.dir = dx > 0 ? 1 : -1;
            jugador.t += dt;
            if (jugador.t > 0.16) { jugador.t = 0; jugador.paso = 1 - jugador.paso; }
        }
        calcularCerca();
    }

    let avisoActual = "", avisoFijoHasta = 0;
    /* Mensaje que se queda unos segundos (después de llevar o probarse algo) */
    function avisarFijo(t) {
        avisoActual = "";
        avisoFijoHasta = 0;
        avisar(t);
        avisoFijoHasta = reloj + Math.max(4, t.length / 20);
    }
    function avisar(t) {
        if (t === avisoActual || reloj < avisoFijoHasta) return;
        avisoActual = t;
        document.getElementById("haul-aviso").textContent = t;
    }
    function calcularCerca() {
        cerca = null;
        if (jugador.y <= 146) {
            let mejor = 13;
            estantes.forEach(e => e.slots.forEach(s => {
                const d = Math.abs(jugador.x - s.x);
                /* Percha vacía de una prenda que está en la bolsa: se puede devolver */
                if (d < mejor) { mejor = d; cerca = { tipo: enBolsa(s.producto) ? "devolver" : "prenda", slot: s }; }
            }));
            if (!cerca && Math.abs(jugador.x - (mostrador.x + 31)) < 26) cerca = { tipo: "mostrador" };
        }
        if (!cerca && jugador.x > probador.x + 8 && jugador.x < probador.x + probador.w - 8) cerca = { tipo: "probador" };
        const btn = document.getElementById("haul-accion");
        const ACCION = { prenda: "Ver", devolver: "Devolver", probador: "Probar", mostrador: "Hablar" };
        const tecla = t => esTactil ? `tocá «${t}»` : "presioná E";
        if (!cerca) {
            btn.disabled = true; btn.textContent = "Ver";
            avisar("Acercate a una percha.");
            return;
        }
        btn.disabled = false; btn.textContent = ACCION[cerca.tipo];
        if (cerca.tipo === "prenda") {
            const p = cerca.slot.producto;
            avisar(`${p.nombre} · $${Number(p.precio).toLocaleString("es-AR")} — ${tecla("Ver")} para verla.`);
        } else if (cerca.tipo === "devolver") {
            avisar(`Percha de «${cerca.slot.producto.nombre}» — ${tecla("Devolver")} para colgarla de nuevo.`);
        } else if (cerca.tipo === "mostrador") {
            avisar(`Vendedora — ${tecla("Hablar")} para hablar.`);
        } else {
            avisar(`Probador — ${tecla("Probar")} para entrar.`);
        }
    }

    function accionar() {
        if (!cerca || cambio || dialogoAbierto()) return;
        teclas.clear();
        Object.keys(pad).forEach(k => { pad[k] = false; });
        if (cerca.tipo === "prenda") abrirPrenda(cerca.slot.producto);
        else if (cerca.tipo === "devolver") devolver(cerca.slot.producto);
        else if (cerca.tipo === "mostrador") avisarFijo("Vendedora: ¡Hola! Te damos la bienvenida a Benev. Mirá las perchas, llevá lo que quieras al probador y, cuando elijas tu talle, el pedido se hace por WhatsApp desde la bolsa.");
        else abrirProbador();
    }

    /* Colgar de nuevo una prenda que estaba en la bolsa (si la tenía puesta, se la saca) */
    function devolver(p) {
        enProbador = enProbador.filter(x => x.id !== p.id);
        if (outfit.arriba && outfit.arriba.id === p.id) outfit.arriba = null;
        if (outfit.abajo && outfit.abajo.id === p.id) outfit.abajo = null;
        avisarFijo(`Colgaste «${p.nombre}» de nuevo en su percha.`);
    }

    /* ── Ficha rápida ── */
    const dlgPrenda = document.getElementById("haul-prenda");
    const dlgProbador = document.getElementById("haul-probador");
    const cacheVariantes = new Map();
    let prendaAbierta = null, varianteElegida = null;

    document.querySelectorAll("[data-cerrar]").forEach(b => b.addEventListener("click", () => b.closest("dialog").close()));
    [dlgPrenda, dlgProbador].forEach(d => {
        d.addEventListener("close", () => canvas.focus({ preventScroll: true }));
        d.addEventListener("click", ev => { if (ev.target === d) d.close(); });
    });

    async function abrirPrenda(p) {
        prendaAbierta = p; varianteElegida = null;
        const foto = document.getElementById("haul-prenda-foto");
        foto.src = p.imagen_principal || ""; foto.alt = p.nombre;
        document.getElementById("haul-prenda-nombre").textContent = p.nombre;
        document.getElementById("haul-prenda-precio").textContent = "$" + Number(p.precio).toLocaleString("es-AR");
        document.getElementById("haul-prenda-color").textContent = p.color ? `Color: ${p.color}` : "";
        document.getElementById("haul-ficha").href = `product.html?id=${encodeURIComponent(p.id)}`;
        const msg = document.getElementById("haul-prenda-msg");
        const talles = document.getElementById("haul-talles");
        const agregar = document.getElementById("haul-agregar");
        msg.textContent = ""; talles.innerHTML = ""; agregar.disabled = true;
        const llevar = document.getElementById("haul-llevar");
        llevar.disabled = enBolsa(p);
        llevar.textContent = enBolsa(p) ? "Ya está en tu bolsa" : "Llevar al probador";
        dlgPrenda.showModal();

        let vars = cacheVariantes.get(p.id);
        if (!vars) {
            msg.textContent = "Cargando talles…";
            vars = await DB.getVariantes(p.id);
            if (vars) cacheVariantes.set(p.id, vars);
        }
        if (prendaAbierta !== p) return;
        if (!vars) { msg.textContent = "No pudimos leer los talles. Cerrá y probá de nuevo."; return; }
        const activas = ordenarVariantes(vars.filter(v => v.activo !== false));
        msg.textContent = activas.some(v => (v.stock ?? 0) > 0) ? "" : "Sin stock por ahora.";
        activas.forEach(v => {
            const b = document.createElement("button");
            b.type = "button"; b.className = "haul-talle"; b.textContent = v.talle;
            b.setAttribute("aria-pressed", "false");
            if ((v.stock ?? 0) <= 0) { b.disabled = true; b.setAttribute("aria-label", `${v.talle}, sin stock`); }
            b.addEventListener("click", () => {
                varianteElegida = v;
                talles.querySelectorAll(".haul-talle").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
                msg.textContent = v.stock <= 2 ? `Quedan ${v.stock} en talle ${v.talle}.` : "";
                agregar.disabled = false;
            });
            talles.appendChild(b);
        });
    }

    document.getElementById("haul-agregar").addEventListener("click", () => {
        if (!prendaAbierta || !varianteElegida) {
            document.getElementById("haul-prenda-msg").textContent = "Elegí un talle.";
            return;
        }
        const p = prendaAbierta, v = varianteElegida;
        dlgPrenda.close();
        if (window.cart) window.cart.add(p, v);
    });

    document.getElementById("haul-llevar").addEventListener("click", () => {
        const p = prendaAbierta;
        if (!p) return;
        if (!enBolsa(p)) enProbador.push(p);
        dlgPrenda.close();
        avisarFijo(`Guardaste «${p.nombre}» en la bolsa (${enProbador.length}). El probador está al fondo de la tienda.`);
    });

    /* ── Probador ── */
    function abrirProbador() {
        const lista = document.getElementById("haul-probador-lista");
        const txt = document.getElementById("haul-probador-texto");
        lista.innerHTML = "";
        if (!enProbador.length) {
            txt.textContent = "Todavía no llevaste prendas. Acercate a una percha y elegí «Llevar al probador».";
        } else {
            txt.textContent = "Elegí qué ponerte. El personaje es una ilustración; mirá la foto real para ver cómo es la prenda.";
            const quitar = { id: "_nada", nombre: "Mi ropa de siempre" };
            [...enProbador, quitar].forEach(p => {
                const nada = p.id === "_nada";
                const puesto = nada ? !outfit.arriba && !outfit.abajo
                    : (outfit.arriba && outfit.arriba.id === p.id) || (outfit.abajo && outfit.abajo.id === p.id);
                const tarjeta = document.createElement("div");
                tarjeta.className = "haul-probar" + (puesto ? " puesta" : "");
                if (p.imagen_principal) {
                    const img = document.createElement("img");
                    img.src = p.imagen_principal; img.alt = ""; img.loading = "lazy";
                    tarjeta.appendChild(img);
                }
                const s = document.createElement("span");
                s.textContent = p.nombre;
                tarjeta.appendChild(s);
                const poner = document.createElement("button");
                poner.type = "button"; poner.className = "btn-primary";
                poner.textContent = puesto ? "Puesta" : (nada ? "Volver a mi ropa" : "Probármela");
                poner.disabled = !!puesto;
                poner.addEventListener("click", () => { dlgProbador.close(); cambiarRopa(nada ? null : p); });
                tarjeta.appendChild(poner);
                if (!nada) {
                    const ver = document.createElement("button");
                    ver.type = "button"; ver.className = "haul-link";
                    ver.textContent = "Ver talles";
                    ver.addEventListener("click", () => { dlgProbador.close(); abrirPrenda(p); });
                    tarjeta.appendChild(ver);
                }
                lista.appendChild(tarjeta);
            });
        }
        dlgProbador.showModal();
    }

    function cambiarRopa(p) {
        const aplicar = () => {
            if (!p) { outfit.arriba = null; outfit.abajo = null; }
            else if (tipoDe(p) === "pantalon") outfit.abajo = p;
            else outfit.arriba = p;
        };
        jugador.x = probador.x + probador.w / 2; jugador.y = 126; jugador.dir = 1; destino = null;
        const fin = () => {
            avisarFijo(p
                ? `Te probaste «${p.nombre}». En el probador podés ver sus talles, o devolvela a su percha.`
                : "Volviste a tu ropa de siempre.");
        };
        if (sinMovimiento) { aplicar(); fin(); return; }
        cambio = { fase: "cerrar", t: 0, aplicar, fin };
    }
    function avanzarCambio(dt) {
        cambio.t += dt;
        if (cambio.fase === "cerrar" && cambio.t >= 0.3) { cambio.fase = "espera"; cambio.t = 0; cambio.aplicar(); }
        else if (cambio.fase === "espera" && cambio.t >= 0.35) { cambio.fase = "abrir"; cambio.t = 0; }
        else if (cambio.fase === "abrir" && cambio.t >= 0.3) { const f = cambio.fin; cambio = null; f(); }
    }

    /* ── Arranque ── */
    let ultimo = 0;
    function bucle(t) {
        const dt = Math.min(0.05, (t - (ultimo || t)) / 1000);
        ultimo = t;
        actualizar(dt);
        render();
        requestAnimationFrame(bucle);
    }

    async function iniciar() {
        const cargando = document.getElementById("haul-cargando");
        ajustarTamano();
        const lista = await DB.getProductos();
        if (lista === null) {
            cargando.innerHTML = "";
            const p = document.createElement("p");
            p.textContent = "No pudimos abrir la tienda. ";
            const a = document.createElement("a");
            a.href = "shop.html"; a.textContent = "Ver el catálogo"; a.style.textDecoration = "underline";
            p.appendChild(a);
            cargando.appendChild(p);
            return;
        }
        armarMundo(lista);
        cargando.hidden = true;
        cargado = true;
        calcularCerca();
        requestAnimationFrame(bucle);
    }

    /* Selector de personaje */
    document.querySelectorAll(".haul-sexo").forEach(btn => {
        btn.addEventListener("click", () => {
            sexo = btn.dataset.sexo;
            document.querySelectorAll(".haul-sexo").forEach(x => x.setAttribute("aria-pressed", String(x === btn)));
            canvas.focus({ preventScroll: true });
        });
    });

    window.addEventListener("resize", ajustarTamano);
    iniciar();
})();
