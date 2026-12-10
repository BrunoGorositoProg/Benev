/*==================================================
BENEV — PROBADOR (F6-T4)
Dos modos, sin IA generativa y sin subir nada:
1. Espejo: la cámara (o una foto tuya) con el buzo REAL
   encima. Un detector de postura que corre en el propio
   dispositivo (MediaPipe Pose) ubica hombros y lo pega
   solo; se puede ajustar con el dedo.
2. Silueta: tu altura y peso a escala con el largo y el
   ancho reales de cada talle (size_guides).
Las medidas de la prenda vienen de Supabase; la escala del
cuerpo es una estimación y así se aclara en pantalla.
==================================================*/
const MEDIAPIPE_VERSION = "1.2.3";
const MEDIAPIPE_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}`;
const MODELO_POSTURA = "assets/models/pose_landmarker_lite.task";

/* Recortes reales (los mismos del perchero) y dónde están, en cada foto,
   el cuello (HPS), el ruedo y las costuras laterales, en fracción de la imagen.
   corte: la capucha parada se recorta ahí para no tapar la cara. */
const PROBADOR_PRENDAS = {
    1: { img: "assets/img/perchero/negro.webp",   centroX: 0.52, hps: 0.25, ruedo: 0.94, costuras: [0.22, 0.82], corte: 0.235 },
    2: { img: "assets/img/perchero/melange.webp", centroX: 0.52, hps: 0.27, ruedo: 0.97, costuras: [0.21, 0.83], corte: 0.255 }
};
const ORDEN_PROBADOR = ["XS", "S", "M", "L", "XL"];

const Probador = {
    productos: [],
    producto: null,
    guia: null,
    talle: "M",
    recomendado: null,
    imagenes: {},

    async iniciar() {
        this.raiz = document.getElementById("probador");
        if (!this.raiz) return;
        this.msg = document.getElementById("probador-msg");
        this.iniciarTabs();
        try {
            const lista = await DB.getProductos();
            this.productos = (lista || []).filter(p => PROBADOR_PRENDAS[p.id] && p.size_guide_id);
        } catch (e) { console.error(e); }
        if (!this.productos.length) {
            this.raiz.querySelector(".probador-panel").innerHTML =
                `<p class="probador-vacio">No pudimos cargar las prendas. Recargá la página para intentar de nuevo.</p>`;
            return;
        }
        const pedido = Number(new URLSearchParams(location.search).get("id"));
        await this.elegirProducto(this.productos.find(p => p.id === pedido) || this.productos[0]);
        this.renderProductos();
        Espejo.iniciar();
        Silueta.iniciar();
    },

    iniciarTabs() {
        const tabs = [...document.querySelectorAll(".probador-tab")];
        tabs.forEach(tab => tab.addEventListener("click", () => {
            tabs.forEach(t => {
                const activo = t === tab;
                t.classList.toggle("active", activo);
                t.setAttribute("aria-selected", String(activo));
                document.getElementById(t.getAttribute("aria-controls")).hidden = !activo;
            });
            if (tab.dataset.modo !== "espejo") Espejo.detener();
        }));
    },

    async elegirProducto(p) {
        this.producto = p;
        this.guia = null;
        try { this.guia = await DB.getSizeGuide(p.size_guide_id); } catch (e) { console.error(e); }
        const talles = this.tallesGuia();
        if (!talles.find(t => t.talle === this.talle)) this.talle = talles[Math.floor(talles.length / 2)]?.talle || "M";
        this.renderProductos();
        this.renderTalles();
        Silueta.dibujar();
        Espejo.redibujar();
    },

    tallesGuia() {
        return (this.guia?.talles || [])
            .map(t => ({ talle: String(t.talle).toUpperCase(), ancho: Number(t.ancho), largo: Number(t.largo) }))
            .filter(t => Number.isFinite(t.ancho) && Number.isFinite(t.largo))
            .sort((a, b) => ORDEN_PROBADOR.indexOf(a.talle) - ORDEN_PROBADOR.indexOf(b.talle));
    },

    medida() { return this.tallesGuia().find(t => t.talle === this.talle) || null; },

    imagen(id) {
        if (!this.imagenes[id]) {
            const img = new Image();
            img.src = PROBADOR_PRENDAS[id].img;
            this.imagenes[id] = img;
        }
        return this.imagenes[id];
    },

    renderProductos() {
        const caja = document.getElementById("probador-productos");
        caja.innerHTML = this.productos.map(p => `
            <button type="button" class="probador-prenda${p.id === this.producto?.id ? " active" : ""}" data-id="${p.id}"
                    aria-pressed="${p.id === this.producto?.id}">
                <img src="${escapeHTML(PROBADOR_PRENDAS[p.id].img)}" alt="" width="64" height="64">
                <span>${escapeHTML(p.nombre)}</span>
            </button>`).join("");
        caja.querySelectorAll("button").forEach(b => b.onclick = () =>
            this.elegirProducto(this.productos.find(p => p.id === Number(b.dataset.id))));
        const ver = document.getElementById("probador-ver");
        ver.href = `product.html?id=${encodeURIComponent(this.producto.id)}`;
    },

    renderTalles() {
        const caja = document.getElementById("probador-talles");
        caja.innerHTML = this.tallesGuia().map(t => `
            <button type="button" class="probador-talle${t.talle === this.talle ? " active" : ""}" data-talle="${t.talle}"
                    aria-pressed="${t.talle === this.talle}">${t.talle}${t.talle === this.recomendado ? `<small>Tu talle</small>` : ""}</button>`).join("");
        caja.querySelectorAll("button").forEach(b => b.onclick = () => this.elegirTalle(b.dataset.talle));
        const m = this.medida();
        document.getElementById("probador-medidas").textContent = m
            ? `Talle ${m.talle}: largo ${m.largo} cm · ancho ${m.ancho} cm (de axila a axila). Medidas reales de la prenda.`
            : "";
    },

    elegirTalle(talle) {
        this.talle = talle;
        this.renderTalles();
        Silueta.dibujar();
        Espejo.redibujar();
    },

    aviso(texto) { if (this.msg) this.msg.textContent = texto || ""; }
};

/*==================================
ESPEJO: cámara o foto + detector de postura
==================================*/
const Espejo = {
    detector: null,
    cargando: null,
    stream: null,
    fuente: null,      // <video> o ImageBitmap
    modoFoto: false,
    pose: null,        // posición suavizada
    ajuste: { dx: 0, dy: 0, escala: 1 },
    ultimoTiempo: -1,
    activo: false,

    iniciar() {
        this.canvas = document.getElementById("espejo-canvas");
        this.ctx = this.canvas.getContext("2d");
        this.video = document.getElementById("espejo-video");
        this.estado = document.getElementById("espejo-estado");
        document.getElementById("espejo-camara").addEventListener("click", () => this.usarCamara());
        document.getElementById("espejo-foto").addEventListener("change", ev => this.usarFoto(ev.target.files?.[0]));
        document.getElementById("espejo-captura").addEventListener("click", () => this.capturar());
        document.getElementById("espejo-reajustar").addEventListener("click", () => {
            this.ajuste = { dx: 0, dy: 0, escala: 1 };
            this.redibujar();
        });
        this.iniciarGestos();
        this.pintarVacio();
    },

    ponerEstado(texto) { this.estado.textContent = texto; },

    async cargarDetector() {
        if (this.detector) return this.detector;
        if (this.cargando) return this.cargando;
        this.ponerEstado("Preparando el probador (la primera vez tarda unos segundos)…");
        this.cargando = (async () => {
            const { FilesetResolver, PoseLandmarker } = await import(`${MEDIAPIPE_URL}/vision_bundle.mjs`);
            const archivos = await FilesetResolver.forVisionTasks(`${MEDIAPIPE_URL}/wasm`);
            const crear = delegate => PoseLandmarker.createFromOptions(archivos, {
                baseOptions: { modelAssetPath: MODELO_POSTURA, delegate },
                runningMode: "VIDEO",
                numPoses: 1
            });
            try { this.detector = await crear("GPU"); }
            catch (e) { console.warn("Probador: sin GPU, uso CPU", e); this.detector = await crear("CPU"); }
            this.modoDetector = "VIDEO";
            return this.detector;
        })();
        try { return await this.cargando; }
        catch (e) {
            this.cargando = null;
            throw e;
        }
    },

    async modo(modo) {
        if (this.modoDetector === modo) return;
        await this.detector.setOptions({ runningMode: modo });
        this.modoDetector = modo;
    },

    async usarCamara() {
        if (!navigator.mediaDevices?.getUserMedia) {
            this.ponerEstado("Tu navegador no permite usar la cámara. Probá subiendo una foto.");
            return;
        }
        try {
            this.detener();
            this.stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false
            });
        } catch (e) {
            console.error(e);
            this.ponerEstado("No pudimos abrir la cámara. Revisá el permiso del navegador o subí una foto.");
            return;
        }
        this.video.srcObject = this.stream;
        await this.video.play();
        this.modoFoto = false;
        this.fuente = this.video;
        this.pose = null;
        this.ajustarCanvas(this.video.videoWidth, this.video.videoHeight);
        try {
            await this.cargarDetector();
            await this.modo("VIDEO");
        } catch (e) {
            console.error(e);
            this.ponerEstado("No se pudo cargar el detector. Podés acomodar el buzo con el dedo.");
        }
        this.ponerEstado("Ponete de frente, a uno o dos metros, que se vean tus hombros y tu cintura.");
        this.activo = true;
        this.bucle();
    },

    async usarFoto(archivo) {
        if (!archivo) return;
        this.detener();
        let bitmap;
        try { bitmap = await createImageBitmap(archivo); }
        catch (e) { this.ponerEstado("No pudimos abrir esa imagen. Probá con otra foto (JPG o PNG)."); return; }
        this.modoFoto = true;
        this.fuente = bitmap;
        this.pose = null;
        const max = 1600, k = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
        this.ajustarCanvas(Math.round(bitmap.width * k), Math.round(bitmap.height * k));
        this.redibujar();
        try {
            await this.cargarDetector();
            await this.modo("IMAGE");
            const r = this.detector.detect(bitmap);
            this.actualizarPose(r, true);
            this.ponerEstado(this.pose ? "Listo. Podés mover o agrandar el buzo con el dedo si hace falta."
                : "No encontramos tus hombros en la foto. Acomodá el buzo con el dedo o probá una foto de frente.");
        } catch (e) {
            console.error(e);
            this.ponerEstado("No se pudo cargar el detector. Podés acomodar el buzo con el dedo.");
        }
        this.redibujar();
    },

    detener() {
        this.activo = false;
        if (this.stream) this.stream.getTracks().forEach(t => t.stop());
        this.stream = null;
    },

    ajustarCanvas(w, h) {
        this.canvas.width = w;
        this.canvas.height = h;
        this.canvas.closest(".espejo-escenario").classList.add("con-imagen");
    },

    bucle() {
        if (!this.activo) return;
        if (this.detector && this.video.readyState >= 2 && this.video.currentTime !== this.ultimoTiempo) {
            this.ultimoTiempo = this.video.currentTime;
            try { this.actualizarPose(this.detector.detectForVideo(this.video, performance.now()), false); }
            catch (e) { console.error(e); }
        }
        this.redibujar();
        requestAnimationFrame(() => this.bucle());
    },

    /* hombros (11 y 12) y caderas (23 y 24) del detector → posición del buzo, en píxeles del canvas */
    actualizarPose(resultado, inmediato) {
        const p = resultado?.landmarks?.[0];
        if (!p || (p[11].visibility ?? 1) < 0.5 || (p[12].visibility ?? 1) < 0.5) {
            if (!this.modoFoto) this.ponerEstado("Ponete de frente, a uno o dos metros, que se vean tus hombros y tu cintura.");
            return;
        }
        const W = this.canvas.width, H = this.canvas.height;
        const espejo = !this.modoFoto;  // la cámara frontal se ve como un espejo
        const pt = l => ({ x: (espejo ? 1 - l.x : l.x) * W, y: l.y * H });
        const a = pt(p[11]), b = pt(p[12]);
        const nueva = {
            x: (a.x + b.x) / 2,
            y: (a.y + b.y) / 2,
            hombros: Math.hypot(a.x - b.x, a.y - b.y),
            angulo: Math.atan2(espejo ? a.y - b.y : b.y - a.y, espejo ? a.x - b.x : b.x - a.x)
        };
        if (Math.abs(nueva.angulo) > Math.PI / 2) nueva.angulo += nueva.angulo > 0 ? -Math.PI : Math.PI;
        if (!this.pose || inmediato) this.pose = nueva;
        else {
            const k = 0.35;  // suavizado para que no tiemble
            for (const c of ["x", "y", "hombros", "angulo"]) this.pose[c] += (nueva[c] - this.pose[c]) * k;
        }
        if (!this.modoFoto) this.ponerEstado("");
    },

    pintarVacio() {
        const c = this.ctx;
        this.canvas.width = 720; this.canvas.height = 900;
        c.fillStyle = "#efece6";
        c.fillRect(0, 0, 720, 900);
    },

    redibujar() {
        if (!this.ctx || !this.fuente) return;
        const c = this.ctx, W = this.canvas.width, H = this.canvas.height;
        c.save();
        if (!this.modoFoto) { c.translate(W, 0); c.scale(-1, 1); }
        c.drawImage(this.fuente, 0, 0, W, H);
        c.restore();
        this.dibujarPrenda();
    },

    dibujarPrenda() {
        const prod = Probador.producto, m = Probador.medida();
        if (!prod || !m) return;
        const datos = PROBADOR_PRENDAS[prod.id], img = Probador.imagen(prod.id);
        if (!img.complete || !img.naturalWidth) { img.onload = () => this.redibujar(); return; }
        const W = this.canvas.width, H = this.canvas.height;
        /* sin detección: buzo centrado, para acomodarlo a mano */
        const pose = this.pose || { x: W / 2, y: H * 0.32, hombros: W * 0.28, angulo: 0 };
        /* escala: distancia entre hombros (articulaciones) ≈ 21 % de la altura; sin altura, 38 cm */
        const altura = Number(document.getElementById("silueta-altura")?.value);
        const hombrosCm = altura >= 140 && altura <= 210 ? altura * 0.21 : 38;
        const pxCm = pose.hombros / hombrosCm * this.ajuste.escala;
        const anchoImg = (m.ancho * pxCm) / (datos.costuras[1] - datos.costuras[0]);
        const altoImg = (m.largo * pxCm) / (datos.ruedo - datos.hps);
        const c = this.ctx;
        c.save();
        c.translate(pose.x + this.ajuste.dx, pose.y + this.ajuste.dy);
        c.rotate(pose.angulo);
        /* el cuello del buzo (HPS) queda unos 7 cm por encima de la línea de hombros */
        const sy = img.naturalHeight * datos.corte;
        c.drawImage(img, 0, sy, img.naturalWidth, img.naturalHeight - sy,
            -anchoImg * datos.centroX, -7 * pxCm - altoImg * (datos.hps - datos.corte), anchoImg, altoImg * (1 - datos.corte));
        c.restore();
    },

    iniciarGestos() {
        const punteros = new Map();
        let inicio = null;
        const pos = ev => {
            const r = this.canvas.getBoundingClientRect();
            return { x: (ev.clientX - r.left) * this.canvas.width / r.width, y: (ev.clientY - r.top) * this.canvas.height / r.height };
        };
        this.canvas.addEventListener("pointerdown", ev => {
            if (!this.fuente) return;
            this.canvas.setPointerCapture(ev.pointerId);
            punteros.set(ev.pointerId, pos(ev));
            inicio = { ajuste: { ...this.ajuste }, puntos: new Map(punteros) };
        });
        this.canvas.addEventListener("pointermove", ev => {
            if (!punteros.has(ev.pointerId) || !inicio) return;
            punteros.set(ev.pointerId, pos(ev));
            const ids = [...punteros.keys()];
            if (ids.length === 1) {
                const a = inicio.puntos.get(ids[0]), b = punteros.get(ids[0]);
                if (!a) return;
                this.ajuste.dx = inicio.ajuste.dx + b.x - a.x;
                this.ajuste.dy = inicio.ajuste.dy + b.y - a.y;
            } else if (ids.length >= 2) {
                const [i, j] = ids;
                const a0 = inicio.puntos.get(i), b0 = inicio.puntos.get(j);
                if (!a0 || !b0) return;
                const d0 = Math.hypot(a0.x - b0.x, a0.y - b0.y);
                const d1 = Math.hypot(punteros.get(i).x - punteros.get(j).x, punteros.get(i).y - punteros.get(j).y);
                if (d0 > 10) this.ajuste.escala = Math.min(2.5, Math.max(0.4, inicio.ajuste.escala * d1 / d0));
            }
            if (!this.activo) this.redibujar();
        });
        const soltar = ev => {
            punteros.delete(ev.pointerId);
            inicio = punteros.size ? { ajuste: { ...this.ajuste }, puntos: new Map(punteros) } : null;
        };
        this.canvas.addEventListener("pointerup", soltar);
        this.canvas.addEventListener("pointercancel", soltar);
        this.canvas.addEventListener("wheel", ev => {
            if (!this.fuente) return;
            ev.preventDefault();
            this.ajuste.escala = Math.min(2.5, Math.max(0.4, this.ajuste.escala * (ev.deltaY < 0 ? 1.05 : 0.95)));
            if (!this.activo) this.redibujar();
        }, { passive: false });
    },

    capturar() {
        if (!this.fuente) { this.ponerEstado("Primero abrí la cámara o subí una foto."); return; }
        this.canvas.toBlob(async blob => {
            if (!blob) return;
            const nombre = `benev-probador-${Probador.talle}.jpg`;
            const archivo = new File([blob], nombre, { type: "image/jpeg" });
            if (navigator.canShare?.({ files: [archivo] })) {
                try { await navigator.share({ files: [archivo], title: "Mi Benev" }); return; }
                catch (e) { if (e.name === "AbortError") return; }
            }
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url; a.download = nombre;
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 2000);
        }, "image/jpeg", 0.9);
    }
};

/*==================================
SILUETA: tu cuerpo a escala con las medidas reales
==================================*/
const Silueta = {
    iniciar() {
        this.form = document.getElementById("silueta-form");
        this.svg = document.getElementById("silueta-svg");
        this.texto = document.getElementById("silueta-texto");
        this.form.addEventListener("input", () => this.calcular());
        this.form.addEventListener("submit", ev => { ev.preventDefault(); this.calcular(); });
        this.calcular();
    },

    datos() {
        const f = new FormData(this.form);
        return { altura: Number(f.get("altura")), peso: Number(f.get("peso")), calce: f.get("calce") || "normal" };
    },

    calcular() {
        const d = this.datos();
        const valido = d.altura >= 150 && d.altura <= 205 && d.peso >= 45 && d.peso <= 130;
        Probador.recomendado = null;
        if (valido) {
            const r = calcularTallePorHolgura(d.altura, d.peso, d.calce, Probador.tallesGuia());
            if (r && r !== "fuera") {
                Probador.recomendado = r.talle;
                if (this.ultimoRecomendado !== r.talle) { Probador.talle = r.talle; }
                this.ultimoRecomendado = r.talle;
            }
        }
        Probador.renderTalles();
        this.dibujar();
        Espejo.redibujar();
    },

    dibujar() {
        if (!this.svg) return;
        const d = this.datos(), m = Probador.medida();
        const valido = d.altura >= 150 && d.altura <= 205 && d.peso >= 45 && d.peso <= 130;
        const A = valido ? d.altura : 175, P = valido ? d.peso : 70;
        /* proporciones del cuerpo (estimadas) */
        const pecho = 93 + 0.56 * (P - 69);
        const torso = pecho * 0.36;              // ancho frontal del pecho
        const hombros = A * 0.245;               // ancho de hombros por fuera
        const cuello = A * 0.175;                // base del cuello (HPS), desde arriba
        const cabezaR = A * 0.062;
        const cx = 60;
        const y = f => A * f;
        const cuerpo = `
            M ${cx - 5} ${cuello - 3}
            L ${cx - hombros / 2 + 3} ${cuello + 2}
            Q ${cx - hombros / 2 - 2} ${cuello + 4} ${cx - hombros / 2 - 2} ${y(0.23)}
            L ${cx - hombros / 2 - 4} ${y(0.47)}
            L ${cx - hombros / 2 + 1} ${y(0.47)}
            L ${cx - torso / 2} ${y(0.30)}
            L ${cx - torso * 0.43} ${y(0.40)}
            L ${cx - torso * 0.49} ${y(0.50)}
            L ${cx - torso * 0.40} ${y(0.97)}
            L ${cx - 3} ${y(0.97)}
            L ${cx - 1} ${y(0.53)}
            L ${cx + 1} ${y(0.53)}
            L ${cx + 3} ${y(0.97)}
            L ${cx + torso * 0.40} ${y(0.97)}
            L ${cx + torso * 0.49} ${y(0.50)}
            L ${cx + torso * 0.43} ${y(0.40)}
            L ${cx + torso / 2} ${y(0.30)}
            L ${cx + hombros / 2 - 1} ${y(0.47)}
            L ${cx + hombros / 2 + 4} ${y(0.47)}
            L ${cx + hombros / 2 + 2} ${y(0.23)}
            Q ${cx + hombros / 2 + 2} ${cuello + 4} ${cx + hombros / 2 - 3} ${cuello + 2}
            L ${cx + 5} ${cuello - 3} Z`;
        let prenda = "", cotas = "";
        if (m) {
            const a = m.ancho, l = m.largo, top = cuello - 1, hem = top + l;
            const caida = 4;  // hombro caído (relaxed): la costura baja unos cm
            const hx = a / 2 + 1.5;
            prenda = `
                <path class="silueta-manga" d="M ${cx - hx} ${top + caida} L ${cx - hx - 7} ${y(0.47)} L ${cx - hx - 1} ${y(0.475)} L ${cx - a / 2} ${top + caida + 16}
                    M ${cx + hx} ${top + caida} L ${cx + hx + 7} ${y(0.47)} L ${cx + hx + 1} ${y(0.475)} L ${cx + a / 2} ${top + caida + 16}" />
                <path class="silueta-prenda" d="M ${cx - 7} ${top} L ${cx - hx} ${top + caida} L ${cx - a / 2} ${top + caida + 16}
                    L ${cx - a / 2} ${hem} L ${cx + a / 2} ${hem} L ${cx + a / 2} ${top + caida + 16} L ${cx + hx} ${top + caida} L ${cx + 7} ${top}
                    Q ${cx} ${top + 6} ${cx - 7} ${top} Z" />`;
            cotas = `
                <line class="silueta-cota" x1="${cx - a / 2}" y1="${hem + 4}" x2="${cx + a / 2}" y2="${hem + 4}" />
                <text class="silueta-num" x="${cx}" y="${hem + 9}" text-anchor="middle">${a} cm</text>
                <line class="silueta-cota" x1="${cx + a / 2 + 9}" y1="${top}" x2="${cx + a / 2 + 9}" y2="${hem}" />
                <text class="silueta-num" x="${cx + a / 2 + 11}" y="${(top + hem) / 2}" dominant-baseline="middle">${l} cm</text>`;
        }
        this.svg.setAttribute("viewBox", `0 -4 120 ${A + 12}`);
        this.svg.innerHTML = `
            <line class="silueta-piso" x1="0" y1="${A}" x2="120" y2="${A}" />
            <circle class="silueta-cuerpo" cx="${cx}" cy="${cabezaR + 1}" r="${cabezaR}" />
            <path class="silueta-cuerpo" d="${cuerpo}" />
            ${prenda}${cotas}
            <text class="silueta-num" x="2" y="${A - 2}">${A} cm</text>`;
        this.explicar(d, valido, m);
    },

    explicar(d, valido, m) {
        if (!this.texto) return;
        if (!valido) {
            this.texto.innerHTML = `<p>Escribí tu altura (150 a 205 cm) y tu peso (45 a 130 kg) para ver la silueta a tu escala. Mientras tanto mostramos una de 175 cm.</p>`;
            return;
        }
        if (!m) { this.texto.innerHTML = ""; return; }
        const pecho = 93 + 0.56 * (d.peso - 69);
        const holgura = m.ancho * 2 - pecho;
        const calce = holgura < 14 ? "ajustado" : holgura <= 22 ? "normal" : "holgado / oversize";
        const largoRef = d.altura * 0.39;
        const largo = m.largo < largoRef - 3 ? "un poco corto" : m.largo > largoRef + 4 ? "largo" : "a la cadera";
        const rec = Probador.recomendado;
        this.texto.innerHTML = `
            ${rec ? `<p class="silueta-rec">Para el calce que buscás te recomendamos <strong>${rec}</strong>.</p>`
                  : `<p class="silueta-rec">Con estos datos no tenemos una recomendación segura. <a href="${BENEV_WHATSAPP_URL}?text=${encodeURIComponent("Hola Benev, quiero ayuda para elegir mi talle.")}" target="_blank" rel="noopener">Escribinos por WhatsApp</a>.</p>`}
            <p>El talle <strong>${m.talle}</strong> tiene ${m.ancho * 2} cm de contorno; tu pecho estimado es de unos ${Math.round(pecho)} cm.
               Te quedaría <strong>${calce}</strong> (${Math.round(holgura)} cm de holgura) y de largo <strong>${largo}</strong>.</p>`;
    }
};

document.addEventListener("DOMContentLoaded", () => { Probador.iniciar(); });
