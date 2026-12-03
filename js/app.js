/* =========================================================
   PAGY-WEB · app.js
   - Carga las secciones de /secciones sin recargar la página
   - Efectos: estrellas, aparición al hacer scroll, inclinación 3D
   - Inicio: diálogo de Homura + "tiempo detenido" (su escudo)
   - Descargas: filtros
   - Redes: burbujas 3D
========================================================= */
(() => {
    "use strict";

    /* ---------- Secciones ----------
       Para agregar una sección nueva:
       1) crea secciones/nombre.html
       2) agrégala aquí abajo
       3) pon un enlace href="#nombre" en el menú de index.html */
    const SECCIONES = {
        inicio: "Inicio.html",
        descargas: "Descargas.html",
        redes: "Redes.html",
        preguntas: "Preguntas.html",
        animes: "Animes.html",
    };
    const SECCION_INICIAL = "inicio";

    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

    const raiz = document.documentElement;
    const contenido = $("#contenido");
    const textoSeccion = $("#seccion-texto");
    const dirRuta = $("#dir-ruta");
    const estadoTexto = $("#estado-texto");
    const ventanaPrincipal = $(".medio");
    const punteroFino = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sistemaCalmado = window.matchMedia("(prefers-reduced-motion: reduce)");

    const cache = new Map();
    let navegaciones = 0;
    let primeraCarga = true;
    let limpiezas = [];
    let observadorRevelar = null;
    let observadorVideos = null;

    const efectosOn = () => !raiz.classList.contains("fx-off");

    const escaparHTML = (texto) =>
        String(texto).replace(/[&<>"']/g, (c) => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
        })[c]);

    function estado(texto) {
        if (estadoTexto) estadoTexto.textContent = texto;
    }

    function leer(clave, almacen = localStorage) {
        try { return almacen.getItem(clave); } catch (e) { return null; }
    }

    function guardar(clave, valor, almacen = localStorage) {
        try { almacen.setItem(clave, valor); } catch (e) { /* modo privado */ }
    }


    /* =====================================================
       Efectos: sí / no
    ===================================================== */
    function pintarBotonEfectos() {
        const btn = $("#btn-efectos");
        if (!btn) return;
        const on = efectosOn();
        btn.textContent = on ? "✦ Efectos: sí" : "✧ Efectos: no";
        btn.setAttribute("aria-pressed", String(on));
    }

    function aplicarEfectos(on, avisar = true) {
        raiz.classList.toggle("fx-off", !on);
        pintarBotonEfectos();
        if (!on) $$(".revelar").forEach((el) => el.classList.add("visible"));
        document.dispatchEvent(new CustomEvent("pagy:efectos", { detail: { on } }));
        if (avisar) estado(on ? "Efectos activados ✦" : "Efectos desactivados");
    }

    function prepararEfectos() {
        $("#btn-efectos")?.addEventListener("click", () => {
            const on = !efectosOn();
            guardar("pagy-efectos", on ? "on" : "off");
            aplicarEfectos(on);
        });

        // Si nadie eligió con el botón, seguimos la preferencia del sistema
        sistemaCalmado.addEventListener?.("change", () => {
            if (!leer("pagy-efectos")) aplicarEfectos(!sistemaCalmado.matches, false);
        });

        pintarBotonEfectos();
    }


    /* =====================================================
       Detalles de la interfaz
    ===================================================== */

    // Letras con ola en el menú
    function prepararOndas() {
        $$("[data-wave]").forEach((el) => {
            const texto = el.textContent.trim();
            el.setAttribute("aria-label", texto);
            el.textContent = "";
            Array.from(texto).forEach((letra, i) => {
                const span = document.createElement("span");
                span.className = "letra";
                span.setAttribute("aria-hidden", "true");
                span.style.setProperty("--i", i);
                span.textContent = letra;
                el.append(span);
            });
        });
    }

    // Estrellitas del fondo
    function crearEstrellas() {
        const capa = $(".fx-estrellas");
        if (!capa) return;
        const simbolos = ["✦", "✧", "★", "☆", "✩", "♡"];
        const cantidad = window.innerWidth < 600 ? 14 : 28;
        const frag = document.createDocumentFragment();
        for (let i = 0; i < cantidad; i++) {
            const s = document.createElement("span");
            s.textContent = simbolos[i % simbolos.length];
            s.style.left = `${(Math.random() * 100).toFixed(2)}%`;
            s.style.top = `${(Math.random() * 100).toFixed(2)}%`;
            s.style.setProperty("--t", `${(10 + Math.random() * 16).toFixed(1)}px`);
            s.style.setProperty("--d", `${(2.5 + Math.random() * 3.5).toFixed(2)}s`);
            s.style.setProperty("--delay", `${(-Math.random() * 6).toFixed(2)}s`);
            frag.append(s);
        }
        capa.append(frag);
    }

    // Botones _ y □ de las ventanas
    function prepararVentanas() {
        $$("[data-accion='minimizar']").forEach((btn) => {
            btn.addEventListener("click", () => {
                const ventana = btn.closest(".ventana");
                const minimizada = ventana.classList.toggle("minimizada");
                btn.setAttribute("aria-label", minimizada ? "Restaurar" : "Minimizar");
                btn.title = minimizada ? "Restaurar" : "Minimizar";
                estado(minimizada ? "Ventana minimizada (vuelve a pulsar _ )" : "Listo");
            });
        });

        $$("[data-accion='maximizar']").forEach((btn) => {
            btn.addEventListener("click", () => {
                const max = document.body.classList.toggle("maximizado");
                $$("[data-accion='maximizar']").forEach((b) => {
                    b.textContent = max ? "❐" : "□";
                    b.setAttribute("aria-label", max ? "Restaurar tamaño" : "Maximizar");
                    b.title = max ? "Restaurar tamaño" : "Maximizar";
                });
            });
        });
    }

    // Konata: volver arriba
    function prepararKonata() {
        const btn = $("#btn-top");
        if (!btn) return;

        btn.addEventListener("click", (e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: efectosOn() ? "smooth" : "auto" });
        });

        let pendiente = false;
        const actualizar = () => {
            pendiente = false;
            btn.classList.toggle("visible", window.scrollY > 300);
        };
        window.addEventListener("scroll", () => {
            if (!pendiente) {
                pendiente = true;
                requestAnimationFrame(actualizar);
            }
        }, { passive: true });
        actualizar();
    }

    // Reloj, contador de visitas y año
    function prepararBarraEstado() {
        const reloj = $("#reloj");
        const tic = () => {
            if (reloj) {
                reloj.textContent = new Date().toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
            }
        };
        tic();
        setInterval(tic, 10000);

        // Visitas de este navegador (una por sesión)
        let visitas = parseInt(leer("pagy-visitas"), 10) || 0;
        if (!leer("pagy-sesion", sessionStorage)) {
            visitas += 1;
            guardar("pagy-visitas", String(visitas));
            guardar("pagy-sesion", "1", sessionStorage);
        }
        const contador = $("#contador");
        if (contador) contador.textContent = String(Math.max(visitas, 1)).padStart(5, "0");

        const anio = $("#anio");
        if (anio) anio.textContent = String(new Date().getFullYear());
    }


    /* =====================================================
       Navegación entre secciones
    ===================================================== */
    function nombreDesdeHash() {
        let hash = location.hash.slice(1);
        try { hash = decodeURIComponent(hash); } catch (e) { /* hash raro */ }
        return hash.trim().toLowerCase() || SECCION_INICIAL;
    }

    async function obtenerSeccion(nombre) {
        if (cache.has(nombre)) return cache.get(nombre);
        const res = await fetch(`secciones/${nombre}.html`, { cache: "no-cache" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const html = await res.text();
        cache.set(nombre, html);
        return html;
    }

    function marcarMenu(nombre) {
        $$(".menu-item").forEach((a) => {
            if (a.getAttribute("href") === `#${nombre}`) a.setAttribute("aria-current", "page");
            else a.removeAttribute("aria-current");
        });
    }

    function limpiarSeccion() {
        limpiezas.forEach((fn) => {
            try { fn(); } catch (e) { /* nada */ }
        });
        limpiezas = [];
        observadorRevelar?.disconnect();
        observadorVideos?.disconnect();
    }

    async function navegar() {
        const nombre = nombreDesdeHash();
        const existe = Object.prototype.hasOwnProperty.call(SECCIONES, nombre);
        const id = ++navegaciones;
        const archivo = existe ? nombre : "???";

        limpiarSeccion();
        ventanaPrincipal?.classList.remove("minimizada");
        marcarMenu(existe ? nombre : null);
        textoSeccion.textContent = existe ? SECCIONES[nombre] : "Error.html";
        dirRuta.textContent = `C:\\PagyWeb\\secciones\\${archivo}.html`;
        document.title = existe ? `${SECCIONES[nombre].replace(".html", "")} ✦ Pagy-Web` : "Error ✦ Pagy-Web";
        estado(`Abriendo ${archivo}.html...`);

        // Si tarda, mostramos la barrita de carga estilo XP
        const temporizador = setTimeout(() => {
            if (id === navegaciones) contenido.innerHTML = plantillaCargando();
        }, 200);

        let html;
        if (!existe) {
            html = plantillaNoExiste(nombre);
        } else {
            try {
                html = await obtenerSeccion(nombre);
            } catch (e) {
                html = plantillaFallo(nombre);
            }
        }

        clearTimeout(temporizador);
        if (id !== navegaciones) return; // ya se pidió otra sección

        contenido.innerHTML = html;
        // Primero se preparan las tarjetas (antes de pintar) y luego la animación de entrada
        iniciarSeccion(existe ? nombre : null);
        if (efectosOn()) {
            contenido.classList.remove("entrando");
            void contenido.offsetWidth; // reinicia la animación
            contenido.classList.add("entrando");
        }
        estado("Listo");

        if (!primeraCarga) {
            const arriba = ventanaPrincipal.getBoundingClientRect().top;
            if (arriba < 0) {
                ventanaPrincipal.scrollIntoView({ behavior: efectosOn() ? "smooth" : "auto", block: "start" });
            }
            contenido.focus({ preventScroll: true });
        }
        primeraCarga = false;
    }

    function precargarSecciones() {
        const enReposo = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
        enReposo(() => {
            Object.keys(SECCIONES).forEach((n) => obtenerSeccion(n).catch(() => {}));
        });
    }

    function plantillaCargando() {
        return `
        <div class="cargando">
            <div class="cargando-caja">
                Cargando...
                <div class="barra-progreso"><span></span></div>
            </div>
        </div>`;
    }

    function plantillaError(mensaje, acciones) {
        return `
        <div class="Padre">
            <div class="ventana error-xp">
                <div class="barra-xp">
                    <span class="titulo">Error</span>
                    <div class="botones"><a href="#inicio" class="boton cerrar" aria-label="Cerrar">X</a></div>
                </div>
                <div class="error-cuerpo">
                    <span class="error-icono" aria-hidden="true">X</span>
                    <p>${mensaje}</p>
                </div>
                <img src="img/homuraviolenciafamiliar.gif" alt="Homura a punto de darle una cachetada a alguien" width="500" height="337" loading="lazy">
                <div class="error-acciones">${acciones}</div>
            </div>
        </div>`;
    }

    function plantillaNoExiste(nombre) {
        return plantillaError(
            `No se encontró <code>secciones/${escaparHTML(nombre.slice(0, 60))}.html</code><br>Esa sección no existe (todavía).`,
            `<a href="#inicio" class="btn-xp">Aceptar</a>`
        );
    }

    function plantillaFallo(nombre) {
        return plantillaError(
            `No se pudo cargar <code>secciones/${escaparHTML(nombre)}.html</code><br>
             Revisa tu conexión. Si abriste el archivo directo desde tu PC, usa un servidor local
             (por ejemplo, la extensión Live Server de VS Code).`,
            `<button type="button" class="btn-xp" data-reintentar>Reintentar</button>`
        );
    }


    /* =====================================================
       Al cargar una sección
    ===================================================== */
    const INICIOS = {
        inicio: iniciarInicio,
        descargas: iniciarDescargas,
        redes: iniciarBurbujas,
    };

    function iniciarSeccion(nombre) {
        prepararEnlacesExternos(contenido);
        prepararVideos(contenido);
        prepararRevelado(contenido);
        prepararTilt(contenido);
        $$("[data-reintentar]", contenido).forEach((b) => b.addEventListener("click", navegar));
        if (nombre && INICIOS[nombre]) INICIOS[nombre]();
    }

    // Los enlaces a otras páginas se abren en otra pestaña
    function prepararEnlacesExternos(ctx) {
        $$("a[href^='http']", ctx).forEach((a) => {
            if (a.host !== location.host) {
                a.target = "_blank";
                a.rel = "noopener";
            }
        });
    }

    // Si un video no carga (por ejemplo, el hosting no acepta .mp4), se usa el GIF original
    function usarGif(video) {
        const gif = video.dataset.gif;
        if (!gif || !video.isConnected) return;
        const img = document.createElement("img");
        img.src = gif;
        img.alt = video.getAttribute("aria-label") || "";
        img.className = video.className;
        img.width = video.width;
        img.height = video.height;
        img.decoding = "async";
        video.replaceWith(img);
    }

    // Videos (antes GIFs pesados): se cargan cuando estás por verlos
    function prepararVideos(ctx) {
        const videos = $$("video[data-src]", ctx);
        if (!videos.length) return;

        const cargar = (video) => {
            video.addEventListener("error", () => usarGif(video), { once: true });
            video.muted = true;
            video.src = video.dataset.src;
            video.removeAttribute("data-src");
            const p = video.play();
            if (p && p.catch) p.catch(() => {});
        };

        if (!("IntersectionObserver" in window)) {
            videos.forEach(cargar);
            return;
        }
        if (!observadorVideos) {
            observadorVideos = new IntersectionObserver((entradas) => {
                entradas.forEach((e) => {
                    if (!e.isIntersecting) return;
                    observadorVideos.unobserve(e.target);
                    cargar(e.target);
                });
            }, { rootMargin: "300px 0px" });
        }
        videos.forEach((v) => observadorVideos.observe(v));
    }

    // Aparición suave de tarjetas al hacer scroll
    function prepararRevelado(ctx) {
        if (!efectosOn() || !("IntersectionObserver" in window)) return;
        const elementos = $$(".Hijo, .descarga, .faq-item, .nota-descargas", ctx);

        if (!observadorRevelar) {
            observadorRevelar = new IntersectionObserver((entradas) => {
                entradas
                    .filter((e) => e.isIntersecting)
                    .forEach((e, i) => {
                        const el = e.target;
                        observadorRevelar.unobserve(el);
                        el.style.setProperty("--retraso", `${Math.min(i, 5) * 90}ms`);
                        el.classList.add("visible");
                        const fin = (ev) => {
                            if (ev.target !== el || ev.propertyName !== "opacity") return;
                            el.classList.remove("revelar", "visible");
                            el.style.removeProperty("--retraso");
                            el.removeEventListener("transitionend", fin);
                        };
                        el.addEventListener("transitionend", fin);
                    });
            }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
        }

        elementos.forEach((el) => {
            el.classList.add("revelar");
            observadorRevelar.observe(el);
        });
    }

    // Inclinación 3D + brillo (solo con mouse)
    function prepararTilt(ctx) {
        if (!punteroFino.matches) return;
        $$("[data-tilt]", ctx).forEach((el) => {
            el.addEventListener("pointermove", (e) => {
                if (!efectosOn()) return;
                const r = el.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width;
                const y = (e.clientY - r.top) / r.height;
                el.classList.add("inclinando");
                el.style.setProperty("--rx", `${((0.5 - y) * 8).toFixed(2)}deg`);
                el.style.setProperty("--ry", `${((x - 0.5) * 10).toFixed(2)}deg`);
                el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
                el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
            });
            el.addEventListener("pointerleave", () => {
                el.classList.remove("inclinando");
                el.style.removeProperty("--rx");
                el.style.removeProperty("--ry");
            });
        });
    }


    /* =====================================================
       Inicio: Homura
    ===================================================== */
    function iniciarInicio() {
        const dialogo = $("#dialogo", contenido);
        if (!dialogo) return;

        const texto = $(".dialogo-texto", dialogo);
        const lector = $(".dialogo-lector", dialogo);
        const cuerpo = $(".dialogo-cuerpo", dialogo);
        const botonSiguiente = $(".dialogo-siguiente", dialogo);
        const contador = $(".dialogo-contador", dialogo);
        const lineas = $$(".dialogo-guion li", dialogo).map((li) => li.textContent.trim()).filter(Boolean);
        if (!lineas.length) return;

        let indice = 0;
        let intervalo = null;
        let lineaActual = "";
        const temporizadores = [];

        function terminarLinea() {
            clearInterval(intervalo);
            intervalo = null;
            texto.textContent = lineaActual;
            dialogo.classList.add("listo");
        }

        function decir(linea, marca) {
            clearInterval(intervalo);
            intervalo = null;
            lineaActual = linea;
            if (lector) lector.textContent = linea;
            if (contador) contador.textContent = marca || `${indice + 1}/${lineas.length}`;
            dialogo.classList.remove("listo");

            if (!efectosOn()) {
                terminarLinea();
                return;
            }

            const letras = Array.from(linea);
            let n = 0;
            texto.textContent = "";
            intervalo = setInterval(() => {
                n += 1;
                texto.textContent = letras.slice(0, n).join("");
                if (n >= letras.length) terminarLinea();
            }, 34);
        }

        function avanzar() {
            if (intervalo) {
                terminarLinea(); // primer clic: completa la frase
                return;
            }
            indice = (indice + 1) % lineas.length;
            decir(lineas[indice]);
        }

        cuerpo.addEventListener("click", (e) => {
            if (!e.target.closest(".dialogo-siguiente")) avanzar();
        });
        botonSiguiente.addEventListener("click", avanzar);

        decir(lineas[0]);

        // --- El escudo: detener el tiempo ---
        const escudo = $("#escudo", contenido);
        const lineaDetener = dialogo.dataset.detener || "El tiempo se ha detenido.";
        const lineaReanudar = dialogo.dataset.reanudar || "...Y vuelve a correr.";

        escudo?.addEventListener("click", () => {
            if (document.body.classList.contains("tiempo-detenido")) return;

            const r = escudo.getBoundingClientRect();
            document.body.classList.add("tiempo-detenido");
            estado("⏸ Tiempo detenido");
            decir(lineaDetener, "⏸");

            if (efectosOn()) {
                const onda = document.createElement("div");
                onda.className = "onda-tiempo fx-tiempo";
                onda.setAttribute("aria-hidden", "true");
                onda.style.left = `${r.left + r.width / 2}px`;
                onda.style.top = `${r.top + r.height / 2}px`;
                document.body.append(onda);
                temporizadores.push(setTimeout(() => onda.remove(), 1300));
            }

            const aviso = document.createElement("div");
            aviso.className = "aviso-tiempo fx-tiempo";
            aviso.setAttribute("aria-hidden", "true");
            aviso.textContent = "⏸ TIEMPO DETENIDO";
            document.body.append(aviso);

            temporizadores.push(setTimeout(() => {
                aviso.remove();
                document.body.classList.remove("tiempo-detenido");
                estado("Listo");
                decir(lineaReanudar, "▶");
            }, 3200));
        });

        limpiezas.push(() => {
            clearInterval(intervalo);
            temporizadores.forEach(clearTimeout);
            document.body.classList.remove("tiempo-detenido");
            $$(".onda-tiempo, .aviso-tiempo").forEach((el) => el.remove());
        });
    }


    /* =====================================================
       Descargas: filtros
    ===================================================== */
    function iniciarDescargas() {
        const botones = $$(".filtro", contenido);
        const tarjetas = $$(".descarga", contenido);

        botones.forEach((boton) => {
            const filtro = boton.dataset.filtro;
            const cuantas = filtro === "todo"
                ? tarjetas.length
                : tarjetas.filter((t) => t.dataset.categoria === filtro).length;
            const num = $(".filtro-num", boton);
            if (num) num.textContent = String(cuantas);

            boton.addEventListener("click", () => {
                botones.forEach((b) => b.setAttribute("aria-pressed", String(b === boton)));
                tarjetas.forEach((t) => {
                    const mostrar = filtro === "todo" || t.dataset.categoria === filtro;
                    t.hidden = !mostrar;
                    if (mostrar && efectosOn()) {
                        t.classList.remove("aparecer");
                        void t.offsetWidth;
                        t.classList.add("aparecer");
                    }
                });
                const nombre = boton.firstChild.textContent.trim();
                estado(filtro === "todo" ? "Mostrando todas las descargas" : `Filtro: ${nombre}`);
            });
        });
    }


    /* =====================================================
       Redes: burbujas con brillo 3D
    ===================================================== */
    function iniciarBurbujas() {
        if (!punteroFino.matches) return;

        $$(".vita-bubble", contenido).forEach((burbuja) => {
            burbuja.addEventListener("pointermove", (e) => {
                if (!efectosOn()) return;
                const r = burbuja.getBoundingClientRect();
                const x = ((e.clientX - r.left) / r.width) * 100;
                const y = ((e.clientY - r.top) / r.height) * 100;
                burbuja.style.transform =
                    `perspective(600px) rotateX(${(50 - y) / 4}deg) rotateY(${(x - 50) / 4}deg)`;
                burbuja.style.setProperty("--shine-x", `${x}%`);
                burbuja.style.setProperty("--shine-y", `${y}%`);
            });

            burbuja.addEventListener("pointerleave", () => {
                burbuja.style.transform = "perspective(600px) rotateX(0deg) rotateY(0deg)";
                burbuja.style.setProperty("--shine-x", "30%");
                burbuja.style.setProperty("--shine-y", "25%");
            });
        });
    }


    /* =====================================================
       Arranque
    ===================================================== */
    prepararOndas();
    crearEstrellas();
    prepararVentanas();
    prepararKonata();
    prepararBarraEstado();
    prepararEfectos();

    window.addEventListener("hashchange", navegar);
    navegar();
    precargarSecciones();
})();
