/**
 * Historial de deshacer/rehacer basado en snapshots de la lista de elementos.
 */
class History {
  constructor(limit = 100) {
    this.undoStack = [];
    this.redoStack = [];
    this.limit = limit;
  }

  /** Guarda el estado actual ANTES de una modificación. */
  push(elements) {
    this.undoStack.push(JSON.stringify(elements));
    if (this.undoStack.length > this.limit) this.undoStack.shift();
    this.redoStack = [];
  }

  /** Devuelve el estado anterior; guarda el actual en la pila de rehacer. */
  undo(currentElements) {
    if (!this.undoStack.length) return null;
    this.redoStack.push(JSON.stringify(currentElements));
    return JSON.parse(this.undoStack.pop());
  }

  /** Devuelve el estado siguiente; guarda el actual en la pila de deshacer. */
  redo(currentElements) {
    if (!this.redoStack.length) return null;
    this.undoStack.push(JSON.stringify(currentElements));
    return JSON.parse(this.redoStack.pop());
  }

  get canUndo() { return this.undoStack.length > 0; }
  get canRedo() { return this.redoStack.length > 0; }
}
