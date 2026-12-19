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
        /* Melange: el mismo tono que lleva Bruno, con un jaspeado suave (pedido del usuario) */
        if (/melange/.test(n))              return { base: "#d8c3a5", sombra: "#bba584", alt: "#e4d4bd" };
        if (/gris|grey|gray/.test(n))       return { base: "#a09f9b", sombra: "#7c7b77", alt: "#bbb9b4" };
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
        Z:"111001010100111", 2:"111001111100111"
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
    let cafe = null;                        // café al final: { x, w, barra }
    let sentado = false;                    // el jugador está sentado (en asientos[miAsiento])
    let miAsiento = 0;
    let asientos = [];                      // lugares libres: { x, s, dir, sillon?, mesa?, yb? }
    let mesas = [];                         // mesitas del medio del café: { x, yb }
    let dj = null;                          // cabina del B2B: { x, w, centro }

    /* NPC: personajes con diálogos propios. No dan datos de producto inventados. */
    const npcs = [
        { id: "dami", nombre: "Dami", sexo: "masculino", sentada: true, linea: 0,
          top: { base: "#6b4a35", sombra: "#4f3526", alt: null },
          lineas: [
              "¡Hola! Vengo seguido a tomar un café acá. Es mi rincón favorito de la tienda.",
              "¿Ya pasaste por el probador? Está pasando las perchas, detrás de la cortina.",
              "Si dudás de talle, en la ficha completa de cada prenda está «¿Qué talle soy?».",
              "Sentate un rato si querés, el sillón de al lado está libre."
          ] },
        { id: "bruno", nombre: "Bruno", sexo: "masculino", sentada: false, linea: 0,
          x: 0, y: 134, dir: 1, mueve: false, paso: 0, t: 0, pausa: 1.5, objetivo: 0,
          top: { base: "#d8c3a5", sombra: "#bba584", alt: null },
          lineas: [
              "Estoy entre el negro y el melange… ¿vos cuál elegirías?",
              "Yo siempre miro la ficha antes de decidir: ahí se ve qué talles quedan.",
              "Esa percha de «Próximamente» me tiene intrigado.",
              "Cuando elijo, lo agrego a la bolsa y el pedido sale por WhatsApp. Re fácil."
          ] }
    ];
    const npc = id => npcs.find(n => n.id === id);

    function enBolsa(p) { return !!p && enProbador.some(x => x.id === p.id); }

    let todosProductos = [];
    function armarMundo(lista) {
        todosProductos = lista;
        const porCategoria = new Map();
        lista.forEach(p => {
            const cat = p.categoria || "Prendas";
            if (!porCategoria.has(cat)) porCategoria.set(cat, []);
            porCategoria.get(cat).push(p);
        });
        let x = 176;
        estantes = [];
        porCategoria.forEach((prods, cat) => {
            const w = Math.max(prods.length, 2) * PASO_PERCHA + 8;   // poco espacio vacío a los costados
            const desde = x + (w - prods.length * PASO_PERCHA) / 2 + PASO_PERCHA / 2;
            estantes.push({ x, w, titulo: cat, slots: prods.map((p, i) => ({ x: Math.round(desde + i * PASO_PERCHA), producto: p })) });
            x += w + 30;
        });
        /* Bruno camina solo entre las perchas con ropa */
        const bruno = npc("bruno");
        bruno.min = estantes[0].x + 6; bruno.max = x - 36;
        bruno.x = bruno.objetivo = Math.round((bruno.min + bruno.max) / 2);
        /* Probador apenas terminan las perchas con ropa */
        probador = { x: x - 6, w: 72 };
        x += 72 + 2;
        /* Percha vacía: lo que viene. No muestra prendas inventadas. Pegada al probador y al café,
           sin pared vacía en el medio (pedido del usuario). */
        estantes.push({ x, w: 3 * PASO_PERCHA + 12, titulo: "Proximamente", slots: [], vacio: 3 });
        x += 3 * PASO_PERCHA + 12 + 2;
        /* Cabina del B2B contra la pared, donde antes estaba el café */
        dj = { x, w: 176, centro: x + 88 };
        DJS.forEach(d => { d.x = dj.centro + d.dx; d.y = 104; });
        /* Mesitas y sillones repartidos en el piso, frente a la cabina */
        mesas = [
            { x: x + 36, yb: 148, sillones: true, npc: "dami" },   // Dami en el sillón de la izquierda
            { x: x + 126, yb: 142 },
            { x: x + 92, yb: 170 }
        ];
        x += 176;
        /* Café: solo el mostrador angosto con barista, pegado a la cabina */
        cafe = { x, w: 58, barra: x + 6 };
        asientos = [];
        mesas.forEach(m => {
            if (m.sillones) {
                const dami = npc(m.npc);
                dami.x = m.x - 20; dami.yb = m.yb;
                asientos.push({ x: m.x + 20, s: m.yb - 11, dir: -1, yb: m.yb, mesa: m, sillon: true });
            } else {
                asientos.push({ x: m.x - 13, s: m.yb - 11, dir: 1, yb: m.yb, mesa: m });
                asientos.push({ x: m.x + 13, s: m.yb - 11, dir: -1, yb: m.yb, mesa: m });
            }
        });
        x += 58;
        W = x + 34;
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
        nube(vx, 52, "vendedora");
        const tw = anchoTexto("Benev");
        texto("Benev", Math.round(m.x + m.w / 2 - tw / 2), 95, C.crema);
        if (cerca && cerca.tipo === "mostrador" && !(globo && globo.quien === "vendedora")) {
            const bx = vx + 6;
            r(bx, 48, anchoTexto("Hola") + 5, 9, "#fff");
            r(bx + 2, 57, 2, 2, "#fff");
            texto("Hola", bx + 3, 50, C.oscuro);
        }
    }

    function flecha(x, y = 33) {
        const b = sinMovimiento ? 0 : Math.round(Math.sin(reloj * 6));
        r(x - 2, y + b, 5, 1, C.oscuro); r(x - 1, y + 1 + b, 3, 1, C.oscuro); r(x, y + 2 + b, 1, 1, C.oscuro);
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
        const top = conTop ? colorDe(outfit.arriba) : { base: "#f1ede6", sombra: "#d6d0c6", alt: null };
        const pant = outfit.abajo ? colorDe(outfit.abajo) : null;
        if (sentado) return;   // sentado: se dibuja en su asiento (dibujarOcupante)
        dibujarPersona({
            x: jugador.x, y: jugador.y, dir: jugador.dir, sexo, anda: jugador.mueve, paso: jugador.paso,
            top, tipoTop: conTop ? tipoDe(outfit.arriba) : "remera", pant, logo: conTop,
            bolsa: enProbador.length > 0
        });
    }

    /* ── Café ── */
    function espejo(x, dir) {
        return {
            r: (off, yy, w, h, c) => r(dir > 0 ? x + off : x - off - w, yy, w, h, c),
            t: (off, yy, w, h, col) => tela(dir > 0 ? x + off : x - off - w, yy, w, h, col)
        };
    }
    /* Sillón; s es la altura del almohadón y las patas llegan a s + 11 */
    function dibujarSillon(x, dir, s) {
        const R = espejo(x, dir).r;
        R(-13, s - 17, 8, 2, "#4a3224");
        R(-12, s - 15, 6, 21, "#5d3f2d");
        R(-12, s, 25, 7, "#5d3f2d");
        R(-6, s - 1, 19, 3, "#7a5440");
        R(11, s - 4, 3, 10, "#4a3224");
        R(-10, s + 7, 2, 4, C.madera); R(9, s + 7, 2, 4, C.madera);
    }
    /* Persona sentada mirando hacia dir; o: { x, s, dir, sexo, top, pant, taza } */
    function dibujarSentado(o) {
        const { r: R, t: T } = espejo(o.x, o.dir), s = o.s, t = s - 12;
        const pant = o.pant || { base: "#2b2b30", sombra: "#1d1d21", alt: null };
        const fem = o.sexo === "femenino";
        if (fem) R(-5, t - 10, 11, 13, C.pelo);
        T(-6, t, 12, 11, o.top);
        T(-2, s - 3, 12, 4, pant);
        T(8, s + 1, 4, 8, pant);
        R(8, s + 9, 6, 2, C.oscuro);
        T(3, t + 1, 2, 6, o.top);
        R(3, t + 6, 6, 2, o.top.base);
        R(9, t + 6, 2, 2, C.piel);
        if (o.taza) { R(9, t + 3, 3, 3, C.crema); R(9, t + 3, 3, 1, "#6b4a35"); }
        R(-1, t - 1, 2, 1, C.piel);
        R(-4, t - 7, 8, 6, C.piel);
        if (fem) { R(-4, t - 9, 8, 2, C.pelo); R(-4, t - 7, 1, 2, C.pelo); R(1, t - 2, 3, 1, "#c98f78"); }
        else { R(-4, t - 9, 8, 3, C.pelo); R(-4, t - 7, 1, 3, C.pelo); }
        R(0, t - 5, 1, 1, C.oscuro); R(3, t - 5, 1, 1, C.oscuro);
    }
    /* Nubecita "…" arriba de quien tiene algo para decir, al pasar cerca (sin el texto) */
    function nube(x, y, quien) {
        if (Math.abs(jugador.x - x) < 52 && !(globo && globo.quien === quien)) burbuja(x + 2, y);
    }
    function burbuja(x, y) {
        r(x, y, 13, 7, "#fff"); r(x + 2, y + 7, 2, 2, "#fff");
        r(x + 3, y + 3, 1, 1, C.oscuro); r(x + 6, y + 3, 1, 1, C.oscuro); r(x + 9, y + 3, 1, 1, C.oscuro);
    }
    /* Mostrador angosto del café con barista y cartel vertical CAFE */
    const BARRA_W = 40;
    function dibujarBarra() {
        const bx = cafe.barra, cx = bx + BARRA_W / 2;
        /* cartel vertical: las letras una abajo de la otra */
        r(bx - 14, 14, 11, 33, C.oscuro);
        [..."CAFE"].forEach((l, i) => texto(l, bx - 10, 18 + i * 7, C.crema));
        /* lámpara */
        r(cx, 6, 1, 24, C.oscuro); r(cx - 5, 30, 11, 4, C.beige); r(cx - 3, 34, 7, 1, "#fff6d8");
        /* estante con tazas */
        r(bx + 2, 52, BARRA_W - 4, 2, C.madera);
        for (let i = 0; i < 4; i++) r(bx + 5 + i * 8, 48, 4, 4, C.crema);
        /* barista detrás del mostrador */
        const b = barista;
        dibujarPersona({ x: cx + 4, y: 97, dir: -1, sexo: "femenino", anda: false, paso: 0,
                         top: { base: "#6b4a35", sombra: "#4f3526", alt: null }, tipoTop: "remera", logo: true });
        r(cx - 1, 80, 10, 4, C.beige);                                     // delantal
        /* mostrador: cafetera y vasitos arriba */
        r(bx + 3, 72, 13, 10, C.oscuro); r(bx + 5, 74, 9, 3, C.beige); r(bx + 8, 78, 3, 4, C.crema);
        r(bx + BARRA_W - 10, 78, 4, 4, C.crema); r(bx + BARRA_W - 10, 78, 4, 1, "#6b4a35");
        r(bx, 82, BARRA_W, 3, C.madera);
        r(bx + 2, 85, BARRA_W - 4, PISO + 2 - 85, C.zocalo);
        r(bx + 6, 90, BARRA_W - 12, 1, "#4a3224"); r(bx + 6, 100, BARRA_W - 12, 1, "#4a3224");
        nube(cx + 4, 52, b);
    }
    const barista = { nombre: "Barista", linea: 0, lineas: [
        "¡Hola! ¿Un cafecito? Sentate donde quieras y disfrutá el set.",
        "Los sillones y las mesitas son para quedarse un rato, sin apuro.",
        "Si te gustó algo de las perchas, agregalo a la bolsa: el pedido sale por WhatsApp."
    ] };
    /* Quien esté sentado en el asiento i: vos o una visita (un poco translúcida) */
    function dibujarOcupante(i) {
        const a = asientos[i];
        if (sentado && miAsiento === i) {
            dibujarSentado({ x: a.x, s: a.s, dir: a.dir, sexo, taza: true,
                             top: outfit.arriba ? colorDe(outfit.arriba) : { base: "#f1ede6", sombra: "#d6d0c6", alt: null },
                             pant: outfit.abajo ? colorDe(outfit.abajo) : null });
            return;
        }
        const v = Compartida.ocupante(i);
        if (!v) return;
        ctx.globalAlpha = 0.85;
        dibujarSentado({ x: a.x, s: a.s, dir: a.dir, sexo: v.sexo, top: v.top, pant: v.pant, taza: true });
        ctx.globalAlpha = 1;
    }
    /* Silla de madera; a.x es el centro del asiento y el respaldo queda atrás */
    function dibujarSilla(a) {
        const R = espejo(a.x, a.dir).r, s = a.s;
        R(-8, s - 14, 2, 25, C.madera);
        R(-8, s - 14, 2, 1, C.maderaClara);
        R(-8, s, 16, 2, C.maderaClara);
        R(-8, s + 2, 16, 1, C.madera);
        R(6, s + 2, 2, 9, C.madera);
    }
    /* Mesita con sus sillas o sillones (y Dami, si es su mesa) */
    function dibujarMesa(m) {
        ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fillRect(m.x - 26, m.yb - 1, 52, 2);
        if (m.npc) {
            const d = npc(m.npc);
            dibujarSillon(d.x, 1, m.yb - 11);
            dibujarSentado({ x: d.x, s: m.yb - 11, dir: 1, sexo: d.sexo, top: d.top, taza: true });
            nube(d.x, m.yb - 45, d);
        }
        asientos.forEach((a, i) => {
            if (a.mesa !== m) return;
            if (a.sillon) dibujarSillon(a.x, a.dir, a.s); else dibujarSilla(a);
            dibujarOcupante(i);
        });
        const t = m.yb - 15;
        r(m.x - 8, t, 17, 3, C.madera); r(m.x - 7, t, 15, 1, C.maderaClara);
        r(m.x - 1, t + 3, 3, 11, C.madera); r(m.x - 5, m.yb - 2, 11, 2, C.madera);
        r(m.x - 5, t - 3, 3, 3, C.crema); r(m.x - 5, t - 3, 3, 1, "#6b4a35"); r(m.x + 3, t - 3, 3, 3, C.crema);
        asientos.forEach((a, i) => {
            if (a.mesa === m && cerca && cerca.tipo === "sillon" && cerca.asiento === i) flecha(a.x, a.s - 30);
        });
    }
    /* Ventanita a la entrada (entre el mostrador y las perchas): por ella se ve el taller */
    const VENTANA = { x: 136, w: 30, centro: 151 };
    let secretoContado = false;   // se vuelve true cuando Pedro cuenta lo de la ventanita
    function dibujarVentana() {
        const x = VENTANA.x;
        r(x, 36, 30, 40, C.madera);
        r(x + 3, 39, 24, 34, "#f1e4c6");                          // luz cálida de adentro
        r(x + 3, 39, 24, 13, "#e6d8bd");                          // pared del fondo
        r(x + 14, 39, 1, 5, C.oscuro); r(x + 12, 44, 5, 2, C.beige);
        r(x + 5, 60, 20, 2, "#8a6a4a"); r(x + 6, 62, 1, 11, "#6a4d38"); r(x + 23, 62, 1, 11, "#6a4d38");
        r(x + 7, 51, 3, 3, C.piel); r(x + 6, 54, 5, 6, "#1f1f22");   // alguien trabajando
        r(x + 19, 52, 3, 3, C.piel); r(x + 18, 55, 5, 5, "#d8c3a5");
        r(x + 13, 58, 4, 2, "#d8c3a5");
        r(x + 14, 39, 2, 34, C.madera); r(x + 3, 55, 24, 2, C.madera);   // marco en cruz
        r(x + 5, 41, 1, 6, "rgba(255,255,255,.55)"); r(x + 18, 41, 1, 4, "rgba(255,255,255,.55)");
        r(x - 2, 76, 34, 3, C.madera); r(x - 2, 76, 34, 1, C.maderaClara);
        if (cerca && cerca.tipo === "ventana") flecha(VENTANA.centro, 26);
    }

    /* Plantita en la entrada, adelante a la izquierda */
    function dibujarPlantaEntrada() {
        r(5, 152, 6, 7, "#5d6b4a"); r(19, 150, 6, 8, "#6f7e58");
        r(7, 146, 16, 18, "#5d6b4a"); r(10, 140, 10, 9, "#6f7e58"); r(13, 137, 4, 4, "#7d8c64");
        r(7, 164, 16, 2, "#4a3224");
        r(8, 166, 14, 10, C.zocalo); r(8, 166, 14, 1, "#5a463a");
        ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.fillRect(7, 176, 16, 2);
    }

    /* ── Cabina del B2B, contra la pared: Pedro Gorosito x Gian Chiarelli ── */
    const DJS = [
        { nombre: "Pedro", dx: -30, dir: 1, linea: 0, secreto: 0, top: { base: "#1f1f22", sombra: "#0e0e10", alt: null },
          lineas: [
              "Te cuento un secreto: asomate a la ventanita que está entre el mostrador y las perchas, a la entrada, y mirá lo que se viene.",
              "Con Gian nos vamos turnando los temas: eso es un B2B.",
              "Si la música te queda fuerte, bajala con el control de volumen de arriba."
          ] },
        { nombre: "Gian", dx: 30, dir: -1, linea: 0, top: { base: "#f1ede6", sombra: "#d6d0c6", alt: null },
          lineas: [
              "¡Bienvenido al B2B! Quedate a escuchar un rato.",
              "Pedro tiene un secreto… preguntale a él.",
              "Si te gusta el set, sentate en una mesita frente a la cabina."
          ] }
    ];
    function pulso() {
        /* pulso de la música: más rápido cuando suena; quieto con movimiento reducido */
        return sinMovimiento ? 0 : Math.floor(reloj * (Musica.sonando() ? 124 : 96) / 60);
    }
    function dibujarDJ(x, y, dir, top, brazoArriba, scratch) {
        tela(x - 6, y - 24, 12, 11, top);
        r(x - 1, y - 25, 2, 1, C.piel);
        r(x - 4, y - 31, 8, 6, C.piel);
        r(x - 4, y - 33, 8, 3, C.pelo);
        r(dir > 0 ? x - 4 : x + 3, y - 31, 1, 3, C.pelo);
        const ex = dir > 0 ? 1 : -1;
        r(x - 2 + ex, y - 29, 1, 1, C.oscuro); r(x + 1 + ex, y - 29, 1, 1, C.oscuro);
        /* auriculares */
        r(x - 5, y - 34, 10, 1, C.oscuro); r(x - 5, y - 33, 1, 4, C.oscuro); r(x + 4, y - 33, 1, 4, C.oscuro);
        /* brazos: el de adelante trabaja el plato; el otro, en el mixer o arriba */
        const fx = dir > 0 ? x + 6 : x - 8, bx = dir > 0 ? x - 8 : x + 6;
        tela(fx, y - 24, 2, 5, top);
        r(fx + (dir > 0 ? 1 : -1) * (2 + scratch), y - 19, 3, 2, top.base);
        r(fx + (dir > 0 ? 4 : -3) + (dir > 0 ? 1 : -1) * scratch, y - 19, 2, 2, C.piel);
        if (brazoArriba) {
            tela(bx, y - 39, 2, 15, top);
            r(bx, y - 41, 2, 2, C.piel);
        } else {
            tela(bx, y - 24, 2, 5, top);
            r(bx, y - 19, 2, 5, C.piel);
        }
    }
    function dibujarCabina() {
        const cx = dj.centro, b = pulso(), suena = Musica.sonando();
        const t = "Pedro Gorosito x Gian Chiarelli", tw = anchoTexto(t);
        /* dos lámparas con su luz cálida sobre los DJ */
        DJS.forEach(d => {
            const lx = cx + d.dx;
            r(lx, 6, 1, 30, C.oscuro); r(lx - 5, 36, 11, 4, C.beige); r(lx - 3, 40, 7, 1, "#fff6d8");
            ctx.fillStyle = "rgba(255,240,200,.10)";
            for (let k = 0; k < 50; k++) ctx.fillRect(Math.round(lx - 3 - k / 4), 41 + k, Math.round(7 + k / 2), 1);
        });
        r(cx - tw / 2 - 4, 18, tw + 8, 9, C.oscuro);
        texto(t, Math.round(cx - tw / 2), 20, C.crema);
        /* parlantes contra la pared, a los costados */
        [cx - 82, cx + 68].forEach(px => {
            r(px, 68, 14, PISO + 2 - 68, C.oscuro); r(px + 1, 69, 12, 1, "#2e2822");
            const g = suena && !sinMovimiento && b % 2 ? 1 : 0;
            r(px + 4, 74, 6, 6, "#3a332d"); r(px + 6, 76, 2, 2, "#5a5048");
            r(px + 3 - g, 88 - g, 8 + g * 2, 8 + g * 2, "#3a332d"); r(px + 6, 91, 2, 2, "#5a5048");
        });
        /* Pedro y Gian detrás de la mesa */
        DJS.forEach((d, k) => {
            const y = 104 + ((b + k) % 2 && !sinMovimiento ? 1 : 0);
            const arriba = suena && !sinMovimiento && ((b >> 1) + k * 3) % 6 === 0;
            const scratch = sinMovimiento ? 0 : ((b + k) % 2 ? 1 : 0);
            dibujarDJ(cx + d.dx, y, d.dir, d.top, arriba, scratch);
            nube(cx + d.dx, 55, d);
        });
        /* bandejas y mixer */
        [cx - 50, cx + 24].forEach((dx, k) => {
            r(dx, 85, 26, 5, "#26221f"); r(dx + 3, 84, 20, 2, "#111");
            const giro = suena && !sinMovimiento ? Math.floor(reloj * 10 + k * 7) % 18 : 9;
            r(dx + 4 + giro, 84, 2, 1, C.beige);
        });
        r(cx - 12, 82, 24, 8, "#26221f");
        for (let i = 0; i < 5; i++) {
            const h = suena ? 1 + ((b * 7 + i * 3) % 4) : 1;
            r(cx - 9 + i * 4, 88 - h, 2, h, i === 4 ? "#e0b46a" : C.beige);
        }
        /* mesa de la cabina, pegada a la pared, con los nombres grandes */
        r(cx - 62, 90, 124, 4, "#2b2622"); r(cx - 62, 90, 124, 1, "#4a3f36");
        r(cx - 62, 94, 124, PISO + 2 - 94, C.oscuro);
        texto("Pedro", cx - 30 - Math.round(anchoTexto("Pedro", 2) / 2), 99, C.crema, 2);
        texto("Gian", cx + 30 - Math.round(anchoTexto("Gian", 2) / 2), 99, C.crema, 2);
        texto("B2B", cx - Math.round(anchoTexto("B2B") / 2), 102, C.beige);
    }
    function dibujarBruno() {
        const n = npc("bruno");
        dibujarPersona({ x: n.x, y: n.y, dir: n.dir, sexo: n.sexo, anda: n.mueve, paso: n.paso,
                         top: n.top, tipoTop: "remera", logo: false });
        nube(n.x + 1, n.y - 45, n);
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
        dibujarVentana();
        estantes.forEach(dibujarEstante);
        dibujarCabina();
        dibujarBarra();
        dibujarProbador(!!cambio);
        /* Personas de pie: la que está más adelante se dibuja encima */
        const bruno = npc("bruno");
        const parados = [{ y: bruno.y, f: dibujarBruno }, { y: sentado ? 0 : jugador.y + 0.01, f: dibujarJugador }];
        Compartida.visibles().forEach(o => { if (!o.sentado) parados.push({ y: o.y, f: () => dibujarVisita(o) }); });
        mesas.forEach(m => parados.push({ y: m.yb, f: () => dibujarMesa(m) }));
        parados.push({ y: 176, f: dibujarPlantaEntrada });
        parados.sort((a, b) => a.y - b.y).forEach(p => p.f());
        if (cambio) {
            const p = probador, ancho = p.w - 8;
            let k = 1;
            if (cambio.fase === "cerrar") k = Math.min(1, cambio.t / 0.3);
            if (cambio.fase === "abrir") k = 1 - Math.min(1, cambio.t / 0.3);
            dibujarCortina(Math.max(14, Math.round(14 + (ancho - 14) * k)), PISO + 16);
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ubicarGlobo();
    }

    /* ── Entrada ── */
    const teclas = new Set();
    const soltadas = new Set();   // se quitan después del próximo cuadro: un toque corto igual da un paso
    const joy = { x: 0, y: 0 };   // joystick táctil: -1..1 en cada eje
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

    /* Joystick táctil */
    const joyBase = document.getElementById("haul-joystick");
    const joyPerilla = document.getElementById("haul-joystick-perilla");
    let joyPuntero = null;
    function soltarJoystick() {
        joyPuntero = null; joy.x = 0; joy.y = 0;
        joyPerilla.style.transform = "";
        joyBase.classList.remove("activo");
    }
    function moverJoystick(ev) {
        const rect = joyBase.getBoundingClientRect();
        const radio = rect.width / 2 - 14;
        let dx = ev.clientX - (rect.left + rect.width / 2);
        let dy = ev.clientY - (rect.top + rect.height / 2);
        const d = Math.hypot(dx, dy);
        if (d > radio) { dx = dx / d * radio; dy = dy / d * radio; }
        joyPerilla.style.transform = `translate(${dx}px, ${dy}px)`;
        const k = Math.hypot(dx, dy) / radio;
        /* zona muerta chica para que no camine solo */
        joy.x = k < 0.2 ? 0 : dx / radio;
        joy.y = k < 0.2 ? 0 : dy / radio;
    }
    joyBase.addEventListener("pointerdown", ev => {
        ev.preventDefault();
        joyPuntero = ev.pointerId;
        try { joyBase.setPointerCapture(ev.pointerId); } catch (e) { /* sin captura igual funciona */ }
        joyBase.classList.add("activo");
        destino = null;
        moverJoystick(ev);
    });
    joyBase.addEventListener("pointermove", ev => { if (ev.pointerId === joyPuntero) moverJoystick(ev); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(t =>
        joyBase.addEventListener(t, ev => { if (ev.pointerId === joyPuntero) soltarJoystick(); }));
    document.getElementById("haul-accion").addEventListener("click", accionar);

    /* Tocar o hacer clic: caminar hasta ahí (y abrir si era una prenda o el probador) */
    canvas.addEventListener("pointerdown", ev => {
        if (!cargado || cambio) return;
        /* En celular y tablet se camina solo con el joystick: tocar la sala movía al personaje sin querer */
        if (ev.pointerType !== "mouse") return;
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
        const bruno = npc("bruno");
        if (!accion && Math.abs(wx - bruno.x) <= 9 && wy >= bruno.y - 36 && wy <= bruno.y + 2) {
            accion = { tipo: "npc" }; tx = bruno.x + (jugador.x < bruno.x ? -14 : 14); ty = bruno.y;
        }
        const dami = npc("dami");
        if (!accion && Math.abs(wx - dami.x) <= 12 && wy >= dami.yb - 34 && wy <= dami.yb + 2) {
            accion = { tipo: "npc" }; tx = dami.x + 14; ty = Math.min(Y_MAX, dami.yb + 3);
        }
        asientos.forEach(a => {
            if (!accion && Math.abs(wx - a.x) <= 10 && wy >= a.s - 22 && wy <= a.yb + 2) {
                accion = { tipo: "sillon" }; tx = a.x - a.dir * 6; ty = Math.min(Y_MAX, a.yb + 3);
            }
        });
        if (!accion && wx >= VENTANA.x && wx <= VENTANA.x + VENTANA.w && wy >= 30 && wy < 82) {
            accion = { tipo: "ventana" }; tx = VENTANA.centro; ty = 128;
        }
        DJS.forEach(d => {
            if (!accion && Math.abs(wx - d.x) <= 9 && wy >= 62 && wy <= 104) { accion = { tipo: "npc" }; tx = d.x; ty = 126; }
        });
        if (!accion && wx >= cafe.barra && wx <= cafe.barra + BARRA_W && wy < PISO + 6) {
            accion = { tipo: "barista" }; tx = cafe.barra + BARRA_W / 2; ty = 126;
        }
        destino = { x: tx, y: ty, accion };
    });

    /* ── Lógica ── */
    function actualizar(dt) {
        reloj += dt;
        actualizarBruno(dt);
        if (cambio) { avanzarCambio(dt); return; }
        let dx = 0, dy = 0;
        if (teclas.has("left")) dx -= 1;
        if (teclas.has("right")) dx += 1;
        if (teclas.has("up")) dy -= 1;
        if (teclas.has("down")) dy += 1;
        dx += joy.x; dy += joy.y;
        soltadas.forEach(k => teclas.delete(k));
        soltadas.clear();
        if (sentado) {
            if (!dx && !dy && !destino) { calcularCerca(); return; }
            levantarse();
        }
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
            const n = Math.max(1, Math.hypot(dx, dy));   // el joystick permite caminar despacio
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
        if (sentado) cerca = { tipo: "levantarse" };
        const bruno = npc("bruno");
        if (!cerca && Math.abs(jugador.x - bruno.x) < 18 && Math.abs(jugador.y - bruno.y) < 12) cerca = { tipo: "npc", npc: bruno };
        const dami = npc("dami");
        if (!cerca && Math.abs(jugador.x - (dami.x + 10)) < 14 && Math.abs(jugador.y - (dami.yb + 3)) < 10) cerca = { tipo: "npc", npc: dami };
        if (!cerca) {
            let mejor = 10;
            asientos.forEach((a, i) => {
                if (Math.abs(jugador.y - (a.yb + 3)) >= 8) return;
                const d = Math.abs(jugador.x - a.x);
                if (d < mejor) { mejor = d; cerca = { tipo: "sillon", asiento: i }; }
            });
        }
        if (!cerca && jugador.y <= 136 && Math.abs(jugador.x - (cafe.barra + BARRA_W / 2)) < 22) cerca = { tipo: "barista" };
        if (!cerca && jugador.y <= 136) DJS.forEach(d => { if (!cerca && Math.abs(jugador.x - d.x) < 14) cerca = { tipo: "npc", npc: d }; });
        if (!cerca && jugador.y <= 146) {
            let mejor = 13;
            estantes.forEach(e => e.slots.forEach(s => {
                const d = Math.abs(jugador.x - s.x);
                /* Percha vacía de una prenda que está en la bolsa: se puede devolver */
                if (d < mejor) { mejor = d; cerca = { tipo: enBolsa(s.producto) ? "devolver" : "prenda", slot: s }; }
            }));
            if (!cerca && Math.abs(jugador.x - (mostrador.x + 31)) < 26) cerca = { tipo: "mostrador" };
            if (!cerca && Math.abs(jugador.x - VENTANA.centro) < 14) cerca = { tipo: "ventana" };
        }
        if (!cerca && jugador.x > probador.x + 8 && jugador.x < probador.x + probador.w - 8) cerca = { tipo: "probador" };
        const btn = document.getElementById("haul-accion");
        const ACCION = { prenda: "Ver", devolver: "Devolver", probador: "Probar", mostrador: "Hablar",
                         npc: "Hablar", sillon: "Sentarse", levantarse: "Pararse", barista: "Hablar", ventana: "Mirar" };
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
        } else if (cerca.tipo === "npc") {
            avisar(`${cerca.npc.nombre} — ${tecla("Hablar")} para hablar.`);
        } else if (cerca.tipo === "sillon") {
            avisar(`${asientos[cerca.asiento].sillon ? "Sillón libre" : "Silla libre"} — ${tecla("Sentarse")} para tomar un café.`);
        } else if (cerca.tipo === "barista") {
            avisar(`Barista — ${tecla("Hablar")} para hablar.`);
        } else if (cerca.tipo === "ventana") {
            avisar(`Ventanita — ${tecla("Mirar")} para asomarte.`);
        } else if (cerca.tipo === "levantarse") {
            avisar(`Estás tomando un café. Movete o ${esTactil ? "tocá «Pararse»" : "presioná E"} para levantarte.`);
        } else {
            avisar(`Probador — ${tecla("Probar")} para entrar.`);
        }
    }

    function accionar() {
        if (!cerca || cambio || dialogoAbierto()) return;
        teclas.clear();
        soltarJoystick();
        if (cerca.tipo === "prenda") abrirPrenda(cerca.slot.producto);
        else if (cerca.tipo === "devolver") devolver(cerca.slot.producto);
        else if (cerca.tipo === "npc") hablar(cerca.npc);
        else if (cerca.tipo === "sillon") sentarse(cerca.asiento);
        else if (cerca.tipo === "ventana") {
            /* la ventanita se destraba recién cuando Pedro te cuenta el secreto */
            if (secretoContado) { Ventana.abrir(); medir("ventana"); }
            else {
                const t = "Para asomarte a la ventanita, primero hablá con Pedro, el DJ.";
                decir("ventana", "Ventanita", () => ({ x: VENTANA.centro, y: 36 }), t);
                avisarFijo(t);
            }
        }
        else if (cerca.tipo === "barista") {
            const cx = cafe.barra + BARRA_W / 2;
            decir(barista, "Barista", () => ({ x: cx, y: 58 }), barista.lineas[barista.linea]);
            barista.linea = (barista.linea + 1) % barista.lineas.length;
        }
        else if (cerca.tipo === "levantarse") levantarse();
        else if (cerca.tipo === "mostrador") decir("vendedora", "Vendedora", () => ({ x: mostrador.x + 31, y: 58 }), "¡Hola! Te damos la bienvenida a Benev. Mirá las perchas, llevá lo que quieras al probador y, cuando elijas tu talle, el pedido se hace por WhatsApp desde la bolsa.");
        else abrirProbador();
    }

    /* Globo de diálogo: una sola conversación a la vez, arriba de quien habla */
    const globoEl = document.getElementById("haul-globo");
    let globo = null;   // { quien, ancla(), hasta }
    function decir(quien, nombre, ancla, texto) {
        globo = { quien, ancla, hasta: reloj + Math.max(4, texto.length / 14) };
        globoEl.textContent = "";
        const n = document.createElement("strong");
        n.textContent = nombre;
        globoEl.append(n, document.createTextNode(texto));
        globoEl.hidden = false;
        avisarFijo(`Hablando con ${nombre}.`);
        ubicarGlobo();
    }
    function ubicarGlobo() {
        if (!globo) return;
        const a = globo.ancla();
        if (reloj > globo.hasta || Math.abs(jugador.x - a.x) > 70 || cambio) {
            globo = null; globoEl.hidden = true; return;
        }
        const w = canvas.clientWidth, h = canvas.clientHeight, bw = globoEl.offsetWidth;
        const x = (a.x - camX) / VW * w;
        const left = Math.max(bw / 2 + 4, Math.min(w - bw / 2 - 4, x));
        globoEl.style.left = left + "px";
        globoEl.style.top = Math.max(globoEl.offsetHeight + 4, a.y / VH * h) + "px";
        /* la colita sigue apuntando a quien habla aunque el globo se corra para no salirse */
        globoEl.style.setProperty("--cola", Math.max(12, Math.min(bw - 12, bw / 2 + (x - left))) + "px");
    }

    function hablar(n) {
        const ancla = n.sentada ? () => ({ x: n.x, y: n.yb - 37 }) : () => ({ x: n.x, y: n.y - 38 });
        decir(n, n.nombre, ancla, n.lineas[n.linea]);
        if (n.secreto === n.linea) secretoContado = true;
        n.linea = (n.linea + 1) % n.lineas.length;
    }
    function sentarse(i) {
        const a = asientos[i];
        if (Compartida.ocupante(i)) {
            avisarFijo(a.sillon ? "El sillón está ocupado por otra persona. Probá en un ratito." : "Esa silla está ocupada. Probá con otra.");
            return;
        }
        sentado = true; miAsiento = i; destino = null;
        jugador.mueve = false;
        avisarFijo("Te sentaste a tomar un café. Movete para levantarte.");
    }
    function levantarse() {
        sentado = false;
        const a = asientos[miAsiento];
        jugador.x = a.x - a.dir * 6; jugador.y = Math.min(Y_MAX, a.yb + 3); jugador.dir = a.dir;
        avisoFijoHasta = 0;
    }

    /* Bruno recorre las perchas: camina, se detiene a mirar y sigue. Si te acercás, se frena y te mira. */
    function actualizarBruno(dt) {
        const n = npc("bruno");
        if (!cargado) return;
        if ((cerca && cerca.npc === n) || (globo && globo.quien === n)) { n.mueve = false; n.dir = jugador.x < n.x ? -1 : 1; return; }
        if (n.pausa > 0) { n.pausa -= dt; n.mueve = false; return; }
        const d = n.objetivo - n.x;
        if (Math.abs(d) < 1) {
            n.pausa = 1.5 + Math.random() * 3;
            n.objetivo = Math.round(n.min + Math.random() * (n.max - n.min));
            n.mueve = false;
            return;
        }
        n.mueve = true;
        n.dir = d > 0 ? 1 : -1;
        n.x += n.dir * Math.min(Math.abs(d), 22 * dt);
        n.t += dt;
        if (n.t > 0.2) { n.t = 0; n.paso = 1 - n.paso; }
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
    [dlgPrenda, dlgProbador, document.getElementById("haul-ventana")].forEach(d => {
        d.addEventListener("close", () => canvas.focus({ preventScroll: true }));
        d.addEventListener("click", ev => { if (ev.target === d) d.close(); });
    });

    /* Métricas anónimas del Haul: solo un contador por día y evento (sin datos de la persona) */
    function medir(evento) {
        if (typeof supabaseClient === "undefined") return;
        if (evento === "entrada" || evento === "ventana") {
            const k = "benev-haul-medido-" + evento;
            try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch (e) { /* sin storage: se cuenta igual */ }
        }
        supabaseClient.rpc("sumar_haul", { p_evento: evento }).then(() => {}, () => {});
    }

    async function abrirPrenda(p) {
        medir("prenda");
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
        if (window.cart) { window.cart.add(p, v); medir("carrito"); }
    });

    document.getElementById("haul-llevar").addEventListener("click", () => {
        const p = prendaAbierta;
        if (!p) return;
        if (!enBolsa(p)) { enProbador.push(p); medir("probador"); }
        dlgPrenda.close();
        avisarFijo(`Guardaste «${p.nombre}» en la bolsa (${enProbador.length}). El probador está pasando las perchas.`);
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
        Compartida.tick(dt);
        Ventana.tick(dt);
        Musica.tick();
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
        medir("entrada");
        calcularCerca();
        Compartida.iniciar();
        requestAnimationFrame(bucle);
    }

    /*==================================
    TIENDA COMPARTIDA (F7-T4)
    Canal en vivo de Supabase Realtime (broadcast + presence): cada visita
    comparte solo posición, personaje, prendas puestas (por id del catálogo)
    y si lleva bolsa. Sin nombres, sin chat y sin guardar nada en la base.
    Lo recibido se valida: las prendas se buscan en el catálogo local.
    ==================================*/
    const Compartida = (function () {
        const PREF = "benev-haul-compartida";
        const MAX_VISIBLES = 20;
        const miId = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Math.random()).slice(2);
        const remotos = new Map();          // id → estado
        let canal = null, conectado = false, acumulado = 0, desdeEnvio = 99, ultimoEnviado = "";
        const check = document.getElementById("haul-compartida");
        const estadoEl = document.getElementById("haul-compartida-estado");

        function estado(t) { if (estadoEl.textContent !== t) estadoEl.textContent = t; }
        function contar() {
            if (!conectado) return;
            const n = remotos.size;
            estado(n === 0 ? "Por ahora no hay nadie más en la tienda." :
                   n === 1 ? "Hay 1 persona más recorriendo la tienda." :
                             `Hay ${n} personas más recorriendo la tienda.`);
        }
        function producto(id) { return todosProductos.find(p => p.id === id) || null; }
        function numero(v, min, max) { return typeof v === "number" && isFinite(v) ? Math.max(min, Math.min(max, v)) : null; }

        function recibir(p) {
            if (!p || typeof p.id !== "string" || p.id.length > 64 || p.id === miId) return;
            const x = numero(p.x, 0, W), y = numero(p.y, Y_MIN, Y_MAX);
            if (x === null || y === null) return;
            const arriba = producto(p.a), abajo = producto(p.b);
            let o = remotos.get(p.id);
            if (!o) { o = { x, y, paso: 0, t: 0 }; remotos.set(p.id, o); contar(); }
            o.tx = x; o.ty = y;
            o.dir = p.dir === -1 ? -1 : 1;
            o.sexo = p.s === "femenino" ? "femenino" : "masculino";
            o.sentado = p.sentado === true;
            /* asiento: 0 es el sillón libre junto a Dami (las versiones anteriores no lo mandan) */
            o.asiento = o.sentado ? (Number.isInteger(p.as) && p.as >= 0 && p.as < asientos.length ? p.as : 0) : -1;
            o.bolsa = p.bolsa === true;
            o.top = arriba ? colorDe(arriba) : { base: "#f1ede6", sombra: "#d6d0c6", alt: null };
            o.tipoTop = arriba ? tipoDe(arriba) : "remera";
            o.logo = !!arriba;
            o.pant = abajo ? colorDe(abajo) : null;
            o.ultimo = performance.now();
        }

        function datosLocales() {
            return {
                id: miId, x: Math.round(jugador.x), y: Math.round(jugador.y), dir: jugador.dir,
                s: sexo, sentado, as: sentado ? miAsiento : null,
                a: outfit.arriba ? outfit.arriba.id : null, b: outfit.abajo ? outfit.abajo.id : null,
                bolsa: enProbador.length > 0
            };
        }
        function enviar(forzar) {
            if (!conectado || (document.hidden && !forzar)) return;   // en segundo plano solo responde a quien entra
            const d = datosLocales(), json = JSON.stringify(d);
            if (!forzar && json === ultimoEnviado && desdeEnvio < 4) return;
            ultimoEnviado = json; desdeEnvio = 0;
            canal.send({ type: "broadcast", event: "pos", payload: d });
        }

        function conectar() {
            if (canal || typeof supabaseClient === "undefined") return;
            estado("Conectando…");
            canal = supabaseClient.channel("haul-benev", {
                config: { broadcast: { self: false, ack: false }, presence: { key: miId } }
            });
            canal
                .on("broadcast", { event: "pos" }, ({ payload }) => recibir(payload))
                .on("presence", { event: "join" }, ({ key }) => { if (key !== miId) enviar(true); })
                .on("presence", { event: "leave" }, ({ key }) => { remotos.delete(key); contar(); })
                .subscribe(async status => {
                    if (status === "SUBSCRIBED") {
                        conectado = true;
                        try { await canal.track({ en: Date.now() }); } catch (e) { /* sin presencia igual se ven por posición */ }
                        contar();
                        enviar(true);
                    } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
                        conectado = false;
                        estado("No pudimos conectar la tienda compartida. Reintentando…");
                    } else if (status === "CLOSED") {
                        conectado = false;
                    }
                });
        }
        function desconectar() {
            if (canal) supabaseClient.removeChannel(canal);
            canal = null; conectado = false; remotos.clear();
            estado("Tienda compartida apagada.");
        }

        let activa = true;
        try { activa = localStorage.getItem(PREF) !== "0"; } catch (e) { /* sin almacenamiento: queda activada */ }
        check.checked = activa;
        check.addEventListener("change", () => {
            activa = check.checked;
            try { localStorage.setItem(PREF, activa ? "1" : "0"); } catch (e) { /* nada */ }
            if (activa) conectar(); else desconectar();
        });
        window.addEventListener("pagehide", () => { if (canal) supabaseClient.removeChannel(canal); });
        document.addEventListener("visibilitychange", () => { if (!document.hidden) enviar(true); });

        return {
            iniciar() { if (activa) conectar(); else estado("Tienda compartida apagada."); },
            tick(dt) {
                if (!conectado) return;
                acumulado += dt; desdeEnvio += dt;
                if (acumulado >= 0.25) { acumulado = 0; enviar(false); }   // hasta 4 envíos por segundo, solo si cambió algo
                const ahora = performance.now();
                remotos.forEach((o, id) => {
                    if (ahora - o.ultimo > 15000) { remotos.delete(id); contar(); return; }
                    const dx = o.tx - o.x, dy = o.ty - o.y;
                    const k = Math.min(1, dt * 10);
                    o.x += dx * k; o.y += dy * k;
                    o.mueve = Math.hypot(dx, dy) > 0.6;
                    o.t += dt;
                    if (o.mueve && o.t > 0.16) { o.t = 0; o.paso = 1 - o.paso; }
                });
            },
            visibles() {
                if (!conectado) return [];
                return [...remotos.values()]
                    .sort((a, b) => Math.abs(a.x - jugador.x) - Math.abs(b.x - jugador.x))
                    .slice(0, MAX_VISIBLES);
            },
            ocupante(i) { return this.visibles().find(o => o.sentado && o.asiento === i) || null; }
        };
    })();

    /*==================================
    MÚSICA DEL B2B (F7-T5)
    Set de Pedro Gorosito x Gian Chiarelli, servido desde el propio sitio (media-src 'self').
    Suena en todo el Haul: muy bajito lejos de la cabina y más fuerte al acercarse, sin
    pasar del volumen elegido (arranca en la mitad y se recuerda). Los navegadores no dejan
    sonar nada hasta el primer toque, clic o tecla, así que empieza ahí. «Pausar» la apaga
    y también se recuerda. Como una radio, entra en el momento del set que corresponde a la
    hora. El volumen va por Web Audio porque en iPhone audio.volume no se puede cambiar.
    ==================================*/
    const Musica = (function () {
        const SRC = "assets/audio/b2b-pedro-gorosito-gian-chiarelli.m4a";
        const PREF = "benev-haul-volumen", PREF_ON = "benev-haul-musica";
        /* Gestos que los navegadores aceptan para habilitar el sonido (en celular touchstart y
           pointerdown no alcanzan: hace falta el final del toque o el clic) */
        const GESTOS = ["click", "touchend", "pointerup", "keydown"];
        const btn = document.getElementById("haul-musica-btn");
        const vol = document.getElementById("haul-musica-vol");
        const estadoEl = document.getElementById("haul-musica-estado");
        let audio = null, ganancia = null, ac = null, quiere = true, actual = 0;
        let nivel = 0.5;
        try {
            const v = parseFloat(localStorage.getItem(PREF)); if (v >= 0 && v <= 1) nivel = v;
            if (localStorage.getItem(PREF_ON) === "0") quiere = false;
        } catch (e) { /* sin almacenamiento */ }
        vol.value = String(Math.round(nivel * 100));

        function estado(t) { if (estadoEl.textContent !== t) estadoEl.textContent = t; }
        /* botón play/pausa: muestra pausa mientras suena y play cuando está pausada */
        const ICONO_PAUSA = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12" fill="currentColor"/><rect x="9.5" y="2" width="3.5" height="12" fill="currentColor"/></svg>';
        const ICONO_PLAY = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 2l10 6-10 6z" fill="currentColor"/></svg>';
        function boton() {
            btn.innerHTML = quiere ? ICONO_PAUSA : ICONO_PLAY;
            btn.setAttribute("aria-label", quiere ? "Pausar la música" : "Reproducir la música");
        }
        function recordar() { try { localStorage.setItem(PREF_ON, quiere ? "1" : "0"); } catch (e) { /* nada */ } }
        function enVivo() {
            if (audio && isFinite(audio.duration) && audio.duration > 0) audio.currentTime = (Date.now() / 1000) % audio.duration;
        }
        function aplicar(v) {
            actual = v;
            if (ganancia) ganancia.gain.value = v; else if (audio) audio.volume = Math.min(1, v);
        }
        function crear() {
            audio = new Audio();
            audio.preload = "none"; audio.loop = true; audio.src = SRC;
            audio.addEventListener("loadedmetadata", enVivo);
            audio.addEventListener("waiting", () => { if (quiere) estado("Cargando…"); });
            audio.addEventListener("playing", () => estado("Sonando: más fuerte cerca de la cabina."));
            audio.addEventListener("error", () => { quiere = false; boton(); estado("No pudimos cargar la música."); });
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC) {
                try {
                    ac = new AC();
                    ganancia = ac.createGain();
                    ac.createMediaElementSource(audio).connect(ganancia).connect(ac.destination);
                } catch (e) { ganancia = null; }
            }
            aplicar(0);
        }
        function sonar() {
            if (!audio) crear();
            quiere = true; boton();
            if (ac && ac.state === "suspended") ac.resume();
            enVivo();
            const p = audio.play();
            if (p && p.catch) p.catch(err => {
                if (err && err.name === "AbortError") return;
                if (err && err.name === "NotAllowedError") { esperarGesto(); return; }
                quiere = false; boton(); estado("No pudimos reproducir la música.");
            });
        }
        function pausar() { quiere = false; boton(); if (audio) audio.pause(); estado("Música en pausa."); }
        /* Primer toque, clic o tecla en la página: ahí empieza a sonar (salvo que la hayan pausado) */
        function primerGesto(ev) {
            if (ev.target === btn) return;           // el botón se ocupa solo
            GESTOS.forEach(t => document.removeEventListener(t, primerGesto, true));
            if (quiere) sonar();
        }
        function esperarGesto() {
            estado("La música empieza apenas toques o te muevas en la tienda.");
            GESTOS.forEach(t => document.addEventListener(t, primerGesto, { capture: true, passive: true }));
        }
        btn.addEventListener("click", () => { if (quiere) pausar(); else sonar(); recordar(); });
        vol.addEventListener("input", () => {
            nivel = Number(vol.value) / 100;
            try { localStorage.setItem(PREF, String(nivel)); } catch (e) { /* nada */ }
        });
        window.addEventListener("pagehide", () => { if (audio) audio.pause(); });
        boton();
        if (quiere) esperarGesto(); else estado("Música en pausa.");

        return {
            sonando: () => !!(quiere && audio && !audio.paused),
            tick() {
                if (!audio || !quiere || !dj) return;
                /* lejos: apenas se oye; junto a la cabina: el volumen elegido */
                const d = Math.abs(jugador.x - dj.centro);
                const prox = 0.04 + 0.96 * Math.pow(Math.max(0, 1 - d / 420), 2);
                const objetivo = Math.pow(nivel, 1.6) * prox;
                aplicar(actual + (objetivo - actual) * 0.06);
            }
        };
    })();

    /*==================================
    VENTANA AL TALLER (F7-T6)
    Al asomarse a la ventanita se ve en primera persona un taller (ilustración): dos mesas
    largas, cuatro máquinas de coser (dos con gente cosiendo y dos libres), alguien cortando
    tela sobre la mesa y alguien planchando. Solo se mira, no se camina: con las flechas, los
    botones o arrastrando se gira la cabeza a los costados. Las telas usan los colores reales
    del catálogo. Sin animación con prefers-reduced-motion.
    ==================================*/
    const Ventana = (function () {
        const dlg = document.getElementById("haul-ventana");
        const cv = document.getElementById("haul-ventana-canvas");
        const g = cv.getContext("2d");
        const VW2 = 240, VH2 = 150, ANCHO = 360, F = 90, HOR = 62, OJO = 1.6, CX = ANCHO / 2;
        let cam = 60, giro = 0, telas = [], arrastre = null, t = 0;

        function R(x, y, w, h, c) {
            g.fillStyle = c;
            g.fillRect(Math.round(x - cam), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
        }
        function P(X, Y, Z) { return { x: CX + X * F / Z, y: HOR - (Y - OJO) * F / Z }; }
        /* trapecio de filas horizontales (piso, techo, tapas de mesa) */
        function trap(yt, yb, xlt, xrt, xlb, xrb, c) {
            for (let y = Math.round(yt); y < Math.round(yb); y++) {
                const k = (y - yt) / Math.max(1, yb - yt);
                const xl = xlt + (xlb - xlt) * k, xr = xrt + (xrb - xrt) * k;
                R(xl, y, xr - xl, 1, c);
            }
        }
        /* trapecio de columnas (paredes y costados que se van al fondo) */
        function vtrap(x1, y1t, y1b, x2, y2t, y2b, c) {
            if (x2 < x1) { [x1, x2] = [x2, x1]; [y1t, y2t] = [y2t, y1t]; [y1b, y2b] = [y2b, y1b]; }
            for (let x = Math.round(x1); x < Math.round(x2); x++) {
                const k = (x - x1) / Math.max(1, x2 - x1);
                const yt = y1t + (y2t - y1t) * k, yb = y1b + (y2b - y1b) * k;
                R(x, yt, 1, yb - yt, c);
            }
        }
        function plano(a, b, z1, z2, Y, c) {
            const n1 = P(a, Y, z1), n2 = P(b, Y, z1), f1 = P(a, Y, z2), f2 = P(b, Y, z2);
            if (n1.y > f1.y) trap(f1.y, n1.y, f1.x, f2.x, n1.x, n2.x, c);
            else trap(n1.y, f1.y, n1.x, n2.x, f1.x, f2.x, c);
        }
        function frente(a, b, y0, y1, z, c) {
            const p = P(a, y1, z), q = P(b, y0, z);
            R(p.x, p.y, q.x - p.x, q.y - p.y, c);
        }
        function lado(X, y0, y1, z1, z2, c) {
            const n0 = P(X, y0, z1), n1 = P(X, y1, z1), f0 = P(X, y0, z2), f1 = P(X, y1, z2);
            vtrap(n1.x, n1.y, n0.y, f1.x, f1.y, f0.y, c);
        }
        function caja(a, b, y0, y1, z1, z2, cTop, cFrente, cLado) {
            if (b < 0) lado(b, y0, y1, z1, z2, cLado);
            else if (a > 0) lado(a, y0, y1, z1, z2, cLado);
            frente(a, b, y0, y1, z1, cFrente);
            if (y1 < OJO) plano(a, b, z1, z2, y1, cTop);
        }
        /* sprites en unidades: 20 = 1 metro; dy hacia arriba desde el punto base */
        function spr(X, Y, Z) {
            const p = P(X, Y, Z), u = F / Z / 20;
            return (dx, dy, w, h, c) => R(p.x + dx * u, p.y - (dy + h) * u, w * u, h * u, c);
        }
        const PIEL = "#e2b48f", PELO = "#3b2a20", OSC = "#1b1712", PANT = "#2b2b30";
        function banquito(S) {
            S(-4, -1, 8, 1, "#6a4d38"); S(-3, -9, 1, 8, OSC); S(2, -9, 1, 8, OSC);
        }
        /* sentada de espaldas, cosiendo contra la pared del fondo */
        function costureraEspalda(X, Z, top, m) {
            const S = spr(X, 0.45, Z);
            banquito(S);
            S(-4, 0, 8, 11, top.base); S(-4, 10, 8, 1, top.sombra);
            S(-6 - m, 4, 2, 5, top.base); S(4 + m, 4, 2, 5, top.base);
            S(-1, 11, 2, 1, PIEL); S(-3, 12, 6, 6, PELO); S(-3, 8, 6, 4, PELO);
        }
        /* sentado de perfil mirando a la izquierda, cosiendo contra la pared izquierda */
        function costureroPerfil(X, Z, top, m) {
            const S = spr(X, 0.45, Z);
            banquito(S);
            S(-6, -1, 6, 3, PANT); S(-7, -9, 2, 8, PANT); S(-8, -9, 3, 1, OSC);
            S(-3, 0, 7, 11, top.base);
            S(-7 - m, 5, 5, 2, top.base); S(-9 - m, 5, 2, 2, PIEL);
            S(-4, 12, 7, 6, PIEL); S(0, 12, 3, 6, PELO); S(-4, 17, 7, 2, PELO); S(-3, 15, 1, 1, OSC);
        }
        /* mesa de máquina de coser; la máquina mira hacia donde se cose */
        function maquina(a, b, z1, z2, tela) {
            caja(a, b, 0, 0.75, z1, z2, "#8a6a4a", "#6a4d38", "#5a3e2c");
            const zm = (z1 + z2) / 2, xm = (a + b) / 2;
            plano(xm - 0.25, xm + 0.15, z1 + 0.05, zm, 0.76, tela.base);
            frente(xm - 0.18, xm + 0.18, 0.75, 1.0, zm, "#efe9de");
            frente(xm - 0.18, xm + 0.18, 1.0, 1.06, zm, "#cfc6b8");
            frente(xm - 0.04, xm + 0.04, 0.82, 1.0, zm - 0.01, "#3a332d");
        }
        function dibujar() {
            g.setTransform(1, 0, 0, 1, 0, 0);
            g.fillStyle = OSC; g.fillRect(0, 0, VW2, VH2);
            const m = sinMovimiento ? 0 : Math.floor(t * 6) % 2;
            const [t1, t2, t3] = telas;
            const celeste = { base: "#bfe0f0", sombra: "#93bfd6" };   // celeste pastel (pedido del usuario)
            /* techo, paredes y piso */
            plano(-4, 4, 1.2, 7, 3, "#d9cfbf");
            lado(-4, 0, 3, 1.2, 7, "#e2d8c8");
            lado(4, 0, 3, 1.2, 7, "#ddd2c0");
            frente(-4, 4, 0, 3, 7, "#ebe3d5");
            plano(-4, 4, 1.2, 7, 0, "#8a6a4a");
            [1.5, 1.9, 2.4, 3.0, 3.8, 4.8, 6.0].forEach(z => { const a = P(-4, 0, z), b = P(4, 0, z); R(a.x, a.y, b.x - a.x, 1, "#7a5a42"); });
            lado(-4, 0, 0.12, 1.2, 7, "#3a2c22"); lado(4, 0, 0.12, 1.2, 7, "#3a2c22"); frente(-4, 4, 0, 0.12, 7, "#3a2c22");
            /* estante del fondo con rollos de tela */
            frente(-0.9, 0.9, 1.5, 1.55, 6.98, "#5a3e2c");
            frente(-0.9, 0.9, 2.2, 2.25, 6.98, "#5a3e2c");
            [t1, celeste, t3, t1, t2].forEach((c, i) => frente(-0.8 + i * 0.33, -0.55 + i * 0.33, 1.55, 1.85, 6.97, c.base));
            [t3, t1, t2, t3].forEach((c, i) => frente(-0.7 + i * 0.4, -0.42 + i * 0.4, 2.25, 2.5, 6.97, c.base));
            /* lámparas */
            [-1.8, 1.8].forEach(X => {
                const a = P(X, 3, 4.2), b = P(X, 2.45, 4.2);
                R(a.x, a.y, 1, b.y - a.y, OSC);
                frente(X - 0.25, X + 0.25, 2.35, 2.45, 4.2, "#d8c3a5");
                frente(X - 0.15, X + 0.15, 2.33, 2.35, 4.2, "#fff6d8");
            });
            /* máquinas del fondo: la de la izquierda libre, la de la derecha con alguien cosiendo */
            maquina(-2.4, -1.5, 6.3, 6.95, t2);
            maquina(1.4, 2.3, 6.3, 6.95, t1);
            costureraEspalda(1.85, 5.95, { base: "#6b4a35", sombra: "#4f3526" }, m);
            /* máquina libre contra la pared izquierda, al fondo */
            maquina(-4, -3.3, 4.8, 5.6, t3);
            /* mesas largas; sobre la derecha, la tela que se está cortando */
            caja(-2.3, -1.1, 0.82, 0.88, 3.2, 5.8, "#9a7a5a", "#6a4d38", "#5a3e2c");
            [-2.25, -1.2].forEach(X => frente(X, X + 0.08, 0, 0.82, 3.2, "#5a3e2c"));
            caja(1.1, 2.3, 0.82, 0.88, 3.2, 5.8, "#9a7a5a", "#6a4d38", "#5a3e2c");
            [1.12, 2.17].forEach(X => frente(X, X + 0.08, 0, 0.82, 3.2, "#5a3e2c"));
            plano(-2.1, -1.3, 4.2, 5.3, 0.89, t2.base);
            plano(1.3, 2.2, 3.6, 5.4, 0.89, celeste.base);
            const avance = sinMovimiento ? 0.5 : (t * 0.12) % 1;
            const zc = 5.4 - 1.8 * avance;
            plano(1.86, 1.9, zc, 5.4, 0.9, celeste.sombra);
            /* alguien parado cortando tela, a la derecha de la mesa */
            {
                const S = spr(2.8, 0, 4.4), k = m;
                S(-3, 0, 2, 16, PANT); S(1, 0, 2, 16, PANT); S(-4, 0, 4, 1, OSC); S(0, 0, 4, 1, OSC);
                S(-4, 16, 8, 13, t3.base === "#1f1f22" ? "#3a3632" : "#1f1f22");
                const top = t3.base === "#1f1f22" ? "#3a3632" : "#1f1f22";
                S(-10 - k * 2, 19, 7, 2, top); S(-12 - k * 2, 19, 2, 2, PIEL); S(-15 - k * 2, 19, 3, 1, "#9aa3a8");
                S(-4, 30, 7, 7, PIEL); S(0, 31, 4, 6, PELO); S(-4, 36, 7, 2, PELO); S(-3, 33, 1, 1, OSC);
            }
            /* máquina contra la pared izquierda, adelante, con alguien cosiendo */
            maquina(-4, -3.3, 3.0, 3.8, t2);
            costureroPerfil(-2.85, 3.4, { base: "#d8c3a5" }, m);
            /* adelante a la derecha: alguien planchando */
            {
                const tabla = "#c9c3b8";
                frente(2.0, 2.04, 0, 0.9, 2.3, "#5a5048"); frente(2.6, 2.64, 0, 0.9, 2.3, "#5a5048");
                plano(1.85, 2.75, 2.05, 2.6, 0.9, tabla);
                frente(1.85, 2.75, 0.86, 0.9, 2.05, "#a9a296");
                plano(1.95, 2.5, 2.1, 2.5, 0.91, t2.base);
                const ix = 2.2 + (sinMovimiento ? 0 : Math.sin(t * 3) * 0.18);
                const I = spr(ix, 0.91, 2.25);
                I(-4, 0, 8, 2, "#3a3a3a"); I(-2, 2, 4, 2, "#6b4a35");
                if (!sinMovimiento) {
                    const s = (t * 20) % 12;
                    I(-1, 5 + s, 2, 2, "rgba(255,255,255,.55)"); I(2, 9 + (s * 1.3) % 12, 2, 2, "rgba(255,255,255,.4)");
                }
                const S = spr(3.15, 0, 2.45);
                S(-3, 0, 2, 16, PANT); S(1, 0, 2, 16, PANT); S(-4, 0, 4, 1, OSC); S(0, 0, 4, 1, OSC);
                S(-4, 16, 8, 13, "#6f7e58");
                const dx = sinMovimiento ? 0 : Math.round(Math.sin(t * 3) * 3);
                S(-9 + dx, 18, 6, 2, "#6f7e58"); S(-11 + dx, 18, 2, 2, PIEL);
                S(-4, 30, 7, 7, PIEL); S(0, 31, 4, 6, PELO); S(-4, 36, 7, 2, PELO); S(-3, 33, 1, 1, OSC);
            }
            /* marco de la ventana y tus manos apoyadas en el borde (no se mueven con la mirada) */
            g.fillStyle = "rgba(255,255,255,.05)"; g.fillRect(0, 0, VW2, VH2);
            g.fillStyle = "rgba(255,255,255,.12)";
            for (let i = 0; i < 26; i++) g.fillRect(30 + i, 10 + i * 2, 2, 2);
            g.fillStyle = "#2a211a";
            g.fillRect(0, 0, VW2, 6); g.fillRect(0, 0, 6, VH2); g.fillRect(VW2 - 6, 0, 6, VH2);
            g.fillRect(0, VH2 - 14, VW2, 14);
            g.fillStyle = "#8a6a4a"; g.fillRect(0, VH2 - 14, VW2, 2);
            const brazo = outfit.arriba ? colorDe(outfit.arriba).base : "#f1ede6";
            [[70, 1], [160, -1]].forEach(([hx]) => {
                g.fillStyle = brazo; g.fillRect(hx - 4, VH2 - 6, 20, 6);
                g.fillStyle = PIEL; g.fillRect(hx, VH2 - 17, 12, 6); g.fillRect(hx + 1, VH2 - 11, 10, 5);
            });
        }
        function limitar() { cam = Math.max(0, Math.min(ANCHO - VW2, cam)); }
        function preparar() {
            const vistos = new Set();
            telas = [];
            todosProductos.forEach(p => { const c = colorDe(p); if (!vistos.has(c.base)) { vistos.add(c.base); telas.push(c); } });
            [{ base: "#d8c3a5", sombra: "#bba584" }, { base: "#1f1f22", sombra: "#0e0e10" }, { base: "#f1ede6", sombra: "#d6d0c6" }]
                .forEach(c => { if (telas.length < 3 && !vistos.has(c.base)) { vistos.add(c.base); telas.push(c); } });
        }

        document.getElementById("haul-ventana-izq").addEventListener("pointerdown", () => { giro = -1; });
        document.getElementById("haul-ventana-der").addEventListener("pointerdown", () => { giro = 1; });
        ["pointerup", "pointerleave", "pointercancel"].forEach(ev => {
            document.getElementById("haul-ventana-izq").addEventListener(ev, () => { giro = 0; });
            document.getElementById("haul-ventana-der").addEventListener(ev, () => { giro = 0; });
        });
        dlg.addEventListener("keydown", ev => {
            if (ev.key === "ArrowLeft" || ev.key === "a" || ev.key === "A") { cam -= 10; limitar(); ev.preventDefault(); }
            if (ev.key === "ArrowRight" || ev.key === "d" || ev.key === "D") { cam += 10; limitar(); ev.preventDefault(); }
        });
        cv.addEventListener("pointerdown", ev => { arrastre = { x: ev.clientX, cam }; cv.setPointerCapture(ev.pointerId); });
        cv.addEventListener("pointermove", ev => {
            if (!arrastre) return;
            cam = arrastre.cam - (ev.clientX - arrastre.x) * VW2 / cv.clientWidth; limitar();
        });
        ["pointerup", "pointercancel"].forEach(e => cv.addEventListener(e, () => { arrastre = null; }));
        dlg.addEventListener("close", () => { giro = 0; arrastre = null; });

        return {
            abrir() {
                teclas.clear(); soltarJoystick();
                preparar(); cam = 60; t = reloj;
                dlg.showModal();
                dibujar();
                avisarFijo("Te asomaste a la ventanita. Cerrala para seguir recorriendo.");
            },
            tick(dt) {
                if (!dlg.open) return;
                t += dt;
                if (giro) { cam += giro * 80 * dt; limitar(); }
                dibujar();
            }
        };
    })();

    /* Otra persona: un poco translúcida, para distinguirla de tu personaje */
    function dibujarVisita(o) {
        ctx.globalAlpha = 0.8;
        dibujarPersona({ x: o.x, y: o.y, dir: o.dir, sexo: o.sexo, anda: o.mueve, paso: o.paso,
                         top: o.top, tipoTop: o.tipoTop, pant: o.pant, logo: o.logo, bolsa: o.bolsa });
        ctx.globalAlpha = 1;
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
