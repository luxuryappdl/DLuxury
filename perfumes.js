
/* =========================================================
   DL LUXURY
   PERFUMES - TIENDA / VENTAS
   SUPABASE + STORAGE

   ARCHIVO:
   perfumes.js

   CATEGORÍA:
   Perfumes = categoria_id 4

   STORAGE:
   productos/perfume

   DESCUENTOS:
   - Lee descuento y precio_final desde Supabase.
   - Muestra precio original y precio rebajado.
   - Muestra etiqueta con porcentaje de descuento.
   - Aplica el precio final al carrito y favoritos.
   - Muestra los descuentos en el modal.

   IMPORTANTE:
   - Este archivo maneja EXCLUSIVAMENTE PERFUMES.
   - No modifica productos.
   - Evita doble carga del archivo.
   - Evita doble clic / doble evento al agregar al carrito.
   - El botón agrega al carrito y NO redirige.

   FILTRO GÉNERO:
   - Para él = Hombre + Unisex
   - Para ella = Mujer + Unisex
   - Todos = Hombre + Mujer + Unisex
========================================================= */


/* =========================================================
   PROTECCIÓN CONTRA DOBLE CARGA
========================================================= */

if (window.__DL_LUXURY_PERFUMES_JS_LOADED__) {

    console.warn(
        "DL Luxury: perfumes.js ya fue cargado. Se evita una segunda inicialización."
    );

} else {

    window.__DL_LUXURY_PERFUMES_JS_LOADED__ = true;

    document.addEventListener("DOMContentLoaded", () => {


        /* =====================================================
           CONFIGURACIÓN SUPABASE
        ===================================================== */

        const SUPABASE_URL =
            "https://brnyvkqwkosgtpugxcge.supabase.co";

        const SUPABASE_KEY =
            "sb_publishable_Qdae9GUtmuosAPP4kemF3A_Vr4HFo0n";

        const CATEGORIA_PERFUMES = 4;

        const STORAGE_BUCKET =
            "productos";

        const STORAGE_CARPETA =
            "perfume";


        /* =====================================================
           CONFIGURACIÓN LOCALSTORAGE
        ===================================================== */

        const STORAGE_FAVORITOS =
            "dlLuxuryFavoritos";

        const STORAGE_CARRITO =
            "dlLuxuryCarrito";

        const PLACEHOLDER =
            "https://placehold.co/600x700?text=Sin+imagen";


        /* =====================================================
           SUPABASE
        ===================================================== */

        if (!window.supabase) {

            console.error(
                "DL Luxury: Supabase no está cargado."
            );

            return;
        }

        const supabaseClient =
            window.supabase.createClient(
                SUPABASE_URL,
                SUPABASE_KEY
            );

        window.perfumesSupabase =
            supabaseClient;


        /* =====================================================
           ELEMENTOS HTML
        ===================================================== */

        const productosTienda =
            document.getElementById(
                "productosTienda"
            );

        const sinResultados =
            document.getElementById(
                "sinResultados"
            );

        const buscarProducto =
            document.getElementById(
                "buscarProducto"
            );

        const filtroCategoria =
            document.getElementById(
                "filtroCategoria"
            );

        const ordenarProductos =
            document.getElementById(
                "ordenarProductos"
            );

        const botonesGenero =
            document.querySelectorAll(
                ".genero-btn"
            );


        /* =====================================================
           MODAL
        ===================================================== */

        const modalProducto =
            document.getElementById(
                "modalProducto"
            );

        const cerrarModalProducto =
            document.getElementById(
                "cerrarModalProducto"
            );

        const modalProductoImagen =
            document.getElementById(
                "modalProductoImagen"
            );

        const modalProductoNombre =
            document.getElementById(
                "modalProductoNombre"
            );

        const modalProductoDescripcion =
            document.getElementById(
                "modalProductoDescripcion"
            );

        const modalProductoPrecioOriginal =
            document.getElementById(
                "modalProductoPrecioOriginal"
            );

        const modalProductoPrecio =
            document.getElementById(
                "modalProductoPrecio"
            );

        const modalProductoDescuento =
            document.getElementById(
                "modalProductoDescuento"
            );

        const modalProductoStock =
            document.getElementById(
                "modalProductoStock"
            );

        const modalProductoComprar =
            document.getElementById(
                "modalProductoComprar"
            );

        const modalProductoFavorito =
            document.getElementById(
                "modalProductoFavorito"
            );


        /* =====================================================
           VARIABLES
        ===================================================== */

        let productos = [];

        let productosFiltrados = [];

        let generoActual = "todos";

        let productoModalActual = null;


        /* =====================================================
           PROTECCIÓN DEL CARRITO
        ===================================================== */

        let agregandoAlCarrito = false;

        if (
            typeof window.__DL_LUXURY_PERFUMES_CART_LOCK__ ===
            "undefined"
        ) {

            window.__DL_LUXURY_PERFUMES_CART_LOCK__ =
                false;
        }


        /* =====================================================
           FUNCIONES DE DESCUENTO
        ===================================================== */

        function tieneDescuento(producto) {

            if (!producto) {
                return false;
            }

            const precioOriginal =
                Number(producto.precio) || 0;

            const descuento =
                Number(producto.descuento) || 0;

            const precioFinal =
                Number(producto.precio_final) || 0;

            return (
                descuento > 0 &&
                precioOriginal > 0 &&
                precioFinal > 0 &&
                precioFinal < precioOriginal
            );
        }


        function obtenerPrecioFinal(producto) {

            if (!producto) {
                return 0;
            }

            const precioOriginal =
                Number(producto.precio) || 0;

            if (tieneDescuento(producto)) {

                return Number(
                    producto.precio_final
                );
            }

            return precioOriginal;
        }


        function obtenerPorcentajeDescuento(producto) {

            if (!tieneDescuento(producto)) {
                return 0;
            }

            const precioOriginal =
                Number(producto.precio) || 0;

            const precioFinal =
                Number(producto.precio_final) || 0;

            if (precioOriginal <= 0) {
                return 0;
            }

            return Math.round(
                (
                    (precioOriginal - precioFinal) /
                    precioOriginal
                ) * 100
            );
        }


        /* =====================================================
           FAVORITOS
        ===================================================== */

        function obtenerFavoritos() {

            try {

                const favoritos =
                    JSON.parse(
                        localStorage.getItem(
                            STORAGE_FAVORITOS
                        )
                    );

                return Array.isArray(favoritos)
                    ? favoritos
                    : [];

            } catch (error) {

                console.error(
                    "Error leyendo favoritos:",
                    error
                );

                return [];
            }
        }


        function guardarFavoritos(favoritos) {

            localStorage.setItem(
                STORAGE_FAVORITOS,
                JSON.stringify(favoritos)
            );
        }


        function esFavorito(id) {

            const favoritos =
                obtenerFavoritos();

            return favoritos.some(
                favorito =>
                    String(
                        favorito.id ??
                        favorito
                    ) ===
                    String(id)
            );
        }


        function alternarFavorito(producto) {

            if (
                !producto ||
                !producto.id
            ) {

                return;
            }

            if (
                Number(producto.categoria_id) !==
                CATEGORIA_PERFUMES
            ) {

                console.warn(
                    "DL Luxury: intento de favorito fuera de perfumes."
                );

                return;
            }

            let favoritos =
                obtenerFavoritos();

            const indice =
                favoritos.findIndex(
                    favorito =>
                        String(
                            favorito.id ??
                            favorito
                        ) ===
                        String(
                            producto.id
                        )
                );

            if (indice >= 0) {

                favoritos.splice(
                    indice,
                    1
                );

                mostrarMensaje(
                    "Producto eliminado de favoritos"
                );

            } else {

                favoritos.push({

                    id:
                        producto.id,

                    nombre:
                        producto.nombre,

                    precio:
                        obtenerPrecioFinal(producto),

                    precio_original:
                        Number(producto.precio) || 0,

                    precio_final:
                        obtenerPrecioFinal(producto),

                    descuento:
                        Number(producto.descuento) || 0,

                    imagen:
                        obtenerURLImagen(
                            producto.imagen
                        ),

                    genero:
                        producto.genero,

                    categoria_id:
                        CATEGORIA_PERFUMES
                });

                mostrarMensaje(
                    "Producto agregado a favoritos"
                );
            }

            guardarFavoritos(
                favoritos
            );

            actualizarCorazones();

            actualizarFavoritoModal();
        }


        /* =====================================================
           CARRITO
        ===================================================== */

        function obtenerCarrito() {

            try {

                const carrito =
                    JSON.parse(
                        localStorage.getItem(
                            STORAGE_CARRITO
                        )
                    );

                return Array.isArray(carrito)
                    ? carrito
                    : [];

            } catch (error) {

                console.error(
                    "Error leyendo carrito:",
                    error
                );

                return [];
            }
        }


        function guardarCarrito(carrito) {

            localStorage.setItem(
                STORAGE_CARRITO,
                JSON.stringify(carrito)
            );
        }


        /* =====================================================
           AGREGAR AL CARRITO

           IMPORTANTE:
           - Agrega el producto.
           - NO redirige.
           - Respeta el stock.
           - Evita doble clic.
           - Utiliza el precio final si tiene descuento.
        ===================================================== */

        function agregarAlCarrito(producto) {

            if (
                agregandoAlCarrito ||
                window.__DL_LUXURY_PERFUMES_CART_LOCK__
            ) {

                return false;
            }

            if (
                !producto ||
                !producto.id
            ) {

                return false;
            }

            /* SOLO PERFUMES */

            if (
                Number(producto.categoria_id) !==
                CATEGORIA_PERFUMES
            ) {

                console.warn(
                    "DL Luxury: el producto no pertenece a perfumes."
                );

                return false;
            }

            agregandoAlCarrito = true;

            window.__DL_LUXURY_PERFUMES_CART_LOCK__ =
                true;

            try {

                const stock =
                    Number(
                        producto.stock
                    ) || 0;

                if (stock <= 0) {

                    mostrarMensaje(
                        "Este producto está agotado"
                    );

                    return false;
                }

                let carrito =
                    obtenerCarrito();

                const indice =
                    carrito.findIndex(
                        item =>
                            String(
                                item.id
                            ) ===
                            String(
                                producto.id
                            )
                    );

                const precioOriginal =
                    Number(producto.precio) || 0;

                const precioFinal =
                    obtenerPrecioFinal(producto);

                const porcentajeDescuento =
                    obtenerPorcentajeDescuento(producto);

                if (indice >= 0) {

                    const cantidadActual =
                        Number(
                            carrito[indice].cantidad
                        ) || 0;

                    if (
                        cantidadActual >=
                        stock
                    ) {

                        mostrarMensaje(
                            "No hay más stock disponible"
                        );

                        return false;
                    }

                    carrito[indice].cantidad =
                        cantidadActual + 1;

                    /* ACTUALIZAR INFORMACIÓN */

                    carrito[indice].nombre =
                        producto.nombre;

                    carrito[indice].descripcion =
                        producto.descripcion || "";

                    carrito[indice].precio =
                        precioFinal;

                    carrito[indice].precio_original =
                        precioOriginal;

                    carrito[indice].precio_final =
                        precioFinal;

                    carrito[indice].descuento =
                        Number(producto.descuento) || 0;

                    carrito[indice].porcentaje_descuento =
                        porcentajeDescuento;

                    carrito[indice].imagen =
                        obtenerURLImagen(
                            producto.imagen
                        );

                    carrito[indice].stock =
                        stock;

                    carrito[indice].genero =
                        producto.genero || "";

                    carrito[indice].categoria_id =
                        CATEGORIA_PERFUMES;

                } else {

                    carrito.push({

                        id:
                            producto.id,

                        nombre:
                            producto.nombre,

                        descripcion:
                            producto.descripcion || "",

                        precio:
                            precioFinal,

                        precio_original:
                            precioOriginal,

                        precio_final:
                            precioFinal,

                        descuento:
                            Number(producto.descuento) || 0,

                        porcentaje_descuento:
                            porcentajeDescuento,

                        imagen:
                            obtenerURLImagen(
                                producto.imagen
                            ),

                        stock:
                            stock,

                        genero:
                            producto.genero || "",

                        categoria_id:
                            CATEGORIA_PERFUMES,

                        cantidad:
                            1
                    });
                }

                guardarCarrito(
                    carrito
                );

                actualizarContadorCarrito();

                mostrarMensaje(
                    "Producto agregado al carrito"
                );

                return true;

            } catch (error) {

                console.error(
                    "Error agregando perfume al carrito:",
                    error
                );

                mostrarMensaje(
                    "No se pudo agregar el producto al carrito"
                );

                return false;

            } finally {

                setTimeout(
                    () => {

                        agregandoAlCarrito =
                            false;

                        window.__DL_LUXURY_PERFUMES_CART_LOCK__ =
                            false;

                    },
                    500
                );
            }
        }


        /* =====================================================
           CONTADOR CARRITO
        ===================================================== */

        function actualizarContadorCarrito() {

            const contador =
                document.getElementById(
                    "contadorCarrito"
                );

            if (!contador) {
                return;
            }

            const carrito =
                obtenerCarrito();

            const cantidad =
                carrito.reduce(
                    (
                        total,
                        item
                    ) =>
                        total +
                        (
                            Number(
                                item.cantidad
                            ) || 0
                        ),
                    0
                );

            contador.textContent =
                cantidad;

            contador.style.display =
                cantidad > 0
                    ? "flex"
                    : "none";
        }


        /* =====================================================
           URL DE IMAGEN
        ===================================================== */

        function obtenerURLImagen(imagen) {

            if (!imagen) {
                return PLACEHOLDER;
            }

            const valor =
                String(
                    imagen
                ).trim();

            if (!valor) {
                return PLACEHOLDER;
            }

            /* DATA IMAGE */

            if (
                valor.startsWith(
                    "data:image/"
                )
            ) {

                return valor;
            }

            /* URL COMPLETA */

            if (
                valor.startsWith(
                    "http://"
                ) ||
                valor.startsWith(
                    "https://"
                )
            ) {

                return valor;
            }

            let ruta =
                valor.replace(
                    /^\/+/,
                    ""
                );

            /* SI VIENE COMO URL DE STORAGE */

            const marcadorStorage =
                "/storage/v1/object/public/";

            if (
                ruta.includes(
                    marcadorStorage
                )
            ) {

                const posicion =
                    ruta.indexOf(
                        marcadorStorage
                    );

                ruta =
                    ruta.substring(
                        posicion +
                        marcadorStorage.length
                    );
            }

            ruta =
                ruta.replace(
                    /^\/+/,
                    ""
                );

            /* QUITAR BUCKET */

            if (
                ruta.startsWith(
                    `${STORAGE_BUCKET}/`
                )
            ) {

                ruta =
                    ruta.substring(
                        `${STORAGE_BUCKET}/`.length
                    );
            }

            /* SI VIENE COMO productos/perfume/... */

            if (
                ruta.startsWith(
                    "productos/perfume/"
                )
            ) {

                ruta =
                    ruta.substring(
                        "productos/".length
                    );
            }

            /* SI VIENE COMO perfume/... */

            if (
                ruta.startsWith(
                    `${STORAGE_CARPETA}/`
                )
            ) {

                return (
                    `${SUPABASE_URL}/storage/v1/object/public/` +
                    `${STORAGE_BUCKET}/${ruta}`
                );
            }

            /* SI VIENE SOLO EL NOMBRE */

            if (
                !ruta.includes("/")
            ) {

                ruta =
                    `${STORAGE_CARPETA}/${ruta}`;
            }

            /* ASEGURAR CARPETA PERFUME */

            if (
                !ruta.startsWith(
                    `${STORAGE_CARPETA}/`
                )
            ) {

                ruta =
                    `${STORAGE_CARPETA}/${ruta}`;
            }

            return (
                `${SUPABASE_URL}/storage/v1/object/public/` +
                `${STORAGE_BUCKET}/${ruta}`
            );
        }


        /* =====================================================
           CARGAR PRODUCTOS
        ===================================================== */

        async function cargarProductos() {

            if (!productosTienda) {

                console.error(
                    "No existe #productosTienda"
                );

                return;
            }

            productosTienda.innerHTML = `
                <div style="
                    grid-column: 1 / -1;
                    padding: 40px 20px;
                    text-align: center;
                    color: #777;
                    font-size: 14px;
                ">
                    Cargando perfumes...
                </div>
            `;

            try {

                const {
                    data,
                    error
                } =
                    await supabaseClient
                        .from("productos")
                        .select(`
                            id,
                            nombre,
                            genero,
                            descripcion,
                            precio,
                            descuento,
                            precio_final,
                            stock,
                            imagen,
                            activo,
                            categoria_id,
                            creado_en
                        `)
                        .eq(
                            "categoria_id",
                            CATEGORIA_PERFUMES
                        )
                        .eq(
                            "activo",
                            true
                        )
                        .order(
                            "creado_en",
                            {
                                ascending: false
                            }
                        );

                if (error) {
                    throw error;
                }

                productos =
                    Array.isArray(data)
                        ? data.filter(
                            producto =>
                                Number(
                                    producto.categoria_id
                                ) ===
                                CATEGORIA_PERFUMES
                        )
                        : [];

                productosFiltrados =
                    [
                        ...productos
                    ];

                mostrarProductos();

            } catch (error) {

                console.error(
                    "Error cargando perfumes:",
                    error
                );

                productos = [];

                productosFiltrados = [];

                productosTienda.innerHTML = `
                    <div style="
                        grid-column: 1 / -1;
                        padding: 50px 20px;
                        text-align: center;
                        color: #d00000;
                    ">

                        <i
                            class="fa-solid fa-triangle-exclamation"
                            style="
                                display:block;
                                font-size:35px;
                                margin-bottom:12px;
                            "
                        ></i>

                        <strong>
                            No se pudieron cargar los perfumes
                        </strong>

                        <p style="
                            margin-top:8px;
                            font-size:13px;
                            color:#777;
                        ">
                            Revisa tu conexión e
                            inténtalo nuevamente.
                        </p>

                    </div>
                `;

                if (sinResultados) {

                    sinResultados.style.display =
                        "none";
                }
            }
        }


        /* =====================================================
           FILTROS
        ===================================================== */

        function aplicarFiltros() {

            let resultado =
                [
                    ...productos
                ];


            /* =================================================
               FILTRO GÉNERO

               Para él:
               Hombre + Unisex

               Para ella:
               Mujer + Unisex

               Todos:
               Hombre + Mujer + Unisex
            ================================================= */

            if (
                generoActual &&
                generoActual !== "todos"
            ) {

                resultado =
                    resultado.filter(
                        producto => {

                            const genero =
                                String(
                                    producto.genero ||
                                    ""
                                )
                                    .trim()
                                    .toLowerCase();


                            /* UNISEX */

                            if (
                                genero === "unisex" &&
                                (
                                    generoActual === "hombre" ||
                                    generoActual === "mujer"
                                )
                            ) {

                                return true;
                            }


                            /* HOMBRE / MUJER */

                            return (
                                genero ===
                                generoActual.toLowerCase()
                            );
                        }
                    );
            }


            /* =================================================
               BUSCADOR
            ================================================= */

            const texto =
                buscarProducto
                    ? buscarProducto.value
                        .trim()
                        .toLowerCase()
                    : "";

            if (texto) {

                resultado =
                    resultado.filter(
                        producto => {

                            const nombre =
                                String(
                                    producto.nombre ||
                                    ""
                                ).toLowerCase();

                            const descripcion =
                                String(
                                    producto.descripcion ||
                                    ""
                                ).toLowerCase();

                            const genero =
                                String(
                                    producto.genero ||
                                    ""
                                ).toLowerCase();

                            return (
                                nombre.includes(texto) ||
                                descripcion.includes(texto) ||
                                genero.includes(texto)
                            );
                        }
                    );
            }


            /* =================================================
               CATEGORÍA
            ================================================= */

            if (
                filtroCategoria &&
                filtroCategoria.value &&
                filtroCategoria.value !== "todos"
            ) {

                if (
                    filtroCategoria.value !==
                    "perfumes"
                ) {

                    resultado = [];
                }
            }


            /* =================================================
               ORDEN
            ================================================= */

            const orden =
                ordenarProductos
                    ? ordenarProductos.value
                    : "";

            switch (orden) {

                case "precio-menor":

                    resultado.sort(
                        (a, b) =>
                            obtenerPrecioFinal(a) -
                            obtenerPrecioFinal(b)
                    );

                    break;


                case "precio-mayor":

                    resultado.sort(
                        (a, b) =>
                            obtenerPrecioFinal(b) -
                            obtenerPrecioFinal(a)
                    );

                    break;


                case "nombre-az":

                    resultado.sort(
                        (a, b) =>
                            String(
                                a.nombre || ""
                            ).localeCompare(
                                String(
                                    b.nombre || ""
                                ),
                                "es",
                                {
                                    sensitivity:
                                        "base"
                                }
                            )
                    );

                    break;


                case "nombre-za":

                    resultado.sort(
                        (a, b) =>
                            String(
                                b.nombre || ""
                            ).localeCompare(
                                String(
                                    a.nombre || ""
                                ),
                                "es",
                                {
                                    sensitivity:
                                        "base"
                                }
                            )
                    );

                    break;


                case "nuevo":

                    resultado.sort(
                        (a, b) =>
                            new Date(
                                b.creado_en || 0
                            ) -
                            new Date(
                                a.creado_en || 0
                            )
                    );

                    break;


                case "stock":

                    resultado.sort(
                        (a, b) =>
                            Number(
                                b.stock || 0
                            ) -
                            Number(
                                a.stock || 0
                            )
                    );

                    break;
            }

            productosFiltrados =
                resultado;
        }


        /* =====================================================
           MOSTRAR PRODUCTOS
        ===================================================== */

        function mostrarProductos() {

            aplicarFiltros();

            productosTienda.innerHTML =
                "";

            if (
                productosFiltrados.length === 0
            ) {

                if (sinResultados) {

                    sinResultados.style.display =
                        "block";
                }

                return;
            }

            if (sinResultados) {

                sinResultados.style.display =
                    "none";
            }

            productosFiltrados.forEach(
                producto => {

                    const tarjeta =
                        crearTarjetaProducto(
                            producto
                        );

                    productosTienda.appendChild(
                        tarjeta
                    );
                }
            );

            actualizarCorazones();
        }


        /* =====================================================
           CREAR TARJETA
        ===================================================== */

        function crearTarjetaProducto(producto) {

            const tarjeta =
                document.createElement(
                    "article"
                );

            tarjeta.className =
                "producto-card";

            tarjeta.dataset.id =
                producto.id;

            const stock =
                Number(
                    producto.stock
                ) || 0;

            const precioOriginal =
                Number(
                    producto.precio
                ) || 0;

            const precioFinal =
                obtenerPrecioFinal(producto);

            const descuentoActivo =
                tieneDescuento(producto);

            const porcentajeDescuento =
                obtenerPorcentajeDescuento(producto);

            const imagen =
                obtenerURLImagen(
                    producto.imagen
                );

            const favorito =
                esFavorito(
                    producto.id
                );

            let textoStock = "";

            let claseStock = "";


            if (stock <= 0) {

                textoStock =
                    "Agotado";

                claseStock =
                    "agotado";

            } else if (stock <= 3) {

                textoStock =
                    `Poco stock · ${stock} disponibles`;

                claseStock =
                    "poco-stock";

            } else {

                textoStock =
                    `${stock} disponibles`;

                claseStock =
                    "disponible";
            }


            const generoTexto =
                obtenerTextoGenero(
                    producto.genero
                );


            const descripcion =
                producto.descripcion &&
                    String(
                        producto.descripcion
                    ).trim()
                    ? String(
                        producto.descripcion
                    ).trim()
                    : "Sin descripción disponible.";


            /* =================================================
               PRECIO CON DESCUENTO
            ================================================= */

            let bloquePrecio = "";

            if (descuentoActivo) {

                bloquePrecio = `
                    <div class="producto-precio-oferta">

                        <span class="precio-original">
                            ${formatearPrecio(precioOriginal)}
                        </span>

                        <span class="precio-descuento">
                            ${formatearPrecio(precioFinal)}
                        </span>

                        <span class="producto-etiqueta-descuento">
                            -${porcentajeDescuento}%
                        </span>

                    </div>
                `;

            } else {

                bloquePrecio = `
                    <div class="producto-precio">

                        ${formatearPrecio(precioOriginal)}

                    </div>
                `;
            }


            tarjeta.innerHTML = `
                <div class="producto-imagen-container">

                    <img
                        class="producto-imagen"
                        src="${escaparHTML(imagen)}"
                        alt="${escaparHTML(
                producto.nombre ||
                "Perfume"
            )}"
                        loading="lazy"
                    >

                    <button
                        type="button"
                        class="btn-favorito ${favorito
                    ? "favorito-activo"
                    : ""
                }"
                        data-id="${producto.id}"
                        aria-label="${favorito
                    ? "Quitar de favoritos"
                    : "Agregar a favoritos"
                }"
                    >

                        <i class="${favorito
                    ? "fa-solid fa-heart"
                    : "fa-regular fa-heart"
                }"></i>

                    </button>

                </div>


                <div class="producto-info">

                    <span class="producto-genero">

                        ${escaparHTML(
                    generoTexto
                )}

                    </span>


                    <h3 class="producto-nombre">

                        ${escaparHTML(
                    producto.nombre ||
                    "Sin nombre"
                )}

                    </h3>


                    <p class="producto-descripcion">

                        ${escaparHTML(
                    descripcion
                )}

                    </p>


                    ${bloquePrecio}


                    <div class="producto-stock ${claseStock}">

                        ${escaparHTML(
                    textoStock
                )}

                    </div>


                    <button
                        type="button"
                        class="btn-comprar"
                        data-id="${producto.id}"
                        ${stock <= 0
                    ? "disabled"
                    : ""
                }
                    >

                        ${stock <= 0
                    ? "Agotado"
                    : "Agregar al carrito"
                }

                    </button>

                </div>
            `;


            /* =================================================
               PROTECCIÓN DE IMAGEN
            ================================================= */

            const imagenElemento =
                tarjeta.querySelector(
                    ".producto-imagen"
                );

            if (imagenElemento) {

                imagenElemento.onerror =
                    function () {

                        this.onerror =
                            null;

                        this.src =
                            PLACEHOLDER;
                    };
            }


            /* =================================================
               CLICK TARJETA
            ================================================= */

            tarjeta.addEventListener(
                "click",
                event => {

                    if (
                        event.target.closest(
                            ".btn-favorito"
                        )
                    ) {

                        return;
                    }

                    if (
                        event.target.closest(
                            ".btn-comprar"
                        )
                    ) {

                        return;
                    }

                    abrirModalProducto(
                        producto
                    );
                }
            );


            /* =================================================
               FAVORITO
            ================================================= */

            const botonFavorito =
                tarjeta.querySelector(
                    ".btn-favorito"
                );

            if (botonFavorito) {

                botonFavorito.addEventListener(
                    "click",
                    event => {

                        event.preventDefault();

                        event.stopPropagation();

                        alternarFavorito(
                            producto
                        );
                    }
                );
            }


            /* =================================================
               AGREGAR AL CARRITO

               IMPORTANTE:
               NO REDIRIGE
            ================================================= */

            const botonComprar =
                tarjeta.querySelector(
                    ".btn-comprar"
                );

            if (botonComprar) {

                botonComprar.addEventListener(
                    "click",
                    event => {

                        event.preventDefault();

                        event.stopPropagation();

                        if (stock <= 0) {
                            return;
                        }

                        agregarAlCarrito(
                            producto
                        );
                    }
                );
            }

            return tarjeta;
        }


        /* =====================================================
           GÉNERO
        ===================================================== */

        function obtenerTextoGenero(genero) {

            const valor =
                String(
                    genero || ""
                ).toLowerCase();

            if (
                valor === "hombre"
            ) {

                return "Perfumes para él";
            }

            if (
                valor === "mujer"
            ) {

                return "Perfumes para ella";
            }

            if (
                valor === "unisex"
            ) {

                return "Perfumes unisex";
            }

            return genero
                ? String(genero)
                : "Perfumes";
        }


        /* =====================================================
           ABRIR MODAL
        ===================================================== */

        function abrirModalProducto(producto) {

            if (!modalProducto) {
                return;
            }

            if (
                !producto ||
                Number(producto.categoria_id) !==
                CATEGORIA_PERFUMES
            ) {

                return;
            }

            productoModalActual =
                producto;

            const imagen =
                obtenerURLImagen(
                    producto.imagen
                );

            const precioOriginal =
                Number(
                    producto.precio
                ) || 0;

            const precioFinal =
                obtenerPrecioFinal(producto);

            const descuentoActivo =
                tieneDescuento(producto);

            const porcentajeDescuento =
                obtenerPorcentajeDescuento(producto);

            const stock =
                Number(
                    producto.stock
                ) || 0;


            /* IMAGEN */

            if (
                modalProductoImagen
            ) {

                modalProductoImagen.src =
                    imagen;

                modalProductoImagen.alt =
                    producto.nombre ||
                    "Perfume";

                modalProductoImagen.onerror =
                    function () {

                        this.onerror =
                            null;

                        this.src =
                            PLACEHOLDER;
                    };
            }


            /* NOMBRE */

            if (
                modalProductoNombre
            ) {

                modalProductoNombre.textContent =
                    producto.nombre ||
                    "Sin nombre";
            }


            /* DESCRIPCIÓN */

            if (
                modalProductoDescripcion
            ) {

                const descripcion =
                    String(
                        producto.descripcion ||
                        ""
                    ).trim();

                modalProductoDescripcion.textContent =
                    descripcion ||
                    "Sin descripción disponible.";

                modalProductoDescripcion.style.display =
                    "block";
            }


            /* =================================================
               PRECIO FINAL
            ================================================= */

            if (
                modalProductoPrecio
            ) {

                modalProductoPrecio.textContent =
                    formatearPrecio(
                        precioFinal
                    );
            }


            /* =================================================
               PRECIO ORIGINAL
            ================================================= */

            if (
                modalProductoPrecioOriginal
            ) {

                if (descuentoActivo) {

                    modalProductoPrecioOriginal.textContent =
                        formatearPrecio(
                            precioOriginal
                        );

                    modalProductoPrecioOriginal.style.display =
                        "inline";
                } else {

                    modalProductoPrecioOriginal.style.display =
                        "none";
                }
            }


            /* =================================================
               ETIQUETA DESCUENTO
            ================================================= */

            if (
                modalProductoDescuento
            ) {

                if (descuentoActivo) {

                    modalProductoDescuento.textContent =
                        `-${porcentajeDescuento}%`;

                    modalProductoDescuento.style.display =
                        "inline-flex";

                } else {

                    modalProductoDescuento.style.display =
                        "none";
                }
            }


            /* STOCK */

            if (
                modalProductoStock
            ) {

                if (stock <= 0) {

                    modalProductoStock.textContent =
                        "Agotado";

                    modalProductoStock.style.color =
                        "#d00000";

                } else if (stock <= 3) {

                    modalProductoStock.textContent =
                        `Poco stock · ${stock} disponibles`;

                    modalProductoStock.style.color =
                        "#d97706";

                } else {

                    modalProductoStock.textContent =
                        `${stock} disponibles`;

                    modalProductoStock.style.color =
                        "#188038";
                }
            }


            /* BOTÓN CARRITO */

            if (
                modalProductoComprar
            ) {

                modalProductoComprar.disabled =
                    stock <= 0;

                modalProductoComprar.textContent =
                    stock <= 0
                        ? "Agotado"
                        : "Agregar al carrito";
            }


            /* FAVORITO */

            actualizarFavoritoModal();


            /* ABRIR */

            modalProducto.classList.add(
                "activo"
            );

            document.body.classList.add(
                "modal-abierto"
            );
        }


        /* =====================================================
           CERRAR MODAL
        ===================================================== */

        function cerrarModal() {

            if (!modalProducto) {
                return;
            }

            modalProducto.classList.remove(
                "activo"
            );

            document.body.classList.remove(
                "modal-abierto"
            );

            productoModalActual =
                null;
        }


        /* =====================================================
           FAVORITO MODAL
        ===================================================== */

        function actualizarFavoritoModal() {

            if (
                !modalProductoFavorito ||
                !productoModalActual
            ) {

                return;
            }

            const favorito =
                esFavorito(
                    productoModalActual.id
                );

            if (favorito) {

                modalProductoFavorito.innerHTML = `
                    <i class="fa-solid fa-heart"></i>
                    Quitar de favoritos
                `;

                modalProductoFavorito.style.color =
                    "#e00000";

            } else {

                modalProductoFavorito.innerHTML = `
                    <i class="fa-regular fa-heart"></i>
                    Agregar a favoritos
                `;

                modalProductoFavorito.style.color =
                    "#111";
            }
        }


        /* =====================================================
           ACTUALIZAR CORAZONES
        ===================================================== */

        function actualizarCorazones() {

            document
                .querySelectorAll(
                    ".btn-favorito"
                )
                .forEach(
                    boton => {

                        const id =
                            boton.dataset.id;

                        const activo =
                            esFavorito(
                                id
                            );

                        boton.classList.toggle(
                            "favorito-activo",
                            activo
                        );

                        boton.innerHTML =
                            activo
                                ? `<i class="fa-solid fa-heart"></i>`
                                : `<i class="fa-regular fa-heart"></i>`;

                        boton.setAttribute(
                            "aria-label",
                            activo
                                ? "Quitar de favoritos"
                                : "Agregar a favoritos"
                        );
                    }
                );
        }


        /* =====================================================
           EVENTOS DEL MODAL
        ===================================================== */

        if (
            cerrarModalProducto
        ) {

            cerrarModalProducto.addEventListener(
                "click",
                cerrarModal
            );
        }


        if (
            modalProducto
        ) {

            modalProducto.addEventListener(
                "click",
                event => {

                    if (
                        event.target ===
                        modalProducto
                    ) {

                        cerrarModal();
                    }
                }
            );
        }


        document.addEventListener(
            "keydown",
            event => {

                if (
                    event.key === "Escape" &&
                    modalProducto &&
                    modalProducto.classList.contains(
                        "activo"
                    )
                ) {

                    cerrarModal();
                }
            }
        );


        /* =====================================================
           BOTÓN CARRITO DEL MODAL

           IMPORTANTE:
           NO REDIRIGE A carrito.html
        ===================================================== */

        if (
            modalProductoComprar
        ) {

            modalProductoComprar.addEventListener(
                "click",
                event => {

                    event.preventDefault();

                    event.stopPropagation();

                    if (
                        !productoModalActual
                    ) {

                        return;
                    }

                    agregarAlCarrito(
                        productoModalActual
                    );
                }
            );
        }


        /* =====================================================
           FAVORITO DEL MODAL
        ===================================================== */

        if (
            modalProductoFavorito
        ) {

            modalProductoFavorito.addEventListener(
                "click",
                event => {

                    event.preventDefault();

                    event.stopPropagation();

                    if (
                        !productoModalActual
                    ) {

                        return;
                    }

                    alternarFavorito(
                        productoModalActual
                    );
                }
            );
        }


        /* =====================================================
           BOTONES DE GÉNERO
        ===================================================== */

        botonesGenero.forEach(
            boton => {

                boton.addEventListener(
                    "click",
                    () => {

                        botonesGenero.forEach(
                            otroBoton => {

                                otroBoton.classList.remove(
                                    "active"
                                );
                            }
                        );

                        boton.classList.add(
                            "active"
                        );

                        generoActual =
                            String(
                                boton.dataset.genero ||
                                "todos"
                            )
                                .trim()
                                .toLowerCase();

                        mostrarProductos();
                    }
                );
            }
        );


        /* =====================================================
           BUSCADOR
        ===================================================== */

        if (
            buscarProducto
        ) {

            buscarProducto.addEventListener(
                "input",
                () => {

                    mostrarProductos();
                }
            );
        }


        /* =====================================================
           FILTRO CATEGORÍA
        ===================================================== */

        if (
            filtroCategoria
        ) {

            filtroCategoria.addEventListener(
                "change",
                () => {

                    mostrarProductos();
                }
            );
        }


        /* =====================================================
           ORDENAR
        ===================================================== */

        if (
            ordenarProductos
        ) {

            ordenarProductos.addEventListener(
                "change",
                () => {

                    mostrarProductos();
                }
            );
        }


        /* =====================================================
           FORMATEAR PRECIO
        ===================================================== */

        function formatearPrecio(precio) {

            const numero =
                Number(
                    precio
                ) || 0;

            return numero.toLocaleString(
                "es-GT",
                {
                    style: "currency",
                    currency: "GTQ",
                    minimumFractionDigits: 2
                }
            );
        }


        /* =====================================================
           ESCAPAR HTML
        ===================================================== */

        function escaparHTML(valor) {

            return String(
                valor ?? ""
            )
                .replace(
                    /&/g,
                    "&amp;"
                )
                .replace(
                    /</g,
                    "&lt;"
                )
                .replace(
                    />/g,
                    "&gt;"
                )
                .replace(
                    /"/g,
                    "&quot;"
                )
                .replace(
                    /'/g,
                    "&#039;"
                );
        }


        /* =====================================================
           MENSAJES
        ===================================================== */

        function mostrarMensaje(mensaje) {

            let contenedor =
                document.querySelector(
                    ".mensaje-perfumes"
                );

            if (!contenedor) {

                contenedor =
                    document.createElement(
                        "div"
                    );

                contenedor.className =
                    "mensaje-perfumes";

                contenedor.style.position =
                    "fixed";

                contenedor.style.left =
                    "50%";

                contenedor.style.bottom =
                    "90px";

                contenedor.style.transform =
                    "translateX(-50%) translateY(20px)";

                contenedor.style.zIndex =
                    "999999";

                contenedor.style.padding =
                    "12px 18px";

                contenedor.style.background =
                    "#050505";

                contenedor.style.color =
                    "#fff";

                contenedor.style.borderRadius =
                    "9px";

                contenedor.style.fontSize =
                    "13px";

                contenedor.style.fontWeight =
                    "600";

                contenedor.style.boxShadow =
                    "0 8px 25px rgba(0,0,0,.2)";

                contenedor.style.opacity =
                    "0";

                contenedor.style.pointerEvents =
                    "none";

                contenedor.style.transition =
                    "all .25s ease";

                document.body.appendChild(
                    contenedor
                );
            }

            contenedor.textContent =
                mensaje;

            contenedor.style.opacity =
                "1";

            contenedor.style.transform =
                "translateX(-50%) translateY(0)";

            clearTimeout(
                contenedor._timer
            );

            contenedor._timer =
                setTimeout(
                    () => {

                        contenedor.style.opacity =
                            "0";

                        contenedor.style.transform =
                            "translateX(-50%) translateY(20px)";

                    },
                    2200
                );
        }


        /* =====================================================
           CARGA INICIAL
        ===================================================== */

        actualizarContadorCarrito();

        cargarProductos();


        /* =====================================================
           AVISAR QUE SUPABASE ESTÁ LISTO
        ===================================================== */

        window.perfumesSupabaseListo =
            true;

        document.dispatchEvent(
            new CustomEvent(
                "perfumesSupabaseListo"
            )
        );


        /* =====================================================
           FUNCIONES GLOBALES
        ===================================================== */

        window.perfumes = {

            recargar:
                cargarProductos,

            obtenerProductos:
                () => [
                    ...productos
                ],

            obtenerFiltrados:
                () => [
                    ...productosFiltrados
                ],

            abrirProducto:
                abrirModalProducto,

            cerrarProducto:
                cerrarModal,

            agregarCarrito:
                agregarAlCarrito,

            alternarFavorito:
                alternarFavorito,

            actualizarCarrito:
                actualizarContadorCarrito
        };

    });
}
