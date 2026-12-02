/**
 * Herramientas de dibujo y entrada de puntero (ratón, lápiz y tableta).
 * Los métodos onPointer* reciben eventos del DOM. Las posiciones se convierten
 * a coordenadas de mundo antes de crear los elementos, que se entregan a la app
 * mediante callbacks.
 */
class ToolManager {
  constructor(board, history, callbacks) {
    this.board = board;
    this.history = history;
    this.cb = callbacks; // { commitElement, requestTextInput }
    this.currentTool = "pen";
    this.color = "#1e1e1e";
    this.size = 3;

    this.drawing = false;
    this.current = null;
    this.panning = false;
    this.lastScreen = null;
    this.activePointerId = null;
  }

  setTool(name) {
    this.commitPending();
    this.currentTool = name;
    // data-tool gobierna el cursor del lienzo desde CSS (SVG del lápiz, esponja...)
    this.board.canvas.dataset.tool = name;
  }

  /** Posición de pantalla -> mundo. */
  worldPos(e) {
    const rect = this.board.canvas.getBoundingClientRect();
    return this.board.toWorld(e.clientX - rect.left, e.clientY - rect.top);
  }

  onPointerDown(e) {
    if (this.activePointerId !== null) {
      // Un segundo contacto (multitouch) se ignora
      if (e.pointerId !== this.activePointerId) return;
      // El mismo puntero vuelve a presionar: su "up" se perdió, así que cerramos el trazo anterior
      this.endInteraction();
    }

    if (e.button === 1 || (e.button === 0 && this.currentTool === "select")) {
      this.activePointerId = e.pointerId;
      this.panning = true;
      this.lastScreen = { x: e.clientX, y: e.clientY };
      this.board.canvas.dataset.panning = "true";
      return;
    }
    if (e.button !== 0) return;

    const pos = this.worldPos(e);

    if (this.currentTool === "text" || this.currentTool === "note") {
      this.cb.requestTextInput(pos, this.currentTool);
      return;
    }

    this.activePointerId = e.pointerId;
    this.drawing = true;
    this.history.push(this.board.elements);

    switch (this.currentTool) {
      case "pen":
      case "eraser":
        this.current = {
          type: "stroke",
          tool: this.currentTool,
          color: this.color,
          size: this.size,
          points: [pos],
        };
        break;
      case "line":
      case "rect":
      case "ellipse":
        this.current = {
          type: this.currentTool,
          color: this.color,
          size: this.size,
          x1: pos.x, y1: pos.y,
          x2: pos.x, y2: pos.y,
        };
        break;
    }
    this.board.preview = this.current;
  }

  onPointerMove(e) {
    if (e.pointerId !== this.activePointerId) return;
    if (e.buttons === 0) {
      // Sin botón pulsado no hay trazo: el "up" se perdió (p. ej. el lápiz flotando)
      this.endInteraction();
      return;
    }

    if (this.panning) {
      this.board.pan(e.clientX - this.lastScreen.x, e.clientY - this.lastScreen.y);
      this.lastScreen = { x: e.clientX, y: e.clientY };
      return;
    }
    if (!this.drawing || !this.current) return;

    // Tabletas (XP-PEN y similares) emiten muchos eventos coalescidos;
    // procesarlos todos evita trazos entrecortados.
    const events = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : [];
    const list = events.length > 0 ? events : [e];

    for (const ev of list) {
      const pos = this.worldPos(ev);
      if (this.current.type === "stroke") {
        const last = this.current.points[this.current.points.length - 1];
        // Filtra puntos duplicados (algunas tabletas repiten el mismo punto)
        if (last.x !== pos.x || last.y !== pos.y) {
          this.current.points.push(pos);
        }
      } else {
        this.current.x2 = pos.x;
        this.current.y2 = pos.y;
      }
    }
    this.board.redraw();
  }

  onPointerUp(e) {
    if (e.pointerId !== this.activePointerId) return;
    this.endInteraction();
  }

  /** El puntero se cancela o pierde la captura (p. ej. la tableta deja de enviar datos). */
  onPointerCancel(e) {
    this.onPointerUp(e);
  }

  /** Termina la interacción activa (trazo o desplazamiento) y libera el puntero. */
  endInteraction() {
    this.activePointerId = null;
    if (this.panning) {
      this.panning = false;
      this.board.canvas.dataset.panning = "false";
      return;
    }
    if (this.drawing) {
      this.drawing = false;
      this.commitPending();
    }
  }

  /** Confirma el elemento en construcción, si existe. */
  commitPending() {
    if (this.current) {
      // Evita guardar trazos/formas vacíos por un clic sin arrastre (excepto puntos del lápiz)
      const el = this.current;
      const vacío =
        (el.type === "stroke" && el.points.length < 2 && el.tool === "eraser") ||
        (el.type !== "stroke" && el.x1 === el.x2 && el.y1 === el.y2);
      if (!vacío) {
        // Un solo punto del lápiz se guarda como punto (mismo inicio/fin)
        if (el.type === "stroke" && el.points.length === 1) {
          el.points.push({ ...el.points[0] });
        }
        this.cb.commitElement(el);
      } else {
        // Se descartó: revertir el push del historial
        this.history.undoStack.pop();
      }
      this.current = null;
      this.board.preview = null;
      this.board.redraw();
    }
  }

  /** La app entrega el texto introducido para crear el elemento. */
  addTextElement(pos, kind, text) {
    if (!text.trim()) return;
    this.history.push(this.board.elements);
    this.cb.commitElement({
      type: kind === "note" ? "note" : "text",
      color: this.color,
      size: this.size,
      x: pos.x,
      y: pos.y,
      text,
    });
  }
}
