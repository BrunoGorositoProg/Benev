const SUPABASE_URL = "https://mojwlddkxztnkbntpulh.supabase.co";
const SUPABASE_KEY = "sb_publishable_-jVVmWkAH8ragZhJoU5eeA_SS6L_h19";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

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