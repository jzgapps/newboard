/**
 * Orquestador: conecta UI, herramientas, lienzo e historial.
 */
(function () {
  const canvasEl = document.getElementById("board");
  const board = new BoardCanvas(canvasEl);
  const history = new History();
  const TEXT_TOOLS = ["text", "note"];

  const textInput = document.getElementById("textInput");
  let pendingText = null; // { pos, kind }

  const bgSelect = document.getElementById("bgSelect");
  const gridToggle = document.getElementById("gridToggle");
  const SETTINGS_KEY = "newboard.settings";

  const tools = new ToolManager(board, history, {
    commitElement(el) {
      board.elements.push(el);
      board.redraw();
      updateHistoryButtons();
    },
    requestTextInput(pos, kind) {
      commitText(false);
      // Posicionar respecto al lienzo, que es el origen del contenedor relativo
      const screen = board.toScreen(pos.x, pos.y);
      textInput.style.left = `${screen.x}px`;
      textInput.style.top = `${screen.y}px`;
      textInput.value = "";
      textInput.hidden = false;
      pendingText = { pos, kind };
      // Deferir el foco: el pointerdown aún está en curso
      setTimeout(() => textInput.focus(), 0);
    },
  });

  /** Confirma el texto pendiente. Con hide=false el cuadro sigue visible, para abrir otro. */
  function commitText(hide = true) {
    if (!pendingText) return;
    const { pos, kind } = pendingText;
    const value = textInput.value;
    pendingText = null;
    if (hide) textInput.hidden = true;
    tools.addTextElement(pos, kind, value);
  }

  textInput.addEventListener("blur", () => commitText());
  textInput.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      pendingText = null;
      textInput.hidden = true;
      return;
    }
    // Enter confirma en "texto"; en notas Ctrl+Enter confirma (Enter = salto de línea)
    if (e.key === "Enter" && pendingText) {
      const confirma =
        (pendingText.kind === "text" && !e.shiftKey) ||
        (pendingText.kind === "note" && (e.ctrlKey || e.metaKey));
      if (confirma) {
        e.preventDefault();
        commitText();
      }
    }
  });

  // --- Eventos de puntero ---
  // Un clic en el lienzo no debe quitar el foco al cuadro de texto
  canvasEl.addEventListener("mousedown", (e) => e.preventDefault());
  canvasEl.addEventListener("pointerdown", (e) => {
    if (pendingText && !TEXT_TOOLS.includes(tools.currentTool)) commitText();
    canvasEl.setPointerCapture(e.pointerId);
    tools.onPointerDown(e);
  });
  canvasEl.addEventListener("pointermove", (e) => tools.onPointerMove(e));
  canvasEl.addEventListener("pointerup", (e) => tools.onPointerUp(e));
  canvasEl.addEventListener("pointercancel", (e) => tools.onPointerCancel(e));
  canvasEl.addEventListener("lostpointercapture", (e) => tools.onPointerCancel(e));

  // Zoom con rueda
  canvasEl.addEventListener("wheel", (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
    board.zoomAt(e.offsetX, e.offsetY, factor);
    updateZoomLabel();
  }, { passive: false });

  // --- Barra de herramientas ---
  document.querySelectorAll(".tool-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tool-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      tools.setTool(btn.dataset.tool);
      canvasEl.style.cursor = btn.dataset.tool === "select" ? "grab" : "crosshair";
    });
  });

  document.getElementById("colorPicker").addEventListener("input", (e) => {
    tools.color = e.target.value;
  });

  document.getElementById("sizePicker").addEventListener("input", (e) => {
    tools.size = Number(e.target.value);
    document.getElementById("sizeValue").textContent = e.target.value;
  });

  function updateZoomLabel() {
    document.getElementById("zoomLevel").textContent = `${Math.round(board.scale * 100)}%`;
  }

  function updateHistoryButtons() {
    document.getElementById("undoBtn").disabled = !history.canUndo;
    document.getElementById("redoBtn").disabled = !history.canRedo;
  }

  document.getElementById("zoomInBtn").addEventListener("click", () => {
    board.zoomAt(board.canvas.width / 2, board.canvas.height / 2, 1.2);
    updateZoomLabel();
  });
  document.getElementById("zoomOutBtn").addEventListener("click", () => {
    board.zoomAt(board.canvas.width / 2, board.canvas.height / 2, 1 / 1.2);
    updateZoomLabel();
  });
  document.getElementById("zoomResetBtn").addEventListener("click", () => {
    board.resetView();
    updateZoomLabel();
  });

  document.getElementById("undoBtn").addEventListener("click", doUndo);
  document.getElementById("redoBtn").addEventListener("click", doRedo);

  function doUndo() {
    tools.commitPending();
    const state = history.undo(board.elements);
    if (state) {
      board.elements = state;
      board.redraw();
    }
    updateHistoryButtons();
  }

  function doRedo() {
    const state = history.redo(board.elements);
    if (state) {
      board.elements = state;
      board.redraw();
    }
    updateHistoryButtons();
  }

  document.getElementById("exportBtn").addEventListener("click", () => board.exportPNG());

  document.getElementById("clearBtn").addEventListener("click", () => {
    if (!board.elements.length) return;
    if (confirm("¿Limpiar todo el lienzo?")) {
      history.push(board.elements);
      board.elements = [];
      board.redraw();
      updateHistoryButtons();
    }
  });

  // --- Atajos de teclado ---
  document.addEventListener("keydown", (e) => {
    if (!textInput.hidden) return; // escribiendo texto
    if (e.target instanceof HTMLSelectElement) return; // el desplegable usa las letras para buscar opciones
    if (e.ctrlKey || e.metaKey) {
      if (e.key.toLowerCase() === "z" && !e.shiftKey) { e.preventDefault(); doUndo(); }
      if (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey)) {
        e.preventDefault(); doRedo();
      }
      return;
    }
    const map = { p: "pen", e: "eraser", l: "line", r: "rect", o: "ellipse", t: "text", n: "note", v: "select" };
    const tool = map[e.key.toLowerCase()];
    if (tool) {
      document.querySelector(`[data-tool="${tool}"]`)?.click();
    }
    if (e.key.toLowerCase() === "g") toggleGrid();
    if (e.key === "0") { board.resetView(); updateZoomLabel(); }
    if (e.key === "+") { board.zoomAt(board.canvas.width / 2, board.canvas.height / 2, 1.2); updateZoomLabel(); }
    if (e.key === "-") { board.zoomAt(board.canvas.width / 2, board.canvas.height / 2, 1 / 1.2); updateZoomLabel(); }
  });

  // --- Fondo y cuadrícula ---
  function loadSettings() {
    try {
      const stored = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
      return { background: stored.background === "transparent" ? "transparent" : "white", grid: stored.grid !== false };
    } catch {
      return { background: "white", grid: true };
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ background: board.background, grid: board.showGrid }));
    } catch {
      // El almacenamiento puede no estar disponible (p. ej. modo privado): la preferencia solo dura la sesión
    }
  }

  function syncBackgroundUI() {
    bgSelect.value = board.background;
    gridToggle.checked = board.showGrid;
    canvasEl.dataset.bg = board.background;
  }

  bgSelect.addEventListener("change", () => {
    board.setBackground(bgSelect.value);
    syncBackgroundUI();
    saveSettings();
    bgSelect.blur(); // si no, el desplegable conserva el foco y desactiva los atajos
  });

  gridToggle.addEventListener("change", () => {
    board.setGrid(gridToggle.checked);
    saveSettings();
    gridToggle.blur();
  });

  function toggleGrid() {
    gridToggle.checked = !gridToggle.checked;
    gridToggle.dispatchEvent(new Event("change"));
  }

  const initial = loadSettings();
  board.setBackground(initial.background);
  board.setGrid(initial.grid);
  syncBackgroundUI();

  updateHistoryButtons();
  updateZoomLabel();
})();
