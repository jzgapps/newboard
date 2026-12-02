# AGENTS.md: NewBoard

Reglas para agentes de IA que trabajen en este proyecto.

## Reglas obligatorias

1. Responde siempre en **español**.
2. Antes de actuar, lee **MEMORY.md** completo.
3. Después de cada cambio, añade una entrada fechada en **MEMORY.md**: qué cambió, por qué, cómo se verificó y qué queda pendiente.
4. No sobrescribas AGENTS.md ni MEMORY.md; actualízalos.
5. El nombre oficial es **NewBoard**. No uses "JZG WhiteBoard" ni "JZG_WhiteBoard" en código, documentación, instaladores o rutas nuevas. La única excepción es la mención histórica de MEMORY.md.

## Proyecto

- JavaScript vanilla con HTML5 Canvas. Sin frameworks ni bundler. La versión web debe funcionar abriendo `index.html` desde un servidor estático.
- Escritorio (Electron): Electron 44 (`electron/main.js`), empaquetado con electron-builder 26 en instalador NSIS per-machine. Rama `main`.
- Escritorio (Rust/Tauri): Tauri 2.13 (`src-tauri/`), empaquetado con `cargo tauri build` en instalador NSIS per-machine. Rama `rust`. Mismo frontend en `dist-web/`.

## Comandos

| Acción | Comando (PowerShell) |
|---|---|
| Instalar dependencias | `npm install` |
| Ejecutar la app de escritorio | `npm start` |
| Pruebas unitarias y E2E en Electron | `npm test` |
| Generar instalador Windows | `npm run dist` (salida en `dist\`) |
| Servidor web local | `npx serve . -l 8931` y abrir `http://127.0.0.1:8931` |
| E2E contra la web publicada | `$env:E2E_URL = "https://jzgapps.github.io/newboard/"; npx electron tests/e2e.js` |

## Reglas técnicas

- **Entrada**: usa Pointer Events. Mantén `touch-action: none` en `#board` y los listeners de `pointercancel` y `lostpointercapture`. No cambies este comportamiento sin probarlo con tableta.
- **Estado del puntero**: un nuevo `pointerdown` del mismo puntero termina el trazo anterior. Un `pointermove` con `buttons === 0` también lo termina. No elimines estas guardas.
- **Texto y notas**: `#textInput` se posiciona en coordenadas del lienzo, no del viewport. El foco se difiere con `setTimeout` y el lienzo cancela `mousedown`; no quites ninguno de los dos.
- **Atajos de teclado**: se desactivan mientras se escribe texto. Mantén esa guarda.
- **Coordenadas**: los elementos se guardan en coordenadas de mundo y `BoardCanvas` los transforma a pantalla.
- **Rutas**: usa rutas relativas en `index.html` y en los scripts, porque GitHub Pages sirve el sitio en `/newboard/`.
- **Comentarios**: solo donde aporten información que no se deduce del código.

## Versionado y distribución

- Incrementa `version` en `package.json` antes de generar un instalador nuevo.
- No versiones `dist/` ni `node_modules/`. El instalador pesa unos 106 MiB y GitHub bloquea archivos de más de 100 MiB en git. Publica los instaladores como assets de *Releases*.
- `.github/workflows/pages.yml` publica en GitHub Pages solo `index.html`, `css/`, `js/` y `assets/`. Se ejecuta únicamente cuando cambian esos archivos o el propio workflow; los cambios en documentación, pruebas o `electron/` no redespliegan.
- `.github/workflows/ci.yml` ejecuta las pruebas unitarias (`node tests/unit.js`) en cada push y pull request. No requiere `npm install`. Las E2E no se ejecutan en CI.
- Pages usa la fuente *GitHub Actions* (`build_type: workflow`). Si hubiera que recrearlo: `gh api -X POST repos/jzgapps/newboard/pages -f build_type=workflow`, antes del primer push, porque `configure-pages` falla si Pages no está habilitado.

## Firma de código (pendiente de certificado)

**Hasta disponer de un certificado de firma, NO firmar los ejecutables de Windows.** Los instaladores y ejecutables se publican sin firma (`NotSigned`). Esto afecta a:

- Instalador Electron (`NewBoard-Setup-<versión>.exe`)
- Instalador Tauri (`NewBoard_<versión>_x64-setup.exe`)
- Ejecutables empaquetados (`NewBoard.exe`, `newboard.exe`)

Windows SmartScreen mostrará aviso al ejecutar archivos sin firmar. Esto es esperado hasta que se compre/adquiera un certificado de firma de código. Cuando haya certificado, actualizar esta regla y habilitar la firma en la configuración de empaquetado.

## Git y GitHub

- Repositorio: `jzgapps/newboard` (público), rama `main`. Es público porque la organización tiene el plan *free*, que solo permite Pages en repositorios públicos.
- Los commits usan la identidad global de git del equipo (nombre y correo institucional), que queda visible en el repositorio público.
- Mensajes de commit en español con prefijo: `feat:`, `fix:`, `docs:`, `test:`, `chore:`.
- No incluyas credenciales ni tokens en el repositorio.

## Antes de dar un cambio por terminado

1. `npm test` en verde.
2. MEMORY.md actualizado con una entrada fechada.
3. Si tocaste el instalador: `npm run dist` y verificación del ejecutable empaquetado.
