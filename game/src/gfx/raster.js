// Buffer de pixels para geração procedural rápida (ImageData em vez de milhares de fillRect).
import { makeCanvas } from './pixel.js';

const colCache = new Map();
export function packColor(hex) {
  let v = colCache.get(hex);
  if (v !== undefined) return v;
  let r = 0, g = 0, b = 0, a = 255;
  if (hex[0] === '#') {
    const s = hex.length === 4 ? hex.slice(1).split('').map((c) => c + c).join('') : hex.slice(1);
    r = parseInt(s.slice(0, 2), 16); g = parseInt(s.slice(2, 4), 16); b = parseInt(s.slice(4, 6), 16);
    if (s.length === 8) a = parseInt(s.slice(6, 8), 16);
  } else {
    const m = hex.match(/[\d.]+/g).map(Number);
    [r, g, b] = m; a = m.length > 3 ? Math.round(m[3] * 255) : 255;
  }
  v = ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
  colCache.set(hex, v);
  return v;
}

export class Raster {
  constructor(w, h) {
    this.w = w; this.h = h;
    [this.canvas, this.ctx] = makeCanvas(w, h);
    this.img = this.ctx.createImageData(w, h);
    this.buf = new Uint32Array(this.img.data.buffer);
  }
  set(x, y, hex) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.buf[(y | 0) * this.w + (x | 0)] = packColor(hex);
  }
  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.buf[y * this.w + x]; }
  alpha(x, y) { return this.get(x, y) >>> 24; }
  commit() { this.ctx.putImageData(this.img, 0, 0); return this.canvas; }
}
