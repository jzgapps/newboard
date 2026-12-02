# MEMORY.md: NewBoard

Memoria del proyecto. Se actualiza después de cada cambio con una entrada fechada.

## Qué es

Pizarra digital original, construida con HTML5 Canvas y JavaScript vanilla, sin frameworks ni build. Tiene tres formas de uso:

- **Web**: `index.html`, publicada en https://jzgapps.github.io/newboard/ con GitHub Pages (GitHub Actions).
- **Escritorio Windows (Electron)**: Electron 44.7.2 + electron-builder 26.15.3, con instalador NSIS per-machine (Archivos de programa y acceso directo en el Escritorio).
- **Escritorio Windows (Rust/Tauri)**: Tauri 2.13 con WebView2, en la rama `rust`. Mismo frontend, instalador NSIS per-machine más pequeño. Sitio adicional en https://jzgapps.github.io/newboard/rust/.

Nombre oficial: **NewBoard**. El nombre anterior y el cambio quedan registrados en el historial.

## Ubicación y enlaces

- Carpeta: `D:\Info Usuarios\SENA\Desktop\Apps REA\NewBoard`
- Repositorio: https://github.com/jzgapps/newboard (público, rama `main`)
- Web: https://jzgapps.github.io/newboard/
- Instalador local: `dist\NewBoard-Setup-1.0.3.exe` (unos 106 MiB, no versionado; publicado como asset de la Release)

## Estructura

```
index.html                    Estructura y barra de herramientas
css/styles.css                Estilos: maquetación con flexbox, touch-action: none en el lienzo
js/canvas.js                  BoardCanvas: viewport (pan/zoom), fondo (blanco/transparente), cuadrícula, render de elementos, exportar PNG, ResizeObserver
js/tools.js                   ToolManager: lápiz, borrador, línea, rectángulo, elipse, texto, nota, mover lienzo, puntero
js/history.js                 History: deshacer/rehacer con snapshots JSON
js/app.js                     Orquestador: UI, campo de texto, atajos de teclado, fondo y cuadrícula, botones
electron/main.js              Proceso principal de Electron (ventana, instancia única)
build/icon.ico                Icono de la app (generado con Pillow)
assets/                       Icono del sitio: favicon.ico y favicon.svg (también el logo de la barra)
tests/unit.js                 Pruebas en Node: transformaciones, historial, entrada de puntero, texto, fondo, iconos, cursores, exportación (50)
tests/e2e.js                  Pruebas E2E en Electron: ratón y teclado reales, lápiz simulado, maquetación, fondo, iconos, cursores (62)
src-tauri/                    Proyecto Rust/Tauri (rama rust)
  Cargo.toml                  Dependencias Rust (tauri 2, serde)
  src/main.rs                 Punto de entrada Tauri
  build.rs                    Build script de Tauri
  tauri.conf.json             Configuración Tauri (frontendDist, NSIS perMachine)
  capabilities/default.json   Permisos de la ventana principal
  icons/icon.ico              Icono de la app
dist-web/                     Frontend para Tauri y sitio /rust/ en Pages
  index.html, css/, js/, assets/
.github/workflows/pages.yml   Publica index.html, css/, js/, assets/ y dist-web/ en GitHub Pages
.github/workflows/ci.yml      Pruebas unitarias en cada push/PR (sin npm install)
.gitignore                    node_modules/, dist/, .venv-icon/, src-tauri/target/
package.json                  Scripts (start, test, dist) y configuración de electron-builder
LICENSE                       Licencia MIT
AGENTS.md                     Reglas para agentes de IA
```

## Historial de cambios

- **2026-10-14 · v1.0.0**: base web (lienzo, pan/zoom, rejilla, lápiz, borrador, formas, texto, notas, deshacer/rehacer, exportar PNG, limpiar). Pruebas de humo en Node (13 aserciones). Empaquetado con Electron + NSIS, icono generado e instalador 1.0.0 de 106 MiB.
- **2026-10-14 · v1.0.1**: correcciones.
  - Texto y notas no aparecían: el `mousedown` quitaba el foco al cuadro de texto y el campo estaba posicionado respecto al viewport. Se corrigió con foco diferido y posición relativa al lienzo. Las notas se confirman con Ctrl+Enter.
  - Lápiz XP-PEN G430S "pegado": se añadió `touch-action: none`, procesamiento de eventos coalescidos, filtro por `pointerId`, y manejo de `pointercancel` y `lostpointercapture`. Instalador 1.0.1.
- **2026-11-30 · Reorganización**: el proyecto pasó de `Escritorio\JZG_WhiteBoard` a `Escritorio\Apps REA\`.
  - Había una copia previa idéntica en `Apps REA\JZG_WhiteBoard` (90 archivos, 0 diferencias por SHA-256). Se reemplazó.
  - El movimiento directo falló porque la carpeta raíz estaba bloqueada. Se copió con robocopy y se verificó: 7.571 archivos, 1.078.279.959 bytes, 90 hashes SHA-256 coincidentes.
  - El original del Escritorio se vació, pero la carpeta raíz (vacía) no se pudo eliminar (ver Pendientes).
- **2026-11-30 · Renombrado a NewBoard**: carpeta, `package.json` (`name: newboard`, `productName: NewBoard`, `appId: com.jzg.newboard`, `shortcutName`), título y marca de la página, comentario de `electron/main.js`, README y dependencias de `package-lock.json`. Búsqueda posterior: no quedan referencias al nombre antiguo salvo la regla de AGENTS.md y este historial.
- **2026-11-30 · Documentación**: creados `AGENTS.md` y `MEMORY.md`.
- **2026-11-30 · Pruebas automatizadas**: añadidos `tests/unit.js` y `tests/e2e.js`, y el script `npm test`.
  - Línea base sobre v1.0.1: unitarias 2 fallos, E2E 6 fallos.
- **2026-11-30 · Correcciones encontradas por las pruebas**:
  - **Lápiz**: un "up" perdido dejaba el trazo siguiendo el lápiz flotando (474 px fuera de contacto) y bloqueaba los trazos siguientes, porque `activePointerId` nunca se liberaba. Corregido: un nuevo `pointerdown` del mismo puntero cierra el trazo anterior, y un `pointermove` con `buttons === 0` también lo cierra.
  - **Texto**: al hacer clic en el lienzo con un cuadro de texto abierto, el texto se perdía y no se abría el siguiente. Corregido: `commitText(false)` confirma sin ocultar el cuadro, el lienzo cancela `mousedown` para no robar el foco, y un clic en el lienzo con otra herramienta confirma el texto pendiente.
  - **Maquetación**: con una ventana de 1280 px la barra ocupa 2 líneas (103 px), pero el lienzo usaba `calc(100% - 53px)`, así que quedaba cortado (borde inferior en 763 px con ventana de 738). Corregido con flexbox y `ResizeObserver`, que mantiene el bitmap del lienzo igual que su contenedor.
  - **Prueba débil**: la prueba de "lápiz vuelve a dibujar" pasaba por la línea sobrante del trazo anterior. Se añadió la comprobación de línea sobrante.
- **2026-11-30 · PNG exportado**: el nombre pasó de `whiteboard-<fecha>.png` a `newboard-<fecha>.png`, por coherencia con el renombrado. Prueba E2E actualizada.
- **2026-11-30 · Instalador regenerado**: se eliminó el `dist/` anterior, que contenía `JZG WhiteBoard Setup 1.0.0.exe` y `1.0.1.exe` (nombre antiguo; no se conservan), y se generó `NewBoard Setup 1.0.1.exe`.
  - Verificado: 8 de 9 archivos del `app.asar` son idénticos al código fuente (`package.json` lo reescribe electron-builder y queda con `name`, `version` y `main`). El asar no incluye tests, documentación ni `node_modules`. El ejecutable arranca con la ventana "NewBoard".
  - El log de electron-builder confirma `oneClick=false perMachine=true`.
  - 7-Zip identifica el instalador como NSIS-3 Unicode con el plugin UAC (elevación de administrador). No se pudo extraer el script interno. La instalación real no se ejecutó.
  - La versión se mantuvo en 1.0.1 aunque incluye correcciones posteriores al 1.0.1 original, porque NewBoard es un producto nuevo (otro `appId`) y el instalador anterior con ese número ya no existe.
- **2026-11-30 · GitHub y Pages**:
  - Repositorio `jzgapps/newboard` creado con el MCP de GitHub (público: el plan *free* de la organización solo permite Pages en repositorios públicos). `gh` está autenticado como `JZGSena`, con rol admin en la organización.
  - Commit inicial `cc8e20d`: 17 archivos, 76 KiB, sin `node_modules` ni `dist`.
  - Pages habilitado por API con fuente *GitHub Actions* antes del primer push. Workflow `pages.yml` con checkout v7, configure-pages v6, upload-pages-artifact v5 y deploy-pages v5 (tags comprobados). Primer despliegue: run 46472479368, todos los pasos en `success`.
  - La URL del repositorio (`homepage`) apunta al sitio.
- **2026-11-30 · Verificación final**:
  - Local: unitarias 24/24 y E2E 43/43 (`npm test`).
  - Sitio publicado: 6 archivos con HTTP 200 e idénticos a los locales (tras normalizar saltos de línea). `AGENTS.md`, `package.json`, `tests/e2e.js` y `electron/main.js` devuelven 404. E2E contra la URL pública: 43/43.
  - Corrección de un error de conteo: antes se anotó "27/27" para las unitarias; el total real es 24.
- **2026-11-30 · Investigación para una versión en Rust**: ver la sección propia más abajo.
- **2026-12-01 · Implementación en Rust (rama `rust`)**: se inicia la versión Rust con Tauri 2.13.
  - Rust 1.100.1 instalado con rustup (toolchain estable MSVC).
  - Proyecto Tauri en `src-tauri/`: `Cargo.toml`, `src/main.rs`, `build.rs`, `tauri.conf.json`, `capabilities/default.json`, `icons/icon.ico`.
  - `frontendDist` apunta a `../dist-web/` (copia del frontend: `index.html`, `css/`, `js/`, `assets/`).
  - NSIS configurado en `bundle.windows.nsis` con `installMode: perMachine` (Archivos de programa + elevación de administrador). Sin firma de código (no hay certificado).
  - Workflow `pages.yml` modificado: en la rama `rust` despliega el sitio principal en la raíz y la versión Rust en `/rust/` (https://jzgapps.github.io/newboard/rust/).
  - Primera compilación falló: el campo `nsis` debe ir dentro de `bundle.windows`, no directamente en `bundle`. Corregido.
  - Compilación exitosa: `newboard.exe` de **8,71 MiB** (vs 106 MiB de Electron), arranca con ventana "NewBoard".
  - tauri-cli 2.8.1 instalado con `cargo install tauri-cli` (17 min de compilación).
  - Commit `2999b33` pusheado a la rama `rust`.
  - Primer despliegue de Pages falló: la rama `rust` no estaba permitida en el entorno `github-pages`. Se añadió con `gh api -X POST repos/jzgapps/newboard/environments/github-pages/deployment-branch-policies -f name=rust`. Reintento exitoso.
  - Sitios verificados (HTTP 200): `/newboard/` (principal) y `/newboard/rust/` (Rust), incluyendo css, js y assets.
  - **E2E contra el sitio Rust publicado: 57/57 OK**.
  - **Instalador NSIS generado**: `NewBoard_1.0.2_x64-setup.exe` de **1,89 MiB** (vs 106 MiB de Electron), porque usa WebView2 del sistema en lugar de Chromium empaquetado. Sin firma (no hay certificado).
  - Instalador Tauri publicado en la Release v1.0.2 junto al de Electron: https://github.com/jzgapps/newboard/releases/tag/v1.0.2
  - **Instalación real del instalador Tauri ejecutada con éxito** (UAC aceptada, código de salida 0). Verificado: `C:\Program Files\NewBoard\NewBoard.exe` de 8,73 MiB, arranca con ventana "NewBoard". La app queda instalada en el equipo.
  - CI actualizado: las pruebas unitarias también se ejecutan en la rama `rust`.
  - Advertencia de compilación: `STATIC_VCRUNTIME is deprecated; use build.windows.staticVCRuntime` (no crítico).
- **2026-12-02 · Cursor visible sobre fondo blanco**: el cursor `crosshair` se perdía sobre el lienzo blanco. Se reemplazó por un cursor SVG personalizado (círculo con borde oscuro, cruz y punto central) con fallback a `crosshair`. Aplicado en `css/styles.css` y `dist-web/css/styles.css`. Pruebas: 93 comprobaciones en verde (36 unit + 57 E2E). Commit `99c1dac` en `rust` y `21e5a54` en `main`.
- **2026-12-02 · Workflow Pages corregido**: el push a `main` sobrescribía el sitio sin `/rust/`. Se modificó `pages.yml` para que siempre haga checkout de la rama `rust` y copie `dist-web/` a `_site/rust/`, sin importar qué rama despliegue. Commit `35bf053`.
- **2026-12-02 · Regla de firma de código en AGENTS.md**: se añadió la sección "Firma de código (pendiente de certificado)" indicando que NO se firman ejecutables hasta disponer de un certificado. Instalador Tauri reconstruido con el cursor nuevo y subido a la Release v1.0.2.
- **2026-12-02 · v1.0.3: cursores por herramienta y exportación en alta resolución**:
  - **Causa de los cursores "invisible"** (borrador y al volver con P): `app.js` y `tools.js` escribían `style.cursor = "crosshair"` en línea tras cada cambio de herramienta o desplazamiento, anulando el cursor SVG del CSS. Eliminados todos los `style.cursor`; el cursor se gobierna ahora con atributos y CSS: `data-tool` (lo fija `ToolManager.setTool`; `index.html` arranca con `data-tool="pen"`) y `data-panning` para el desplazamiento (`grab`/`grabbing`, con la regla al final por igualdad de especificidad).
  - **Cursor del lápiz más fino**: trazos de 1.5 (antes 2.5 y 2) y punto central de r=2 (antes 3).
  - **Cursor del borrador**: SVG de esponja (mismo icono 🧽 del botón de la interfaz) amarilla con borde oscuro y agujeros, visible sobre fondo blanco.
  - **Exportación PNG en alta resolución**: nueva `contentBounds()` calcula los límites del contenido con margen de 40 (incluyendo grosor de trazos y medidas de texto/nota); `exportPNG()` dibuja en un lienzo aparte a escala fija **3x** (tope 8192 px por lado) en lugar de capturar el viewport, así no depende del zoom y los trazos pequeños o repartidos por varios sectores salen nítidos. Conserva cuadrícula, fondo blanco y transparencia. `drawGrid`, `drawElement` y `wrapText` reciben ahora el contexto y la escala como parámetros.
  - **Pruebas**: de 93 a **112 comprobaciones** (50 unit + 62 E2E). Nuevas: `data-tool` por herramienta, cursor distinto para el borrador, restauración del SVG tras P, `grab` en Mover lienzo, trazos finos del SVG, ausencia de `style.cursor` en JS, `contentBounds` con trazos repartidos, escala 3x fija e independencia del zoom. E2E en verde contra los dos sitios publicados (`/newboard/` y `/newboard/rust/`).
  - **Corrección del workflow también en `main`**: el fix de Pages (`35bf053`) solo estaba en `rust`, así que cada push a `main` volvía a borrar `/rust/` (404). Copiado a `main` (`0079ae0`); ahora ambas ramas despliegan siempre `/rust/`.
  - **Release v1.0.3** con ambos instaladores sin firma: `NewBoard-Setup-1.0.3.exe` (111.153.239 bytes) y `NewBoard_1.0.3_x64-setup.exe` (1.981.860 bytes).
  - Commits: `447e0b6` (feat) y `4c5ab3b` (versión 1.0.3) en `rust`; cherry-picks `c92ac36` y `301aadf` en `main`; `0079ae0` (Pages) en `main`. `package-lock.json` y `README.md` actualizados a 1.0.3.
- **2026-12-02 · v1.0.4: instaladores que reemplazan versiones anteriores y limpian el registro**:
  - **Problema**: al instalar una variante sobre la otra (Tauri sobre Electron o al revés) quedaban restos: la entrada de desinstalación de la versión previa en "Programas y características" (p. ej. `NewBoard 1.0.2` de Electron) y archivos huérfanos en `C:\Program Files\NewBoard` (paks, DLLs, `resources`, desinstalador de la otra variante).
  - **Electron**: nuevo `build/installer.nsh` con el macro `customInstall` (electron-builder lo incluye automáticamente desde `build/`). Borra el `uninstall.exe` sobrante de Tauri y elimina las claves de desinstalación de NewBoard en HKLM/HKCU (vistas 64 y 32) que no sean la propia (`${UNINSTALL_APP_KEY}`), comparando los 8 primeros caracteres del `DisplayName` ("NewBoard").
  - **Tauri**: nuevo `src-tauri/windows/hooks.nsh` declarado como `installerHooks` en `tauri.conf.json` (opción soportada por tauri-cli 2.8.1 aunque ausente del schema generado; si la config la rechazara, la alternativa es `nsis.template` con la plantilla completa). `NSIS_HOOK_PREINSTALL` vacía `$INSTDIR` con `RMDir /r` antes de copiar, pero **solo** si la carpeta se llama como la app y el ejecutable no está en uso (se sondea con `Delete`; si está bloqueado se conserva todo para que `CheckIfAppIsRunning` gestione el cierre). `NSIS_HOOK_POSTINSTALL` elimina las claves de desinstalación ajenas (HKLM/HKCU, vistas 64 y 32) conservando la propia `${PRODUCTNAME}`. `SetContext` de Tauri confirma que en x64 se usa `SetRegView 64`; tras la limpieza se restaura a 64.
  - **Versión 1.0.4** en `package.json`, `package-lock.json`, `tauri.conf.json` y `Cargo.toml` (regla de AGENTS.md: incrementar antes de generar un instalador nuevo). `README.md` apunta a la Release `v1.0.4`.
  - **Pruebas**: 112/112 en verde (50 unit + 62 E2E). Ambas builds compilan los hooks NSIS sin errores.
  - **Instalación real de verificación**: Tauri 1.0.4 instalado (UAC aceptada, código 0). Resultado: **1 sola entrada** en el registro (`NewBoard v1.0.4`), eliminada la `NewBoard 1.0.2` de Electron; carpeta solo con `newboard.exe` y `uninstall.exe` (cero restos de Electron); accesos directos de Escritorio e Inicio correctos; la app arranca con la ventana "NewBoard".
  - **Instaladores generados**: `dist\NewBoard-Setup-1.0.4.exe` (Electron, 111.153.981 bytes) y `src-tauri\target\release\bundle\nsis\NewBoard_1.0.4_x64-setup.exe` (Tauri, 1.983.623 bytes), ambos `NotSigned`. Release `v1.0.4` con los dos assets.
  - Commit `e4e278b` en `rust` (los hooks de Electron `build/installer.nsh` se llevan también a `main`).
- **2026-11-30 · v1.0.2: icono, fondo configurable, LICENSE, instalación real y Release**:
  - **Icono del sitio**: `index.html` no declaraba ningún `<link rel="icon">` y el workflow no publicaba `assets/`. Añadidos `assets/favicon.svg` (SVG propio, generado en el momento) y `assets/favicon.ico` (copia de `build/icon.ico`), declarados en la página, más un `<img class="logo">` en la barra de herramientas. Verificado: HTTP 200 en Pages y pruebas E2E que cargan ambos ficheros y el logo.
  - **Fondo configurable**: grupo nuevo en la barra con un desplegable *Fondo* (`white` / `transparent`) y una casilla *Cuadrícula*, con atajo `G`. La preferencia se guarda en `localStorage` (`newboard.settings`) y se recupera al recargar. El fondo y la cuadrícula se pintan con `destination-over` después de los elementos: el borrador solo quita trazos, el damero de transparencia es CSS (no entra en el PNG) y el PNG exportado conserva el alfa. El desplegable anula las letras de los atajos, por eso el handler de teclado lo salta (`instanceof HTMLSelectElement`); además `change` hace `blur()` para no dejar el foco puesto.
  - **Pruebas**: pasan de 24 y 43 a **36 unitarias y 57 E2E** (93 comprobaciones, 0 fallos). Las nuevas cubren favicon/logo, fondo blanco opaco (32000/32000), fondo transparente sin relleno, trazo sobre transparencia, atajo `G` y persistencia tras recargar. E2E contra la web publicada: 57/57.
  - **Versión 1.0.2** en `package.json` y `package-lock.json`. `build.artifactName` es ahora `NewBoard-Setup-${version}.${ext}`, así que el instalador se llama `dist\NewBoard-Setup-1.0.2.exe` (106 MiB).
  - **LICENSE**: añadido el texto MIT (autoría "JZG", 2026); README y estructura actualizados.
  - **Instalación real ejecutada**: instalador lanzado con `Start-Process -Verb RunAs` y `/S` (UAC aceptada), código de salida 0. Verificado: `C:\Program Files\NewBoard` con `NewBoard.exe` y `Uninstall NewBoard.exe`, acceso directo en `C:\Users\Public\Desktop\NewBoard.lnk`, entrada de desinstalación en HKLM `NewBoard 1.0.2`. El `app.asar` instalado: `name=newboard`, `version=1.0.2`, con `assets/favicon.svg` y el código de fondo; la app arranca con la ventana "NewBoard". Queda instalada, no se desinstaló.
  - **Release**: https://github.com/jzgapps/newboard/releases/tag/v1.0.2 con `NewBoard-Setup-1.0.2.exe` (111.151.752 bytes, estado `uploaded`). El primer intento (`gh release create` con el asset) falló por reinicio de conexión y no creó nada; se creó la Release sin asset y el binario se subió después con `gh release upload` al primer intento.
  - **CI**: añadido `.github/workflows/ci.yml` que ejecuta `node tests/unit.js` en ubuntu-latest con Node 22 en cada push/PR (resuelve el pendiente de "valorar pruebas unitarias en Actions"). Las E2E no van a CI porque abren una ventana gráfica.

## Decisiones y trampas

- **Tabletas (XP-PEN)**: el canvas necesita `touch-action: none`. Sin eso, el navegador captura el trazo del lápiz y este queda "pegado".
- **Estado del puntero**: `activePointerId` debe liberarse siempre. Un `up` puede perderse; por eso hay dos guardas (nuevo `pointerdown` del mismo id y `buttons === 0`).
- **Texto y notas**: el `mousedown` quita el foco al elemento activo. Por eso el foco del campo se difiere con `setTimeout` y el lienzo cancela `mousedown`.
- **Tamaño del lienzo**: no volver a usar `calc(100% - Npx)`. La barra cambia de altura al envolverse. El lienzo debe seguir a su contenedor con `ResizeObserver`.
- **Coordenadas de prueba**: la ventana de 1280x800 deja un lienzo de unos 634 px de alto. Las pruebas E2E usan solo coordenadas por debajo de 600 px.
- **Esperas de maquetación**: la ventana se redimensiona al mostrarse. La prueba espera 300 ms antes de medir el layout.
- **Atajos**: se desactivan mientras el cuadro de texto está visible; si no, escribir "e" o "r" cambia de herramienta.
- **Instalador de ~106 MiB**: supera el límite de 100 MiB de GitHub para archivos en git. No se versiona `dist/`. Para distribuirlo, usar GitHub Releases. Git LFS no se puede usar con GitHub Pages.
- **`npm run dist` con la app abierta**: los binarios de `dist\win-unpacked` quedan bloqueados. Cierra la app antes de generar el instalador.
- **electron-builder**: la primera ejecución descarga NSIS y 7-Zip, así que necesita conexión. Reescribe el `package.json` dentro del asar.
- **Cambio de appId y productName**: NewBoard es una aplicación distinta de JZG WhiteBoard. Ambas pueden coexistir en el mismo equipo.
- **Herramienta `browser` de OpenCode**: no pudo abrir `file://` ni conectarse al navegador de escritorio. Las pruebas visuales se hacen con Electron (Chromium real), que también sirve para probar la web publicada con `E2E_URL`.
- **Servidor local en Windows**: usar `127.0.0.1`. `localhost` falló en la prueba por resolverse a IPv6.
- **Bloqueo de carpetas**: no se cierran procesos ajenos. Una carpeta puede quedar bloqueada si es el directorio de trabajo de algún proceso (aquí, el de OpenCode): se pueden renombrar sus hijos, pero no ella. Se copia y se verifica antes de eliminar el original.
- **Pages en organización *free***: exige repositorio público.
- **`configure-pages`**: falla si Pages no está habilitado. Se habilita por API antes del primer push.
- **Workflow con filtro de rutas**: solo se ejecuta si cambian `index.html`, `css/`, `js/` o el propio workflow. Un commit solo de documentación no redespliega.
- **Identidad de los commits**: se usa la identidad global de git (nombre y correo institucional), visible en el repositorio público.
- **PowerShell**: `$home` es una variable de solo lectura. `Invoke-WebRequest` devuelve `.Content` como texto en archivos de texto; para comparar bytes usar `-OutFile`.
- **Releases grandes**: `gh release create <tag> <archivo>` sube el asset durante la creaci�n; si la conexi�n se reinicia, la creaci�n entera falla sin dejar release. Con archivos de ~106 MiB: crear la Release sin asset y subirlo despu�s con `gh release upload v<versi�n> <archivo> --clobber`.
- **Instalador per-machine desde agente**: `Start-Process -Verb RunAs` muestra el aviso UAC en el escritorio; hay que aceptarlo. Sin elevaci�n, la instalaci�n falla con "se requiere elevaci�n".
- **Icono**: `build/icon.ico` se generó con Pillow con un script temporal que no está en el repositorio.

## Notas para una versión en Rust

**Implementada el 2026-12-01 en la rama `rust` con Tauri 2.13.** Ver historial de cambios para el detalle. Los datos siguientes son de la investigación previa (2026-11-30).

- **GitHub Pages**: solo sirve archivos estáticos. Rust solo puede publicarse allí compilado a WebAssembly (`wasm32-unknown-unknown`). El ejecutable o instalador nativo no corre en Pages; se distribuye con *Releases*. Límites: sitio de hasta 1 GB, despliegue de hasta 10 min, unos 100 GB/mes de ancho de banda (límite blando), sin uso comercial tipo SaaS y sin Git LFS.
- **Rutas posibles**:
  - **Tauri 2.13**: reutiliza `index.html`, `css/` y `js/` con `build.frontendDist`. Usa WebView2 de Windows, así que el instalador no lleva Chromium. NSIS con `installMode: perMachine` instala en Archivos de programa y pide administrador (por defecto es por usuario, en `%LOCALAPPDATA%`). El acceso directo de escritorio es una casilla en la última página del asistente (en instalaciones silenciosas se crea solo); para forzarlo, hook `NSIS_HOOK_POSTINSTALL`. El MSI (WiX) solo se compila en Windows.
  - **eframe/egui 0.37**: una sola app para nativo (`run_native`) y web (`WebRunner`). Trunk 0.22.2 con `trunk build --release`; `eframe_template` trae un `pages.yml`. La interfaz se dibuja dentro de un `<canvas>`, no en el DOM: las pruebas E2E por selectores (`.tool-btn`, `#textInput`, `#zoomLevel`) habría que reescribirlas.
  - **Rust a wasm con web-sys** (wasm-bindgen 0.2.130, web-sys 0.3.107) conservando HTML y CSS: permite reutilizar las pruebas E2E y la lógica de Pointer Events.
- **Entrada con tableta**: en web se necesitan las mismas guardas que en `js/tools.js` (`touch-action: none`, `pointercancel`, "up" perdido, `buttons === 0`, eventos coalescidos). eframe web registra `pointerdown`, `pointerup` y `touchstart`; no se verificó que exponga presión ni eventos coalescidos. En nativo, winit estable es 0.30.13; winit 0.31 (beta 4) añade soporte de lápiz en Windows y Web mediante los nuevos eventos Pointer. El comportamiento de la XP-PEN depende del modo del controlador (conocimiento general): probar con el equipo real.
- **Despliegue web** (conocimiento general): con Trunk en subruta hay que usar `--public-url /newboard/`. Pages no permite configurar cabeceras HTTP, así que no sirve para wasm con hilos que requieran aislamiento de origen cruzado.
- **Otros** (conocimiento general): texto con tildes y ñ (IME y foco), exportar PNG (en web `toBlob`; en nativo `rfd` e `image`), serialización con `serde` para guardar y deshacer, y toolchain MSVC en Windows.

## Pendientes

- Probar físicamente con la XP-PEN G430S → **Pruebas físicas realizadas por el usuario el 2026-12-02: trazos, borrador, atajos y herramientas correctos.** Queda verificar en el equipo los cursores nuevos (esponja del borrador, lápiz fino) y una exportación en alta resolución, ahora con la v1.0.4 instalada.
- Eliminar la carpeta vacía `D:\Info Usuarios\SENA\Desktop\JZG_WhiteBoard` → **Resuelto manualmente por el usuario (2026-12-02).**
- Firma de código (Windows SmartScreen) → **Omitida por decisión del usuario (no hay certificado). Regla añadida en AGENTS.md.**
- Ejecutar la instalación real del instalador Tauri → **Resuelto el 2026-12-02 (UAC aceptada, app instalada y verificada).**
- Valorar fusionar la rama `rust` en `main` cuando esté estable.

Hecho el 2026-11-30: instalación real (queda instalada en el equipo), versión 1.0.2, `LICENSE` MIT, Release `v1.0.2` con el instalador, CI de unitarias, icono del sitio y fondo configurable.
Hecho el 2026-12-01: implementación en Rust con Tauri 2.13 en la rama `rust`, sitio adicional en Pages (`/rust/`), instalador NSIS de 1,89 MiB publicado en la Release v1.0.2, E2E 57/57 contra el sitio Rust.
Hecho el 2026-12-02: cursor visible sobre fondo blanco, workflow Pages corregido para incluir siempre `/rust/`, instalación real del instalador Tauri verificada, regla de firma de código en AGENTS.md.
Hecho el 2026-12-02 (v1.0.3): cursores por herramienta (esponja en el borrador, lápiz fino, sin `style.cursor` en línea), exportación PNG a escala 3x independiente del zoom, fix del workflow de Pages también en `main`, Release v1.0.3 con ambos instaladores sin firma.
Hecho el 2026-12-02 (v1.0.4): instaladores auto-limpian versiones anteriores (hooks NSIS en ambas variantes), registro verificado con 1 sola entrada y carpeta sin restos, Release v1.0.4 con ambos instaladores sin firma.
