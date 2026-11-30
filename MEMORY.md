# MEMORY.md: NewBoard

Memoria del proyecto. Se actualiza después de cada cambio con una entrada fechada.

## Qué es

Pizarra digital original, construida con HTML5 Canvas y JavaScript vanilla, sin frameworks ni build. Tiene dos formas de uso:

- **Web**: `index.html`. Publicación con GitHub Pages en proceso (ver Historial).
- **Escritorio Windows**: Electron 44.7.2 + electron-builder 26.15.3, con instalador NSIS per-machine (Archivos de programa y acceso directo en el Escritorio).

Nombre oficial: **NewBoard**. El nombre anterior y el cambio quedan registrados en el historial.

## Ubicación y enlaces

- Carpeta: `D:\Info Usuarios\SENA\Desktop\Apps REA\NewBoard`
- Repositorio: https://github.com/jzgapps/newboard (pendiente de crear)
- Web: https://jzgapps.github.io/newboard/ (pendiente de publicar)

## Estructura

```
index.html          Estructura y barra de herramientas
css/styles.css      Estilos: maquetación con flexbox, touch-action: none en el lienzo
js/canvas.js        BoardCanvas: viewport (pan/zoom), rejilla, render de elementos, exportar PNG, ResizeObserver
js/tools.js         ToolManager: lápiz, borrador, línea, rectángulo, elipse, texto, nota, mover lienzo, puntero
js/history.js       History: deshacer/rehacer con snapshots JSON
js/app.js           Orquestador: UI, campo de texto, atajos de teclado, botones
electron/main.js    Proceso principal de Electron (ventana, instancia única)
build/icon.ico      Icono de la app (generado con Pillow)
tests/unit.js       Pruebas en Node: transformaciones, historial, entrada de puntero, texto
tests/e2e.js        Pruebas E2E en Electron: ratón y teclado reales, puntero de lápiz simulado, maquetación
package.json        Scripts (start, test, dist) y configuración de electron-builder
AGENTS.md           Reglas para agentes de IA
```

## Historial de cambios

- **2026-10-14 · v1.0.0**: base web (lienzo, pan/zoom, rejilla, lápiz, borrador, formas, texto, notas, deshacer/rehacer, exportar PNG, limpiar). Pruebas de humo en Node (13 aserciones). Empaquetado con Electron + NSIS, icono generado e instalador 1.0.0 de 106 MiB.
- **2026-10-14 · v1.0.1**: correcciones.
  - Texto y notas no aparecían: el `mousedown` quitaba el foco al cuadro de texto y el campo estaba posicionado respecto al viewport. Se corrigió con foco diferido y posición relativa al lienzo. Las notas se confirman con Ctrl+Enter.
  - Lápiz XP-PEN G430S "pegado": se añadió `touch-action: none`, procesamiento de eventos coalescidos, filtro por `pointerId`, y manejo de `pointercancel` y `lostpointercapture`. Instalador 1.0.1.
- **2026-11-30 · Reorganización**: el proyecto pasó de `Escritorio\JZG_WhiteBoard` a `Escritorio\Apps REA\`.
  - Había una copia previa idéntica en `Apps REA\JZG_WhiteBoard` (90 archivos, 0 diferencias por SHA-256). Se reemplazó.
  - El movimiento directo falló porque la carpeta raíz estaba bloqueada por un proceso que no se pudo identificar. Se copió con robocopy y se verificó: 7.571 archivos, 1.078.279.959 bytes, 90 hashes SHA-256 coincidentes.
  - El original del Escritorio no se pudo eliminar por completo. Quedó una carpeta vacía bloqueada (pendiente).
- **2026-11-30 · Renombrado a NewBoard**: carpeta, `package.json` (`name: newboard`, `productName: NewBoard`, `appId: com.jzg.newboard`, `shortcutName`), título y marca de la página, comentario de `electron/main.js`, README y dependencias de `package-lock.json`.
- **2026-11-30 · Documentación**: creados `AGENTS.md` y `MEMORY.md`.
- **2026-11-30 · Pruebas automatizadas**: añadidos `tests/unit.js` y `tests/e2e.js`, y el script `npm test`.
  - Línea base sobre v1.0.1: unitarias 2 fallos, E2E 6 fallos.
- **2026-11-30 · Correcciones encontradas por las pruebas**:
  - **Lápiz**: un "up" perdido dejaba el trazo siguiendo el lápiz flotando (474 px fuera de contacto) y bloqueaba los trazos siguientes, porque `activePointerId` nunca se liberaba. Corregido: un nuevo `pointerdown` del mismo puntero cierra el trazo anterior, y un `pointermove` con `buttons === 0` también lo cierra.
  - **Texto**: al hacer clic en el lienzo con un cuadro de texto abierto, el texto se perdía y no se abría el siguiente. Corregido: `commitText(false)` confirma sin ocultar el cuadro, el lienzo cancela `mousedown` para no robar el foco, y un clic en el lienzo con otra herramienta confirma el texto pendiente.
  - **Maquetación**: con una ventana de 1280 px la barra ocupa 2 líneas (103 px), pero el lienzo usaba `calc(100% - 53px)`, así que quedaba cortado (borde inferior en 763 px con ventana de 738). Corregido con flexbox y `ResizeObserver`, que mantiene el bitmap del lienzo igual que su contenedor.
  - **Prueba débil**: la prueba de "lápiz vuelve a dibujar" pasaba por la línea sobrante del trazo anterior. Se añadió la comprobación de línea sobrante.
- **2026-11-30 · Resultado de pruebas (código corregido)**: `npm test` → unitarias 27/27 y E2E todas las comprobaciones en verde.

## Decisiones y trampas

- **Tabletas (XP-PEN)**: el canvas necesita `touch-action: none`. Sin eso, el navegador captura el trazo del lápiz y este queda "pegado".
- **Estado del puntero**: `activePointerId` debe liberarse siempre. Un `up` puede perderse; por eso hay dos guardas (nuevo `pointerdown` del mismo id y `buttons === 0`).
- **Texto y notas**: el `mousedown` quita el foco al elemento activo. Por eso el foco del campo se difiere con `setTimeout` y el lienzo cancela `mousedown`.
- **Tamaño del lienzo**: no volver a usar `calc(100% - Npx)`. La barra cambia de altura al envolverse. El lienzo debe seguir a su contenedor con `ResizeObserver`.
- **Coordenadas de prueba**: la ventana de 1280x800 deja un lienzo de unos 634 px de alto. Las pruebas E2E usan solo coordenadas por debajo de 600 px y a la derecha del área de formas cuando hace falta.
- **Esperas de maquetación**: la ventana se redimensiona al mostrarse. La prueba espera 300 ms antes de medir el layout.
- **Atajos**: se desactivan mientras el cuadro de texto está visible; si no, escribir "e" o "r" cambia de herramienta.
- **Instalador de ~106 MiB**: supera el límite de 100 MiB de GitHub para archivos en git. No se versiona `dist/`. Para distribuirlo, usar GitHub Releases. Git LFS no se puede usar con GitHub Pages.
- **`npm run dist` con la app abierta**: los binarios de `dist\win-unpacked` quedan bloqueados. Cierra la app antes de generar el instalador.
- **electron-builder**: la primera ejecución descarga NSIS y 7-Zip, así que necesita conexión.
- **Cambio de appId y productName**: NewBoard es una aplicación distinta de JZG WhiteBoard. Ambas pueden coexistir en el mismo equipo.
- **Herramienta `browser` de OpenCode**: no pudo abrir `file://` ni conectarse al navegador de escritorio. Las pruebas visuales se hacen con Electron (Chromium real).
- **Servidor local en Windows**: usar `127.0.0.1`. `localhost` falló en la prueba por resolverse a IPv6.
- **Bloqueo de carpetas**: no se cierran procesos ajenos. Si una carpeta está bloqueada, se copia y se verifica antes de eliminar el original.
- **Icono**: `build/icon.ico` se generó con Pillow con un script temporal que no está en el repositorio.

## Pendientes

- Probar físicamente con la XP-PEN G430S. En este entorno no es posible; las pruebas simulan los eventos del lápiz.
- Decidir la licencia. `package.json` dice MIT, pero no existe archivo `LICENSE`.
- Decidir la versión. Se mantiene 1.0.1.
- Ejecutar la instalación real (UAC, Program Files, acceso directo). No se hizo para no modificar el equipo.
- Eliminar la carpeta vacía `Escritorio\JZG_WhiteBoard`, que sigue bloqueada.
- Decidir si el instalador se publica en GitHub Releases.
- Firma de código (Windows SmartScreen).
