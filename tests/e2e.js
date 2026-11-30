/**
 * Pruebas de extremo a extremo dentro de Electron (Chromium real), con ratón y
 * teclado reales. Los eventos de lápiz y tableta se simulan con PointerEvent.
 * Uso: npm test
 * Web publicada: $env:E2E_URL = "https://jzgapps.github.io/newboard/"; npx electron tests/e2e.js
 */
const { app, BrowserWindow } = require("electron");
const path = require("path");

const TARGET = process.env.E2E_URL || path.join(__dirname, "..", "index.html");
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let failures = 0;
function check(name, ok, detail = "") {
  if (!ok) failures++;
  console.log(`${ok ? "OK   " : "FALLO"} ${name}${detail ? ` (${detail})` : ""}`);
}

function installHelpers() {
  const canvas = document.getElementById("board");
  const ctx = canvas.getContext("2d");
  const input = document.getElementById("textInput");
  window.__errors = [];
  window.addEventListener("error", (e) => window.__errors.push(e.message));
  window.__nb = {
    count(x, y, w, h, kind) {
      const data = ctx.getImageData(x, y, w, h).data;
      let n = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128) continue;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const hit = kind === "dark" ? r + g + b < 300 : r > 240 && g > 230 && b > 140 && b < 200;
        if (hit) n++;
      }
      return n;
    },
    countAll(kind) {
      return this.count(0, 0, canvas.width, canvas.height, kind);
    },
    state() {
      return {
        tool: document.querySelector(".tool-btn.active").dataset.tool,
        editing: !input.hidden,
        focused: document.activeElement === input,
        value: input.value,
        zoom: document.getElementById("zoomLevel").textContent,
        brand: document.querySelector(".brand").textContent,
        title: document.title,
        toolCount: document.querySelectorAll(".tool-btn").length,
      };
    },
    origin() {
      const r = canvas.getBoundingClientRect();
      return { x: r.left, y: r.top };
    },
    center(selector) {
      const r = document.querySelector(selector).getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    },
    fit() {
      const r = canvas.getBoundingClientRect();
      const box = canvas.parentElement;
      return {
        bottom: Math.round(r.bottom),
        viewport: innerHeight,
        sizeOk: canvas.width === box.clientWidth && canvas.height === box.clientHeight,
      };
    },
  };
}

function installPen() {
  const captured = new Set();
  Element.prototype.setPointerCapture = function (id) { captured.add(id); };
  Element.prototype.releasePointerCapture = function (id) { captured.delete(id); };
  Element.prototype.hasPointerCapture = function (id) { return captured.has(id); };
  window.__pen = (evt, id, x, y, buttons) => {
    const canvas = document.getElementById("board");
    const r = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent(evt, {
      pointerId: id,
      pointerType: "pen",
      isPrimary: true,
      clientX: r.left + x,
      clientY: r.top + y,
      button: evt === "pointerdown" || evt === "pointerup" ? 0 : -1,
      buttons,
      bubbles: true,
    }));
  };
}

async function runTests(win, downloads) {
  const js = (code) => win.webContents.executeJavaScript(code);
  const send = (input) => win.webContents.sendInputEvent(input);
  const o = await js("window.__nb.origin()");
  const at = (x, y) => ({ x: Math.round(o.x + x), y: Math.round(o.y + y) });
  const clickAt = async (p) => {
    const x = Math.round(p.x), y = Math.round(p.y);
    send({ type: "mouseDown", x, y, button: "left", clickCount: 1 });
    send({ type: "mouseUp", x, y, button: "left", clickCount: 1 });
    await sleep(150);
  };
  const clickCanvas = (x, y) => clickAt(at(x, y));
  const clickEl = async (selector) => clickAt(await js(`window.__nb.center(${JSON.stringify(selector)})`));
  const drag = async (points) => {
    const [first, ...rest] = points.map(([x, y]) => at(x, y));
    send({ type: "mouseDown", x: first.x, y: first.y, button: "left", clickCount: 1 });
    for (const p of rest) {
      send({ type: "mouseMove", x: p.x, y: p.y, modifiers: ["leftButtonDown"] });
      await sleep(10);
    }
    const last = rest.length ? rest[rest.length - 1] : first;
    send({ type: "mouseUp", x: last.x, y: last.y, button: "left", clickCount: 1 });
    await sleep(80);
  };
  const key = async (keyCode, modifiers = []) => {
    send({ type: "keyDown", keyCode, modifiers });
    send({ type: "keyUp", keyCode, modifiers });
    await sleep(60);
  };
  const typeText = async (text) => {
    for (const ch of text) {
      send({ type: "keyDown", keyCode: ch });
      send({ type: "char", keyCode: ch });
      send({ type: "keyUp", keyCode: ch });
      await sleep(15);
    }
    await sleep(40);
  };
  const count = (x, y, w, h, kind) => js(`window.__nb.count(${x}, ${y}, ${w}, ${h}, "${kind}")`);
  const countAll = (kind) => js(`window.__nb.countAll("${kind}")`);
  const state = () => js("window.__nb.state()");
  const pen = (evt, id, x, y, buttons) => js(`window.__pen(${JSON.stringify(evt)}, ${id}, ${x}, ${y}, ${buttons})`);

  // Arranque y maquetación
  let st = await state();
  check("Título de la página es NewBoard", st.title === "NewBoard", st.title);
  check("Marca visible en la barra es NewBoard", st.brand === "NewBoard", st.brand);
  check("La barra tiene 8 herramientas", st.toolCount === 8, String(st.toolCount));
  check("Herramienta inicial: lápiz", st.tool === "pen", st.tool);
  await sleep(300);
  const fit = await js("window.__nb.fit()");
  check("El lienzo cabe completo en la ventana", fit.bottom <= fit.viewport, `borde inferior ${fit.bottom} px, ventana ${fit.viewport} px`);
  check("El tamaño interno del lienzo coincide con el área visible", fit.sizeOk);

  // Lápiz con ratón, deshacer y rehacer
  const penBase = await count(60, 150, 400, 60, "dark");
  await drag([[100, 180], [160, 180], [220, 180], [280, 180]]);
  const penAfter = await count(60, 150, 400, 60, "dark");
  check("Lápiz dibuja un trazo con el ratón", penAfter - penBase > 150, `+${penAfter - penBase} px`);
  await key("z", ["control"]);
  const penUndo = await count(60, 150, 400, 60, "dark");
  check("Ctrl+Z deshace el trazo", penUndo <= penBase + 5, `${penUndo} px`);
  await key("y", ["control"]);
  const penRedo = await count(60, 150, 400, 60, "dark");
  check("Ctrl+Y rehace el trazo", penRedo >= penAfter - 5, `${penRedo} px`);

  // Borrador
  await clickEl('[data-tool="eraser"]');
  await drag([[190, 180], [400, 180]]);
  const penErased = await count(60, 150, 400, 60, "dark");
  check("Borrador elimina parte del trazo", penErased < penAfter * 0.7, `${penAfter} -> ${penErased} px`);

  // Formas
  await clickEl('[data-tool="rect"]');
  await drag([[100, 300], [250, 400]]);
  const rectPx = await count(90, 290, 170, 120, "dark");
  check("Rectángulo se dibuja", rectPx > 200, `${rectPx} px`);
  await clickEl('[data-tool="ellipse"]');
  await drag([[300, 300], [450, 400]]);
  const ellipsePx = await count(290, 290, 170, 120, "dark");
  check("Elipse se dibuja", ellipsePx > 150, `${ellipsePx} px`);
  await clickEl('[data-tool="line"]');
  await drag([[500, 300], [700, 340]]);
  const linePx = await count(490, 290, 220, 60, "dark");
  check("Línea se dibuja", linePx > 100, `${linePx} px`);

  // Texto
  await clickEl('[data-tool="text"]');
  await clickCanvas(150, 460);
  st = await state();
  check("Texto: el cuadro aparece y recibe el foco al hacer clic", st.editing && st.focused);
  await typeText("hola");
  st = await state();
  check("Escribir en el cuadro no cambia de herramienta", st.tool === "text", st.tool);
  await win.webContents.insertText(" mundo");
  st = await state();
  check("El texto escrito llega al campo", st.value === "hola mundo", `"${st.value}"`);
  await key("Enter");
  st = await state();
  check("Enter confirma el texto", !st.editing);
  const textPx = await count(150, 460, 250, 40, "dark");
  check("El texto se dibuja en el lienzo", textPx > 60, `${textPx} px`);

  await clickCanvas(450, 460);
  await typeText("uno");
  await key("Enter", ["shift"]);
  st = await state();
  check("Shift+Enter no confirma el texto (salto de línea)", st.editing === true);
  await key("Enter");
  const shiftPx = await count(450, 460, 150, 40, "dark");
  check("Enter confirma después del salto de línea", !(await state()).editing && shiftPx > 30, `${shiftPx} px`);

  await clickCanvas(150, 520);
  await typeText("xyz");
  await key("Escape");
  st = await state();
  const escPx = await count(150, 520, 120, 40, "dark");
  check("Esc cancela el texto sin dibujarlo", !st.editing && escPx === 0, `${escPx} px`);

  await clickCanvas(150, 570);
  await typeText("dos");
  await clickCanvas(450, 570);
  st = await state();
  const firstPx = await count(150, 570, 120, 30, "dark");
  check("Nuevo clic con un texto abierto confirma el anterior", firstPx > 30, `${firstPx} px`);
  check("Nuevo clic abre otro cuadro de texto enfocado", st.editing && st.focused);
  await typeText("tres");
  await key("Enter");
  const secondPx = await count(450, 570, 120, 30, "dark");
  check("El segundo texto también se dibuja", secondPx > 30, `${secondPx} px`);

  // Notas adhesivas
  await clickEl('[data-tool="note"]');
  await clickCanvas(600, 420);
  st = await state();
  check("Nota: el cuadro aparece y recibe el foco", st.editing && st.focused);
  await typeText("nota uno");
  st = await state();
  check("Escribir la nota no cambia de herramienta", st.tool === "note", st.tool);
  await key("Enter");
  st = await state();
  check("Enter en una nota añade salto de línea (no confirma)", st.editing === true);
  await key("Enter", ["control"]);
  st = await state();
  check("Ctrl+Enter confirma la nota", !st.editing);
  const notePx = await count(600, 420, 200, 200, "yellow");
  check("La nota adhesiva se dibuja en amarillo", notePx > 25000, `${notePx} px`);

  await clickEl('[data-tool="note"]');
  await clickCanvas(850, 420);
  await typeText("otra");
  await clickEl("#exportBtn");
  await sleep(400);
  st = await state();
  check("Clic fuera del cuadro confirma la nota", !st.editing);
  const blurNotePx = await count(850, 420, 200, 200, "yellow");
  check("Nota confirmada al perder el foco se dibuja", blurNotePx > 25000, `${blurNotePx} px`);
  check("Exportar PNG descarga newboard-<fecha>.png",
    downloads.some((n) => /^newboard-\d+\.png$/.test(n)), downloads.join(", ") || "sin descargas");

  // Zoom y atajos
  await clickEl("#zoomInBtn");
  st = await state();
  check("Botón de zoom + muestra 120%", st.zoom === "120%", st.zoom);
  await clickEl("#zoomResetBtn");
  st = await state();
  check("Restablecer vista muestra 100%", st.zoom === "100%", st.zoom);
  await key("r");
  check("Atajo R activa el rectángulo", (await state()).tool === "rect");
  await key("p");
  check("Atajo P activa el lápiz", (await state()).tool === "pen");

  // Limpiar
  await js("(() => { window.confirm = () => true; })()");
  await clickEl("#clearBtn");
  const leftover = (await countAll("dark")) + (await countAll("yellow"));
  check("Limpiar borra todo el lienzo", leftover === 0, `${leftover} px restantes`);

  // Lápiz de tableta simulado (PointerEvent con pointerType "pen")
  await js(`(${installPen.toString()})()`);
  await js(`document.querySelector('[data-tool="pen"]').click()`);
  await pen("pointerdown", 7, 850, 200, 1);
  for (let x = 860; x <= 910; x += 10) await pen("pointermove", 7, x, 200, 1);
  const penStroke = await count(840, 190, 100, 20, "dark");
  check("Lápiz de tableta: trazo normal", penStroke > 60, `${penStroke} px`);

  for (let x = 850; x <= 1050; x += 20) await pen("pointermove", 7, x, 260, 0);
  const hoverPx = await count(840, 245, 230, 30, "dark");
  check("Lápiz flotando sin presionar no dibuja (up perdido)", hoverPx === 0, `${hoverPx} px`);

  await pen("pointerdown", 7, 850, 320, 1);
  for (let x = 860; x <= 910; x += 10) await pen("pointermove", 7, x, 320, 1);
  await pen("pointerup", 7, 910, 320, 0);
  const restartPx = await count(840, 310, 100, 20, "dark");
  check("Tras un up perdido, el lápiz vuelve a dibujar", restartPx > 60, `${restartPx} px`);
  const strayPx = await count(940, 280, 40, 14, "dark");
  check("El trazo nuevo no se une con el trazo anterior", strayPx === 0, `${strayPx} px de línea sobrante`);

  await pen("pointerdown", 8, 1100, 200, 1);
  for (let x = 1110; x <= 1160; x += 10) await pen("pointermove", 8, x, 200, 1);
  await pen("pointercancel", 8, 1160, 200, 0);
  await pen("pointerdown", 8, 1100, 280, 1);
  for (let x = 1110; x <= 1160; x += 10) await pen("pointermove", 8, x, 280, 1);
  await pen("pointerup", 8, 1160, 280, 0);
  const cancelPx = await count(1090, 270, 100, 20, "dark");
  check("Cancelación del puntero no deja el trazo colgado", cancelPx > 60, `${cancelPx} px`);

  const errors = await js("window.__errors.slice()");
  check("Sin errores de JavaScript en la página", errors.length === 0, errors.join(" | "));
}

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    show: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  const downloads = [];
  win.webContents.session.on("will-download", (_event, item) => {
    downloads.push(item.getFilename());
    item.cancel();
  });
  if (/^https?:/.test(TARGET)) await win.loadURL(TARGET);
  else await win.loadFile(TARGET);
  win.show();
  win.focus();
  win.webContents.focus();
  await win.webContents.executeJavaScript(`(${installHelpers.toString()})()`);
  await runTests(win, downloads);
  console.log(failures === 0 ? "\nPruebas E2E: TODAS PASARON" : `\nPruebas E2E: ${failures} FALLARON`);
  app.exit(failures === 0 ? 0 : 1);
}).catch((err) => {
  console.error("Error en las pruebas E2E:", err);
  app.exit(1);
});
