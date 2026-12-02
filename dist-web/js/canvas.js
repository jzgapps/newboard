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
    if (this.showGrid) {
      this.drawGrid(ctx, this.toWorld(0, 0), this.toWorld(canvas.width, canvas.height));
    }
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

  drawGrid(ctx, topLeft, bottomRight, lineWidth = 1 / this.scale) {
    const step = 40; // unidades de mundo

    ctx.strokeStyle = "#eeeeee";
    ctx.lineWidth = lineWidth;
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

  /** Dibuja un elemento en `ctx` (por defecto, el lienzo de pantalla).
   *  `viewScale` es la escala de vista para los efectos en píxeles (sombra). */
  drawElement(el, ctx = this.ctx, viewScale = this.scale) {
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
        ctx.shadowBlur = 6 / viewScale;
        ctx.fillRect(el.x, el.y, w, h);
        ctx.shadowColor = "transparent";
        ctx.strokeStyle = "#e0d67a";
        ctx.lineWidth = 1;
        ctx.strokeRect(el.x, el.y, w, h);
        ctx.fillStyle = "#333";
        ctx.font = '14px "Segoe UI", sans-serif';
        ctx.textBaseline = "top";
        this.wrapText(ctx, el.text, el.x + 10, el.y + 10, w - 20, 18);
        break;
      }
    }
    ctx.restore();
  }

  wrapText(ctx, text, x, y, maxWidth, lineHeight) {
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

  /** Límites del contenido en coordenadas de mundo, con margen de `padding`. */
  contentBounds(padding = 40) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const include = (x, y) => {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    };

    for (const el of this.elements) {
      if (el.type === "stroke") {
        // El borrador tiene el doble de grosor que el trazo (ver drawElement)
        const extra = (el.tool === "eraser" ? el.size * 4 : el.size) / 2;
        for (const p of el.points) {
          include(p.x - extra, p.y - extra);
          include(p.x + extra, p.y + extra);
        }
      } else if (el.type === "line" || el.type === "rect" || el.type === "ellipse") {
        const extra = el.size / 2;
        include(el.x1 - extra, el.y1 - extra);
        include(el.x1 + extra, el.y1 + extra);
        include(el.x2 - extra, el.y2 - extra);
        include(el.x2 + extra, el.y2 + extra);
      } else if (el.type === "text") {
        const lines = el.text.split("\n");
        this.ctx.font = `${el.size * 6}px "Segoe UI", sans-serif`;
        let width = 0;
        for (const line of lines) width = Math.max(width, this.ctx.measureText(line).width);
        include(el.x, el.y);
        include(el.x + width, el.y + lines.length * el.size * 7);
      } else if (el.type === "note") {
        include(el.x, el.y);
        include(el.x + 200, el.y + 200);
      }
    }

    if (minX === Infinity) {
      // Sin contenido: los límites de la vista actual, en coordenadas de mundo
      const a = this.toWorld(0, 0);
      const b = this.toWorld(this.canvas.width, this.canvas.height);
      minX = Math.min(a.x, b.x); maxX = Math.max(a.x, b.x);
      minY = Math.min(a.y, b.y); maxY = Math.max(a.y, b.y);
    }
    return { minX: minX - padding, minY: minY - padding, maxX: maxX + padding, maxY: maxY + padding };
  }

  /**
   * Exporta el contenido completo como PNG en alta resolución.
   * No depende del zoom de la vista: se renderiza sobre los límites del contenido
   * con escala fija 3x (limitada a 8192 px por lado), de modo que los trazos
   * pequeños o repartidos por varios sectores del lienzo salen nítidos.
   */
  exportPNG() {
    const b = this.contentBounds();
    const w = Math.max(1, b.maxX - b.minX);
    const h = Math.max(1, b.maxY - b.minY);
    const scale = Math.max(0.05, Math.min(3, 8192 / Math.max(w, h)));

    const out = document.createElement("canvas");
    out.width = Math.max(1, Math.round(w * scale));
    out.height = Math.max(1, Math.round(h * scale));
    const ctx = out.getContext("2d");

    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-b.minX, -b.minY);
    for (const el of this.elements) this.drawElement(el, ctx, scale);

    // Igual que en redraw: el fondo va por detrás (destination-over), así el
    // borrador solo quita trazos y el PNG conserva la transparencia si toca.
    ctx.globalCompositeOperation = "destination-over";
    if (this.showGrid) this.drawGrid(ctx, { x: b.minX, y: b.minY }, { x: b.maxX, y: b.maxY }, 1 / scale);
    if (this.background === "white") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(b.minX, b.minY, b.maxX - b.minX, b.maxY - b.minY);
    }
    ctx.restore();

    const link = document.createElement("a");
    link.download = `newboard-${Date.now()}.png`;
    link.href = out.toDataURL("image/png");
    link.click();
  }
}
