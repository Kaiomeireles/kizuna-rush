// Grade espacial: divide o mapa em células para achar vizinhos rápido.
// Sem ela, checar 300 yokais contra 100 projéteis seria 30 mil testes por quadro.

export class SpatialHash {
  constructor(cellSize = 64) {
    this.cellSize = cellSize;
    this.cells = new Map();
  }

  key(cx, cy) {
    // Combina as duas coordenadas da célula em um número único.
    return cx * 73856093 + cy * 19349663;
  }

  clear() {
    this.cells.clear();
  }

  insert(item) {
    const cx = Math.floor(item.x / this.cellSize);
    const cy = Math.floor(item.y / this.cellSize);
    const k = this.key(cx, cy);
    let bucket = this.cells.get(k);
    if (!bucket) {
      bucket = [];
      this.cells.set(k, bucket);
    }
    bucket.push(item);
  }

  /** Chama visit(item) para cada item nas células que cobrem o círculo (x, y, radius). */
  query(x, y, radius, visit) {
    const minX = Math.floor((x - radius) / this.cellSize);
    const maxX = Math.floor((x + radius) / this.cellSize);
    const minY = Math.floor((y - radius) / this.cellSize);
    const maxY = Math.floor((y + radius) / this.cellSize);
    for (let cx = minX; cx <= maxX; cx++) {
      for (let cy = minY; cy <= maxY; cy++) {
        const bucket = this.cells.get(this.key(cx, cy));
        if (!bucket) continue;
        for (const item of bucket) {
          if (visit(item) === false) return;
        }
      }
    }
  }
}
