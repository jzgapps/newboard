# NewBoard

Pizarra digital original, construida con HTML5 Canvas y JavaScript vanilla. Funciona en el navegador y como aplicación de escritorio para Windows (Electron y Rust/Tauri).

- **Web:** https://jzgapps.github.io/newboard/ (GitHub Pages)
- **Web (Rust/Tauri):** https://jzgapps.github.io/newboard/rust/ (rama `rust`)
- **Repositorio:** https://github.com/jzgapps/newboard
- **Descarga de Windows:** https://github.com/jzgapps/newboard/releases (Release `v1.0.3`)

## Ejecutar

- **Web en local:** `npx serve . -l 8931` y abre `http://127.0.0.1:8931`.
- **Escritorio en desarrollo (Electron):** `npm install` y luego `npm start`.
- **Escritorio en desarrollo (Rust/Tauri, rama `rust`):** `cd src-tauri && cargo run`. Requiere Rust y WebView2 (incluido en Windows 10/11).

## Pruebas

```powershell
npm test
```

Ejecuta las pruebas unitarias (Node) y las pruebas de extremo a extremo en Electron con ratón y teclado reales. Los eventos de lápiz y tableta se simulan con `PointerEvent`.

Para probar la web publicada:

```powershell
$env:E2E_URL = "https://jzgapps.github.io/newboard/"; npx electron tests/e2e.js
```

## Generar el instalador de Windows

### Electron (rama `main`)

```powershell
npm run dist
```

Genera `dist\NewBoard-Setup-<versión>.exe`, un instalador NSIS que:

- Instala en `C:\Program Files\NewBoard` para todos los usuarios. Pide permisos de administrador.
- Permite cambiar la carpeta de instalación.
- Crea acceso directo en el Escritorio y en el menú Inicio.
- Aparece en "Agregar o quitar programas" con su desinstalador.

El instalador pesa unos 106 MiB. No se sube al repositorio porque GitHub bloquea archivos de más de 100 MiB. Para distribuirlo, adjúntalo a una *Release*: ya está publicado en https://github.com/jzgapps/newboard/releases/tag/v1.0.3

### Rust/Tauri (rama `rust`)

```powershell
cd src-tauri
cargo tauri build
```

Requiere `cargo-tauri` instalado (`cargo install tauri-cli`). Genera un instalador NSIS per-machine en `src-tauri\target\release\bundle\nsis\`. Usa WebView2 en lugar de Chromium, así que el instalador es considerablemente más pequeño que el de Electron.

## Publicación web (GitHub Pages)

El sitio se publica con `.github/workflows/pages.yml` cuando se hace push a `main` y cambian `index.html`, `css/`, `js/`, `assets/` o el propio workflow. Solo se publican esos archivos: las pruebas, la documentación y el código de Electron no se incluyen. En Pages la fuente configurada es *GitHub Actions*.

## Uso

| Herramienta | Atajo | Descripción |
|---|---|---|
| Lápiz | `P` | Dibujo a mano alzada |
| Borrador | `E` | Borra trazos |
| Línea | `L` | Línea recta entre dos puntos |
| Rectángulo | `R` | Arrastra para definirlo |
| Elipse | `O` | Arrastra para definirla |
| Texto | `T` | Clic y escribe. `Enter` confirma, `Shift+Enter` añade un salto de línea, clic fuera confirma y `Esc` cancela |
| Nota adhesiva | `N` | Clic y escribe. `Ctrl+Enter` confirma, `Enter` añade un salto de línea, clic fuera confirma y `Esc` cancela |
| Mover lienzo | `V` | Arrastra para desplazar la vista |

Otras acciones:

- **Zoom:** rueda del ratón, botones ➕ y ➖, teclas `+` y `-`. La tecla `0` restablece la vista.
- **Deshacer y rehacer:** `Ctrl+Z` y `Ctrl+Y` (o `Ctrl+Shift+Z`).
- **Color y grosor:** selectores de la barra superior.
- **Fondo:** desplegable *Fondo* con `Blanco` o `Transparente` (el damero solo indica transparencia y no se exporta) y casilla *Cuadrícula* para mostrar u ocultar la cuadrícula. La tecla `G` alterna la cuadrícula. La preferencia se guarda en el navegador.
- **Exportar:** descarga el lienzo como PNG. Si el fondo es transparente, el PNG exporta con transparencia.
- **Limpiar:** vacía el lienzo. Se puede deshacer.

## Tabletas

El lienzo usa Pointer Events con `touch-action: none`, procesa los eventos coalescidos de la tableta y termina el trazo si el lápiz deja de presionar sin enviar el evento de fin. Ver `AGENTS.md` antes de modificar esta lógica.

## Estructura

```
index.html        Estructura y barra de herramientas
css/styles.css    Estilos
js/canvas.js      Motor del lienzo: viewport (pan/zoom), fondo, cuadrícula y renderizado
js/tools.js       Herramientas de dibujo, texto, notas y entrada de puntero
js/history.js     Historial de deshacer y rehacer
js/app.js         Orquestador: UI, campo de texto, atajos, fondo y exportación
electron/main.js  Proceso principal de Electron (ventana de escritorio)
assets/           Icono del sitio y de la aplicación (favicon.ico, favicon.svg)
build/icon.ico    Icono de la aplicación
tests/unit.js     Pruebas unitarias (Node)
tests/e2e.js      Pruebas de extremo a extremo (Electron)
package.json      Scripts y configuración de npm y electron-builder (NSIS)
LICENSE           Licencia MIT
AGENTS.md         Reglas para agentes de IA
MEMORY.md         Memoria del proyecto e historial de cambios
```

## Arquitectura

Los elementos se guardan en **coordenadas de mundo**, independientes del zoom y del desplazamiento. `BoardCanvas` aplica la transformación a pantalla al dibujar. Cada herramienta genera un elemento (`stroke`, `line`, `rect`, `ellipse`, `text`, `note`) que se confirma en `board.elements` y queda registrado en el historial de snapshots.

## Licencia

MIT. Ver el archivo [`LICENSE`](LICENSE).
