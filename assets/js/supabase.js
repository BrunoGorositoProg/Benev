const SUPABASE_URL = "https://mojwlddkxztnkbntpulh.supabase.co";
const SUPABASE_KEY = "sb_publishable_-jVVmWkAH8ragZhJoU5eeA_SS6L_h19";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

/*==================================
F5-T4 — FOTOS LIVIANAS DEL CATÁLOGO
Supabase guarda la ruta de la foto original (.jpeg). Si la foto tiene
versión WebP generada en assets/img/opt/fichas (anchos 200, 600 y 1200),
se usa esa; si no (una foto nueva cargada después), se usa la original.
==================================*/
const FOTOS_LIVIANAS = new Set([
    "BuzoSolo/FrenteNegro",
    "BuzoSolo/MadeInArgentinaNegro",
    "BuzoSolo/EtiquetaMangaNegro",
    "BuzoSolo/EtiquetaCapuchaNegro",
    "buzoNegro/Nico",
    "BuzosProductos/EspindolaAbajo",
    "buzoNegro/Bauti",
    "buzoNegro/BrunoIzqCapucha",
    "BuzoSolo/FrenteMelange2",
    "BuzoSolo/MadeInArgentinaMelange",
    "BuzoSolo/EtiquetaMangaMelange",
    "BuzoSolo/EtiquetaCapuchaMelange",
    "BuzosProductos/BautiCamara",
    "BuzosProductos/FrancoIzq",
    "buzoMelange/BautiFrente",
    "buzoMelange/FrancoEspalda"
]);

function fotoLiviana(url, ancho) {
    const m = /^assets\/img\/([^/]+\/([^/]+))\.jpe?g$/i.exec(url || "");
    return m && FOTOS_LIVIANAS.has(m[1]) ? `assets/img/opt/fichas/${m[2]}-${ancho}.webp` : url;
}

function srcsetLiviano(url) {
    const chica = fotoLiviana(url, 600);
    return chica === url ? "" : `${chica} 600w, ${fotoLiviana(url, 1200)} 1200w`;
}

const DB = {

    /*==================================
    PRODUCTOS
    ==================================*/

    async getProductos() {
        const { data, error } = await supabaseClient
            .from("productos")
            .select("*")
            .eq("activo", true)
            .order("created_at", { ascending: false });
        /* B3: null = falló la consulta (distinto de "no hay productos", que es []). */
        if (error) { console.error(error); return null; }
        return data;
    },

    async getProducto(id) {
        const { data, error } = await supabaseClient
            .from("productos")
            .select("*")
            .eq("id", id)
            .eq("activo", true)
            .maybeSingle();
        /* B3: null = no existe; si falla la consulta se lanza el error para no decir "no encontrado". */
        if (error) { console.error(error); throw error; }
        return data;
    },

    async getRelacionados(categoria, idActual, limite) {
        if (!categoria) return [];
        const { data, error } = await supabaseClient
            .from("productos")
            .select("*")
            .eq("activo", true)
            .eq("categoria", categoria)
            .neq("id", idActual)
            .order("created_at", { ascending: false })
            .limit(limite);
        if (error) { console.error(error); return []; }
        return data;
    },

    /*==================================
    IMAGENES
    ==================================*/

    async getImagenes(productoId) {
        const { data, error } = await supabaseClient
            .from("imagenes_producto")
            .select("*")
            .eq("producto_id", productoId)
            .order("orden");
        if (error) { console.error(error); return []; }
        return data;
    },

    /*==================================
    TALLES
    ==================================*/

    async getVariantes(productoId) {
        const { data, error } = await supabaseClient
            .from("variantes")
            .select("*")
            .eq("producto_id", productoId);
        if (error) { console.error(error); return null; } // B3: null = falló la consulta
        return data;
    },

    /*==================================
    CARRITO — precio, color y stock actuales
    de lo que hay en la bolsa (solo lectura)
    ==================================*/

    async getCartSnapshot(productoIds, varianteIds) {
        const [p, v] = await Promise.all([
            supabaseClient
                .from("productos")
                .select("id, nombre, precio, color, imagen_principal")
                .in("id", productoIds)
                .eq("activo", true),
            supabaseClient
                .from("variantes")
                .select("id, producto_id, talle, stock, activo")
                .in("id", varianteIds)
        ]);
        if (p.error || v.error) { console.error(p.error || v.error); return null; }
        return { productos: p.data, variantes: v.data };
    },

    /*==================================
    CUPONES (F6-T1) — un solo uso
    La tabla no se lee desde la web: solo se consulta
    un código por vez y se gasta al enviar el pedido.
    ==================================*/

    /* Devuelve { codigo, tipo, valor, aplica_preventa } si es válido, null si no existe,
       venció o ya se usó. Lanza error si falla la conexión. */
    async validarCupon(codigo) {
        const { data, error } = await supabaseClient.rpc("validar_cupon", { p_codigo: codigo });
        if (error) throw error;
        return Array.isArray(data) && data.length ? data[0] : null;
    },

    /* true si se gastó ahora; false si ya estaba usado o vencido. Lanza error si falla la conexión. */
    async canjearCupon(codigo) {
        const { data, error } = await supabaseClient.rpc("canjear_cupon", { p_codigo: codigo });
        if (error) throw error;
        return data === true;
    },

    /*==================================
    CUENTAS Y CARTONCITOS (F6-T2)
    Supabase Auth con email y contraseña. Los datos de
    cada cliente solo los ve ese cliente; las funciones
    admin_* verifican en el servidor que seas admin.
    ==================================*/

    async sesion() {
        const { data } = await supabaseClient.auth.getSession();
        return data?.session || null;
    },
    async ingresar(email, password) {
        const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
        if (error) throw error;
        return data.session;
    },
    async registrar(email, password, nombre) {
        const { data, error } = await supabaseClient.auth.signUp({
            email, password,
            options: { data: { nombre }, emailRedirectTo: location.origin + "/cuenta.html" }
        });
        if (error) throw error;
        return data;
    },
    async salir() {
        await supabaseClient.auth.signOut();
    },
    async recuperarClave(email) {
        const { error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/cuenta.html" });
        if (error) throw error;
    },
    async cambiarClave(password) {
        const { error } = await supabaseClient.auth.updateUser({ password });
        if (error) throw error;
    },
    async miPerfil(id) {
        const { data, error } = await supabaseClient.from("perfiles").select("nombre, es_admin").eq("id", id).maybeSingle();
        if (error) throw error;
        return data;
    },
    async misBeneficios() {
        const { data, error } = await supabaseClient.rpc("mis_beneficios");
        if (error) throw error;
        return data || [];
    },
    async marcarBeneficiosVistos() {
        const { error } = await supabaseClient.rpc("marcar_beneficios_vistos");
        if (error) throw error;
    },
    async adminBuscarClientes(texto) {
        const { data, error } = await supabaseClient.rpc("admin_buscar_clientes", { p_texto: texto });
        if (error) throw error;
        return data || [];
    },
    async adminDarBeneficio(b) {
        const { data, error } = await supabaseClient.rpc("admin_dar_beneficio", {
            p_usuario: b.usuario, p_tipo: b.tipo, p_valor: b.valor, p_aplica_preventa: b.aplicaPreventa,
            p_vence: b.vence, p_mensaje: b.mensaje
        });
        if (error) throw error;
        return data;
    },
    async adminBeneficiosRecientes() {
        const { data, error } = await supabaseClient.rpc("admin_beneficios_recientes");
        if (error) throw error;
        return data || [];
    },

    /*==================================
    ARREPENTIMIENTO (F6-T5)
    Se guarda por una función del servidor: nadie
    puede leer la tabla salvo el panel admin.
    ==================================*/

    async registrarArrepentimiento({ nombre, contacto, pedido }) {
        const { data, error } = await supabaseClient.rpc("registrar_arrepentimiento", {
            p_nombre: nombre, p_contacto: contacto, p_pedido: pedido
        });
        if (error) throw error;
        return data;
    },

    async adminArrepentimientosRecientes() {
        const { data, error } = await supabaseClient.rpc("admin_arrepentimientos_recientes");
        if (error) throw error;
        return data || [];
    },

    async adminMarcarArrepentimiento(codigo, atendido) {
        const { error } = await supabaseClient.rpc("admin_marcar_arrepentimiento", {
            p_codigo: codigo, p_atendido: atendido
        });
        if (error) throw error;
    },

    /*==================================
    GUÍA DE TALLES
    ==================================*/
 
    async getSizeGuide(id) {
        const { data, error } = await supabaseClient
            .from("size_guides")
            .select("talles")
            .select("talles, imagen_guia")
            .eq("id", id)
            .single();
        if (error) { console.error(error); return null; }
        return data;
    }

};