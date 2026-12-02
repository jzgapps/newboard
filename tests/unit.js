/**
 * Pruebas unitarias en Node, sin navegador: transformaciones, historial,
 * herramientas y entrada de puntero (lápiz, tableta y ratón).
 * Uso: node tests/unit.js
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const jsDir = path.join(__dirname, "..", "js");
const load = (file) => vm.runInThisContext(fs.readFileSync(path.join(jsDir, file), "utf8"));

const ctxStub = new Proxy({}, {
  get: (_t, prop) => (prop === "measureText" ? () => ({ width: 50 }) : () => {}),
  set: () => true,
});
const canvasStub = () => ({
  width: 800,
  height: 600,
  style: {},
  dataset: {},
  getContext: () => ctxStub,
  getBoundingClientRect: () => ({ left: 0, top: 0 }),
  parentElement: { clientWidth: 800, clientHeight: 600 },
  toDataURL: () => "data:image/png;base64,",
});

// Lienzos creados por exportPNG, para poder comprobar su tamaño
const createdCanvases = [];
global.window = { addEventListener: () => {} };
global.document = {
  createElement: (tag) => {
    if (tag === "canvas") {
      const c = canvasStub();
      createdCanvases.push(c);
      return c;
    }
    return { click: () => {}, style: {} };
  },
};

load("history.js");
load("canvas.js");
load("tools.js");

let failures = 0;
function assert(cond, msg) {
  if (cond) {
    console.log("OK   ", msg);
  } else {
    failures++;
    console.error("FALLO", msg);
  }
}

function setup() {
  const board = new BoardCanvas(canvasStub());
  const history = new History();
  const committed = [];
  const tools = new ToolManager(board, history, {
    commitElement: (el) => committed.push(el),
    requestTextInput: () => {},
  });
  return { board, history, committed, tools };
}

const ev = (id, x, y, extra = {}) => ({ pointerId: id, clientX: x, clientY: y, button: 0, ...extra });

// --- Transformaciones y zoom ---
{
  const { board } = setup();
  board.offsetX = 100; board.offsetY = 50; board.scale = 2;
  const w = board.toWorld(300, 250);
  assert(w.x === 100 && w.y === 100, "toWorld: (300,250) -> (100,100)");
  const s = board.toScreen(w.x, w.y);
  assert(s.x === 300 && s.y === 250, "toScreen es la inversa de toWorld");

  board.offsetX = 0; board.offsetY = 0; board.scale = 1;
  const antes = board.toWorld(400, 300);
  board.zoomAt(400, 300, 2);
  const despues = board.toWorld(400, 300);
  assert(Math.abs(antes.x - despues.x) < 1e-9 && Math.abs(antes.y - despues.y) < 1e-9,
    "zoomAt mantiene fijo el punto bajo el cursor");
  assert(board.scale === 2, "zoomAt duplica la escala");

  board.scale = 0.1; board.zoomAt(0, 0, 0.01);
  assert(board.scale >= 0.1, "zoom no baja del mínimo (0.1)");
  board.scale = 5; board.zoomAt(0, 0, 100);
  assert(board.scale <= 5, "zoom no supera el máximo (5)");

  board.elements = [
    { type: "stroke", tool: "pen", color: "#000", size: 3, points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] },
    { type: "stroke", tool: "eraser", color: "#000", size: 3, points: [{ x: 0, y: 0 }, { x: 5, y: 5 }] },
    { type: "line", color: "#f00", size: 2, x1: 0, y1: 0, x2: 50, y2: 50 },
    { type: "rect", color: "#0f0", size: 2, x1: 0, y1: 0, x2: 30, y2: 20 },
    { type: "ellipse", color: "#00f", size: 2, x1: 0, y1: 0, x2: 40, y2: 20 },
    { type: "text", color: "#000", size: 3, x: 5, y: 5, text: "hola\nmundo" },
    { type: "note", color: "#000", size: 3, x: 10, y: 10, text: "nota de prueba con varias palabras" },
  ];
  board.redraw();
  assert(true, "redraw con todos los tipos de elemento no lanza errores");
}

// --- Historial ---
{
  const h = new History();
  const estado1 = [{ type: "line" }];
  h.push(estado1);
  const estado2 = [...estado1, { type: "rect" }];
  const deshecho = h.undo(estado2);
  assert(deshecho.length === 1 && deshecho[0].type === "line", "undo recupera el estado anterior");
  assert(h.canRedo, "canRedo es verdadero tras undo");
  const rehecho = h.redo(deshecho);
  assert(rehecho.length === 2, "redo recupera el estado posterior");
  assert(!h.canRedo && h.canUndo, "tras redo no queda nada por rehacer y sí se puede deshacer");
  h.push(estado1); h.push(estado2); h.undo(estado2); h.push(estado2);
  assert(!h.canRedo, "un push nuevo limpia la pila de rehacer");
}

// --- Lápiz, tableta y ratón ---
{
  const { committed, tools } = setup();
  tools.setTool("pen");
  tools.onPointerDown(ev(1, 10, 10));
  tools.onPointerMove(ev(1, 20, 20));
  tools.onPointerMove(ev(1, 30, 30));
  tools.onPointerUp(ev(1, 30, 30));
  assert(committed.length === 1 && committed[0].points.length === 3, "trazo normal: 3 puntos confirmados");
}
{
  const { committed, tools } = setup();
  tools.setTool("pen");
  tools.onPointerDown(ev(7, 100, 100));
  const coalesced = [
    { clientX: 110, clientY: 105 }, { clientX: 120, clientY: 110 },
    { clientX: 130, clientY: 118 }, { clientX: 140, clientY: 128 },
  ];
  tools.onPointerMove({ pointerId: 7, clientX: 140, clientY: 128, button: 0, buttons: 1, getCoalescedEvents: () => coalesced });
  tools.onPointerUp(ev(7, 140, 128));
  const n = committed[0] ? committed[0].points.length : 0;
  assert(committed.length === 1 && n === 5, `eventos coalescidos: 5 puntos capturados (obtenidos ${n})`);
}
{
  const { committed, tools } = setup();
  tools.setTool("pen");
  tools.onPointerDown(ev(8, 50, 50));
  tools.onPointerMove(ev(8, 50, 50));
  tools.onPointerMove(ev(8, 50, 50));
  tools.onPointerMove(ev(8, 60, 60));
  tools.onPointerUp(ev(8, 60, 60));
  assert(committed.length === 1 && committed[0].points.length === 2, "puntos duplicados filtrados");
}
{
  const { committed, tools } = setup();
  tools.setTool("pen");
  tools.onPointerDown(ev(9, 200, 200));
  tools.onPointerMove(ev(9, 220, 210));
  tools.onPointerCancel(ev(9, 220, 210));
  assert(committed.length === 1 && committed[0].points.length === 2 && tools.activePointerId === null && !tools.drawing,
    "pointercancel confirma el trazo y limpia el estado");
}
{
  const { committed, tools } = setup();
  tools.setTool("pen");
  tools.onPointerDown(ev(10, 300, 300));
  tools.onPointerDown(ev(11, 500, 500));
  tools.onPointerMove(ev(11, 550, 550));
  tools.onPointerMove(ev(10, 320, 320));
  tools.onPointerUp(ev(10, 320, 320));
  assert(committed.length === 1 && committed[0].points.length === 2, "segundo contacto ignorado: solo dibuja el primero");
}
{
  const { committed, tools } = setup();
  tools.setTool("pen");
  tools.onPointerDown(ev(20, 100, 100, { buttons: 1 }));
  tools.onPointerMove(ev(20, 120, 100, { buttons: 1 }));
  tools.onPointerDown(ev(20, 200, 200, { buttons: 1 }));
  tools.onPointerMove(ev(20, 220, 200, { buttons: 1 }));
  tools.onPointerUp(ev(20, 220, 200));
  assert(committed.length === 2 && committed[0].points.length === 2 && committed[1].points.length === 2,
    "up perdido: un nuevo pointerdown del mismo puntero inicia otro trazo");
}
{
  const { committed, tools } = setup();
  tools.setTool("pen");
  tools.onPointerDown(ev(21, 100, 100, { buttons: 1 }));
  tools.onPointerMove(ev(21, 120, 100, { buttons: 1 }));
  tools.onPointerMove(ev(21, 300, 300, { buttons: 0 }));
  tools.onPointerMove(ev(21, 320, 320, { buttons: 0 }));
  assert(committed.length === 1 && committed[0].points.length === 2 && !tools.drawing,
    "lápiz flotando (buttons=0) termina el trazo sin añadir puntos");
}
{
  const { committed, tools } = setup();
  tools.setTool("pen");
  tools.onPointerDown(ev(40, 10, 10));
  tools.onPointerUp(ev(41, 10, 10));
  assert(tools.drawing && committed.length === 0, "up de otro puntero no finaliza el trazo activo");
  tools.onPointerUp(ev(40, 20, 20));
  assert(committed.length === 1, "up del puntero activo sí finaliza el trazo");
}
{
  const { board, tools } = setup();
  tools.setTool("select");
  tools.onPointerDown(ev(30, 100, 100));
  tools.onPointerMove(ev(30, 130, 120, { buttons: 1 }));
  tools.onPointerUp(ev(30, 130, 120));
  assert(board.offsetX === 30 && board.offsetY === 20, "herramienta Mover lienzo desplaza el viewport");
}
{
  const calls = [];
  const board = new BoardCanvas(canvasStub());
  const tools = new ToolManager(board, new History(), {
    commitElement: () => {},
    requestTextInput: (pos, kind) => calls.push(kind),
  });
  tools.setTool("text");
  tools.onPointerDown(ev(50, 10, 10));
  assert(calls.length === 1 && calls[0] === "text" && tools.activePointerId === null,
    "herramienta Texto pide un cuadro de texto sin iniciar un trazo");
}

// --- Texto y notas ---
{
  const { committed, tools } = setup();
  tools.addTextElement({ x: 5, y: 5 }, "text", "Hola pizarra");
  tools.addTextElement({ x: 50, y: 50 }, "note", "Nota adhesiva");
  tools.addTextElement({ x: 0, y: 0 }, "text", "   ");
  assert(committed.length === 2 && committed[0].type === "text" && committed[1].type === "note",
    "texto y nota se crean; el texto vacío se descarta");
}

// --- Fondo y cuadrícula ---
{
  const { board } = setup();
  board.setBackground("transparent");
  assert(board.background === "transparent", "setBackground('transparent') deja el fondo transparente");
  board.setBackground("white");
  assert(board.background === "white", "setBackground distinto de transparent deja fondo blanco");
  board.setGrid(false);
  assert(board.showGrid === false, "setGrid(false) oculta la cuadrícula");
  board.setGrid(1);
  assert(board.showGrid === true, "setGrid convierte el valor a booleano");
  board.redraw();
  assert(true, "redraw con fondo transparente y cuadrícula oculta no lanza errores");
}

// --- Recursos del sitio (favicon y logo) ---
{
  const root = path.join(__dirname, "..");
  const svg = path.join(root, "assets", "favicon.svg");
  const ico = path.join(root, "assets", "favicon.ico");
  assert(fs.existsSync(svg), "existe assets/favicon.svg");
  assert(fs.existsSync(ico), "existe assets/favicon.ico");
  const svgText = fs.existsSync(svg) ? fs.readFileSync(svg, "utf8") : "";
  assert(svgText.includes("<svg"), "favicon.svg es un SVG válido");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert(/<link[^>]+rel="icon"[^>]+href="assets\/favicon\.ico"/.test(html) &&
         /<link[^>]+rel="icon"[^>]+href="assets\/favicon\.svg"/.test(html),
    "index.html declara ambos favicons");
  assert(/<img[^>]+class="logo"[^>]+src="assets\/favicon\.svg"/.test(html),
    "index.html muestra el logo en la barra");
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  assert(pkg.build.files.includes("assets/**"), "package.json incluye assets/** en el empaquetado");
  assert(/cp -r index\.html css js assets _site\//.test(fs.readFileSync(path.join(root, ".github", "workflows", "pages.yml"), "utf8")),
    "el workflow de Pages publica la carpeta assets");
}

// --- Cursores por herramienta ---
{
  const { tools, board } = setup();
  tools.setTool("eraser");
  assert(board.canvas.dataset.tool === "eraser", "setTool('eraser') marca data-tool en el lienzo");
  tools.setTool("pen");
  assert(board.canvas.dataset.tool === "pen", "setTool('pen') restablece data-tool (cursor tras P)");

  const root = path.join(__dirname, "..");
  const css = fs.readFileSync(path.join(root, "css", "styles.css"), "utf8");
  const appJs = fs.readFileSync(path.join(root, "js", "app.js"), "utf8");
  const toolsJs = fs.readFileSync(path.join(root, "js", "tools.js"), "utf8");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert(css.includes('#board[data-tool="eraser"]'), "styles.css define un cursor propio para el borrador");
  assert(css.includes('data-panning="true"'), "styles.css define el cursor de desplazamiento (grabbing)");
  assert(/stroke-width='1\.5'/.test(css) && !/stroke-width='2\.5'/.test(css),
    "el cursor del lápiz usa trazos finos (1.5, sin 2.5)");
  assert(!/style\.cursor/.test(appJs) && !/style\.cursor/.test(toolsJs),
    "ningún script sobrescribe el cursor con estilos en línea");
  assert(/id="board"[^>]*data-tool="pen"/.test(html), "index.html arranca con data-tool=\"pen\"");
}

// --- Exportación en alta resolución ---
{
  const { board } = setup();
  board.elements = [
    { type: "stroke", tool: "pen", color: "#000", size: 3, points: [{ x: 0, y: 0 }, { x: 100, y: 50 }] },
    { type: "rect", color: "#000", size: 3, x1: 900, y1: 400, x2: 1000, y2: 500 },
  ];
  const b = board.contentBounds(0);
  assert(b.minX === -1.5 && b.maxX === 1001.5 && b.minY === -1.5 && b.maxY === 501.5,
    `contentBounds cubre los trazos repartidos por el lienzo (${b.minX}..${b.maxX}, ${b.minY}..${b.maxY})`);
  const b40 = board.contentBounds(); // con el margen que usa exportPNG
  assert(b40.minX === b.minX - 40 && b40.maxX === b.maxX + 40, "contentBounds añade el margen por defecto (40)");

  board.exportPNG();
  const first = createdCanvases[createdCanvases.length - 1];
  const esperado = Math.round((b40.maxX - b40.minX) * 3);
  assert(first && first.width === esperado && first.height === Math.round((b40.maxY - b40.minY) * 3),
    `exportPNG renderiza a escala 3x fija (${first && first.width}x${first && first.height})`);

  // El zoom de la vista no debe influir en la imagen exportada
  board.scale = 0.1;
  board.offsetX = -500;
  board.offsetY = -500;
  board.exportPNG();
  const second = createdCanvases[createdCanvases.length - 1];
  assert(second.width === first.width && second.height === first.height,
    "el tamaño exportado no depende del zoom de la vista");

  const vacio = new BoardCanvas(canvasStub());
  vacio.exportPNG();
  const third = createdCanvases[createdCanvases.length - 1];
  assert(third.width === 2640 && third.height === 2040,
    `lienzo vacío exporta la vista a 3x (${third.width}x${third.height})`);
}

console.log(failures === 0 ? "\nPruebas unitarias: TODAS PASARON" : `\nPruebas unitarias: ${failures} FALLARON`);
process.exit(failures === 0 ? 0 : 1);

