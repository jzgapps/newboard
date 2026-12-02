/**
 * Motor del lienzo: viewport (pan/zoom), renderizado de elementos y rejilla.
 * Todos los elementos se guardan en coordenadas de "mundo"; el viewport
 * las transforma a coordenadas de pantalla al dibujar.
 */
class BoardCanvas {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");

    // Viewport
    this.offsetX = 0;
    this.offsetY = 0;
    this.scale = 1;

    this.elements = [];   // Elementos confirmados del tablero
    this.preview = null;  // Elemento en construcción (previsualización)

    // Fondo: "white" o "transparent". La cuadrícula se activa por separado.
    this.background = "white";
    this.showGrid = true;

    this.resize();
    // El lienzo sigue el tamaño de su contenedor (p. ej. cuando la barra cambia de altura al envolverse)
    if (typeof ResizeObserver === "function") {
      new ResizeObserver(() => this.resize()).observe(this.canvas.parentElement);
    } else {
      window.addEventListener("resize", () => this.resize());
    }
  }

  resize() {
    const parent = this.canvas.parentElement;
    this.canvas.width = parent.clientWidth;
    this.canvas.height = parent.clientHeight;
    this.redraw();
  }

  // --- Transformaciones de coordenadas ---
  toWorld(x, y) {
    return {
      x: (x - this.offsetX) / this.scale,
      y: (y - this.offsetY) / this.scale,
    };
  }

  toScreen(x, y) {
    return {
      x: x * this.scale + this.offsetX,
      y: y * this.scale + this.offsetY,
    };
  }

  // --- Viewport ---
  pan(dx, dy) {
    this.offsetX += dx;
    this.offsetY += dy;
    this.redraw();
  }

  zoomAt(screenX, screenY, factor) {
    const before = this.toWorld(screenX, screenY);
    this.scale = Math.min(5, Math.max(0.1, this.scale * factor));
    const after = this.toWorld(screenX, screenY);
    this.offsetX += (after.x - before.x) * this.scale;
    this.offsetY += (after.y - before.y) * this.scale;
    this.redraw();
  }

  resetView() {
    this.offsetX = 0;
    this.offsetY = 0;
    this.scale = 1;
    this.redraw();
  }

  // --- Fondo ---
  setBackground(mode) {
    this.background = mode === "transparent" ? "transparent" : "white";
    this.redraw();
  }

  setGrid(visible) {
    this.showGrid = Boolean(visible);
    this.redraw();
  }

  // --- Renderizado ---
  redraw() {
    const { ctx, canvas } = this;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();

    ctx.save();
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);
    for (const el of this.elements) this.drawElement(el);
    if (this.preview) this.drawElement(this.preview);

    // El fondo se pinta por detrás del dibujo (destination-over). Así el borrador solo
    // quita trazos, nunca la cuadrícula ni el fondo, y el PNG exportado conserva la
    // transparencia cuando el fondo es transparente.
    ctx.globalCompositeOperation = "destination-over";
    if (this.showGrid) this.drawGrid();
    ctx.restore();

    if (this.background === "white") {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
  }

  drawGrid() {
    const { ctx, canvas } = this;
    const step = 40; // unidades de mundo
    const topLeft = this.toWorld(0, 0);
    const bottomRight = this.toWorld(canvas.width, canvas.height);

    ctx.strokeStyle = "#eeeeee";
    ctx.lineWidth = 1 / this.scale;
    ctx.beginPath();
    for (let x = Math.floor(topLeft.x / step) * step; x < bottomRight.x; x += step) {
      ctx.moveTo(x, topLeft.y);
      ctx.lineTo(x, bottomRight.y);
    }
    for (let y = Math.floor(topLeft.y / step) * step; y < bottomRight.y; y += step) {
      ctx.moveTo(topLeft.x, y);
      ctx.lineTo(bottomRight.x, y);
    }
    ctx.stroke();
  }

  drawElement(el) {
    const { ctx } = this;
    ctx.save();
    ctx.strokeStyle = el.color;
    ctx.fillStyle = el.color;
    ctx.lineWidth = el.size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    switch (el.type) {
      case "stroke": {
        if (el.points.length < 2) break;
        ctx.beginPath();
        ctx.moveTo(el.points[0].x, el.points[0].y);
        for (let i = 1; i < el.points.length; i++) {
          ctx.lineTo(el.points[i].x, el.points[i].y);
        }
        if (el.tool === "eraser") {
          ctx.globalCompositeOperation = "destination-out";
          ctx.lineWidth = el.size * 4;
        }
        ctx.stroke();
        break;
      }
      case "line": {
        ctx.beginPath();
        ctx.moveTo(el.x1, el.y1);
        ctx.lineTo(el.x2, el.y2);
        ctx.stroke();
        break;
      }
      case "rect": {
        ctx.strokeRect(
          Math.min(el.x1, el.x2),
          Math.min(el.y1, el.y2),
          Math.abs(el.x2 - el.x1),
          Math.abs(el.y2 - el.y1)
        );
        break;
      }
      case "ellipse": {
        const cx = (el.x1 + el.x2) / 2;
        const cy = (el.y1 + el.y2) / 2;
        const rx = Math.abs(el.x2 - el.x1) / 2;
        const ry = Math.abs(el.y2 - el.y1) / 2;
        if (rx > 0 && ry > 0) {
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        break;
      }
      case "text": {
        ctx.font = `${el.size * 6}px "Segoe UI", sans-serif`;
        ctx.textBaseline = "top";
        el.text.split("\n").forEach((line, i) => {
          ctx.fillText(line, el.x, el.y + i * el.size * 7);
        });
        break;
      }
      case "note": {
        const w = 200, h = 200;
        ctx.fillStyle = "#fff9a8";
        ctx.shadowColor = "rgba(0,0,0,0.2)";
        ctx.shadowBlur = 6 / this.scale;
        ctx.fillRect(el.x, el.y, w, h);
        ctx.shadowColor = "transparent";
        ctx.strokeStyle = "#e0d67a";
        ctx.lineWidth = 1;
        ctx.strokeRect(el.x, el.y, w, h);
        ctx.fillStyle = "#333";
        ctx.font = '14px "Segoe UI", sans-serif';
        ctx.textBaseline = "top";
        this.wrapText(el.text, el.x + 10, el.y + 10, w - 20, 18);
        break;
      }
    }
    ctx.restore();
  }

  wrapText(text, x, y, maxWidth, lineHeight) {
    const { ctx } = this;
    for (const rawLine of text.split("\n")) {
      let line = "";
      for (const word of rawLine.split(" ")) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && line) {
          ctx.fillText(line, x, y);
          y += lineHeight;
          line = word;
        } else {
          line = test;
        }
      }
      ctx.fillText(line, x, y);
      y += lineHeight;
    }
  }

  /** Exporta el contenido visible actual como PNG. */
  exportPNG() {
    const link = document.createElement("a");
    link.download = `newboard-${Date.now()}.png`;
    link.href = this.canvas.toDataURL("image/png");
    link.click();
  }
}
