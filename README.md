# Pagy-Web

El rincón de SrPagy en internet: webcore + animecore antiguo, con efectos modernos.

## Estructura

| Ruta | Qué es |
|---|---|
| `index.html` | Marco del sitio: marquesina, cabecera, menú, ventana principal, pie y Konata |
| `secciones/*.html` | El contenido de cada sección (se carga dentro de la ventana principal) |
| `css/style.css` | Todos los estilos, ordenados por partes (hay un índice al inicio del archivo) |
| `js/app.js` | Navegación entre secciones, efectos, diálogo de Homura y filtros de descargas |
| `js/fairy.js` | Cursor de brillitos |
| `Des/` | Archivos para descargar (skins, etc.) |
| `img/` | Imágenes y videos (`img/descargas/` = portadas de las descargas) |
| `nada.html`, `Gapy.html` | Páginas secretas 👀 |

## Cómo...

- **Cambiar lo que dice Homura:** edita la lista `<ol class="dialogo-guion">` en `secciones/inicio.html` (una frase por cada `<li>`).
- **Agregar una descarga:** al final de `secciones/descargas.html` hay una PLANTILLA comentada. Cópiala dentro de `<div class="descargas-grid">`. Los números de los filtros se cuentan solos.
- **Agregar una pregunta:** copia un bloque `<details class="faq-item">` en `secciones/preguntas.html`.
- **Agregar una novedad:** agrega un `<li>` en la lista de Novedades de `secciones/inicio.html`.
- **Agregar una sección:** crea `secciones/nombre.html`, agrégala en `SECCIONES` dentro de `js/app.js` y pon un enlace `#nombre` en el menú de `index.html`.
- **Poner un GIF pesado:** conviértelo a `.mp4` (pesa mucho menos) y usa `<video class="anime-media" data-src="img/archivo.mp4" muted loop playsinline autoplay></video>`.

## Probar en tu PC

Las secciones se cargan con `fetch`, así que abrir `index.html` con doble clic no funciona.
Usa un servidor local, por ejemplo la extensión **Live Server** de VS Code
(clic derecho en `index.html` → *Open with Live Server*).

Si cambias `css/style.css` o `js/app.js`, sube el número de versión en `index.html`
(`style.css?v=2.0` → `?v=2.1`) para que los visitantes no vean la versión vieja guardada.

## Efectos

En la barra de estado (abajo de la ventana principal) está el botón **✦ Efectos: sí / no**.
Si el sistema tiene las animaciones desactivadas, la página arranca en modo calmado;
con el botón se activan y la elección se recuerda.
