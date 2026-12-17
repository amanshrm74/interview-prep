function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}

class HashRing {
  constructor({ vnodes = 100 } = {}) {
    this.vnodes = vnodes;
    this.points = []; // sorted [{ h, node }]
  }
  addNode(node) {
    if (this.points.some((p) => p.node === node)) return;
    for (let i = 0; i < this.vnodes; i++) this.points.push({ h: hash(`${node}#${i}`), node });
    this.points.sort((a, b) => a.h - b.h || (a.node < b.node ? -1 : 1));
  }
  removeNode(node) { this.points = this.points.filter((p) => p.node !== node); }
  getNode(key) {
    if (!this.points.length) return null;
    const h = hash(String(key));
    let lo = 0, hi = this.points.length;          // binary search: first point with p.h >= h
    while (lo < hi) { const mid = (lo + hi) >> 1; if (this.points[mid].h < h) lo = mid + 1; else hi = mid; }
    return this.points[lo === this.points.length ? 0 : lo].node; // wrap around
  }
}
